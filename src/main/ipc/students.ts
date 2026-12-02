import { ipcMain, dialog, BrowserWindow } from 'electron'
import crypto from 'node:crypto'
import * as xlsx from 'xlsx'
import { like, desc } from 'drizzle-orm'
import { getDb } from '../db'
import { students, Student } from '../db/schema'
import { getCurrentActor } from './auth'
import { authorizeAcademicMutation, authorizeStudentRosterRead } from '../domain/policies'

export function registerStudentsIpcHandlers(): void {
  // Query all students with optional search
  ipcMain.handle('students:list', async (_event, payload?: { search?: string }) => {
    try {
      const auth = authorizeStudentRosterRead(getCurrentActor())
      if (!auth.allowed) {
        return { success: false, students: [], error: auth.reason }
      }
      const db = getDb()
      let query = db.select().from(students)

      if (payload?.search?.trim()) {
        const searchPattern = `%${payload.search.trim()}%`
        const results = db
          .select()
          .from(students)
          .where(like(students.name, searchPattern))
          .orderBy(desc(students.createdAt))
          .all()
        return { success: true, students: results }
      }

      const results = query.orderBy(desc(students.createdAt)).all()
      return { success: true, students: results }
    } catch (error) {
      console.error('Error fetching students:', error)
      return { success: false, students: [], error: (error as Error).message }
    }
  })

  // Create single student
  ipcMain.handle('students:create', async (_event, payload: { name: string }) => {
    try {
      const auth = authorizeAcademicMutation(getCurrentActor(), 'student')
      if (!auth.allowed) {
        return { success: false, error: auth.reason }
      }
      const name = payload.name?.trim()
      if (!name || name.length < 2) {
        return { success: false, error: 'Họ và tên học viên phải có ít nhất 2 ký tự.' }
      }

      const db = getDb()
      const newStudent: Student = {
        id: crypto.randomUUID(),
        name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      db.insert(students).values(newStudent).run()
      return { success: true, student: newStudent }
    } catch (error) {
      console.error('Error creating student:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  // Import students from CSV or Excel file
  ipcMain.handle('students:import-file', async () => {
    try {
      const auth = authorizeAcademicMutation(getCurrentActor(), 'student')
      if (!auth.allowed) {
        return { success: false, error: auth.reason }
      }
      const focusedWindow = BrowserWindow.getFocusedWindow()
      const result = await dialog.showOpenDialog(focusedWindow || undefined, {
        title: 'Chọn file danh sách học viên (Excel hoặc CSV)',
        buttonLabel: 'Chọn file',
        properties: ['openFile'],
        filters: [
          { name: 'File Bảng tính & CSV', extensions: ['xlsx', 'xls', 'csv'] },
          { name: 'Tất cả file', extensions: ['*'] }
        ]
      })

      if (result.canceled || result.filePaths.length === 0) {
        return { canceled: true }
      }

      const filePath = result.filePaths[0]
      const workbook = xlsx.readFile(filePath)
      const firstSheetName = workbook.SheetNames[0]
      if (!firstSheetName) {
        return { success: false, error: 'File không có trang tính (sheet) nào.' }
      }

      const sheet = workbook.Sheets[firstSheetName]
      const rawRows: any[][] = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' })

      if (!rawRows || rawRows.length === 0) {
        return { success: false, error: 'File trống, không có dữ liệu.' }
      }

      // Detect name column
      let nameColIndex = 0
      let startRowIndex = 0

      // Check first row for matching headers
      const firstRow = rawRows[0]
      const headerPatterns = [
        'họ và tên',
        'họ tên',
        'tên học viên',
        'tên',
        'học viên',
        'full name',
        'fullname',
        'student name',
        'name'
      ]

      let foundHeader = false
      for (let c = 0; c < firstRow.length; c++) {
        const headerStr = String(firstRow[c] || '').trim().toLowerCase()
        if (headerPatterns.includes(headerStr)) {
          nameColIndex = c
          startRowIndex = 1 // Skip header row
          foundHeader = true
          break
        }
      }

      // If no recognized header found in row 0, check row 1 (some templates have title in row 0)
      if (!foundHeader && rawRows.length > 1) {
        const secondRow = rawRows[1]
        for (let c = 0; c < secondRow.length; c++) {
          const headerStr = String(secondRow[c] || '').trim().toLowerCase()
          if (headerPatterns.includes(headerStr)) {
            nameColIndex = c
            startRowIndex = 2
            foundHeader = true
            break
          }
        }
      }

      // If still no header matched, find first column that contains non-empty text strings
      if (!foundHeader) {
        for (let c = 0; c < (rawRows[0]?.length || 1); c++) {
          const val = String(rawRows[0][c] || '').trim()
          // If first column is just a number (STT), prefer the next column
          if (val && !/^\d+$/.test(val)) {
            nameColIndex = c
            break
          }
        }
      }

      const extractedNames: string[] = []
      for (let r = startRowIndex; r < rawRows.length; r++) {
        const row = rawRows[r]
        if (!row) continue
        const candidate = String(row[nameColIndex] || '').trim()
        // Ensure candidate has at least 2 characters and is not a header repeat
        if (candidate.length >= 2 && !headerPatterns.includes(candidate.toLowerCase())) {
          extractedNames.push(candidate)
        }
      }

      if (extractedNames.length === 0) {
        return {
          success: false,
          error: 'Không tìm thấy tên học viên hợp lệ trong file đã chọn.'
        }
      }

      const db = getDb()
      const now = new Date().toISOString()
      const newItems = extractedNames.map((name) => ({
        id: crypto.randomUUID(),
        name,
        createdAt: now,
        updatedAt: now
      }))

      db.transaction((tx) => {
        for (const item of newItems) {
          tx.insert(students).values(item).run()
        }
      })

      return {
        success: true,
        importedCount: newItems.length,
        names: extractedNames.slice(0, 5) // Sample preview
      }
    } catch (error) {
      console.error('Error importing student file:', error)
      return { success: false, error: (error as Error).message }
    }
  })
}
