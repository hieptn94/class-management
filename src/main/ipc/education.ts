import { ipcMain, dialog, BrowserWindow } from 'electron'
import crypto from 'node:crypto'
import xlsx from 'xlsx'
import { eq, desc, and } from 'drizzle-orm'
import { getDb } from '../db'
import {
  semesters,
  subjects,
  curricula,
  curriculumSubjects,
  semesterEnrollments,
  students,
  classes,
  lessons
} from '../db/schema'
import { getCurrentActor } from './auth'
import {
  authorizeAcademicMutation,
  authorizeCurriculumRead,
  authorizeScopedStudentRead
} from '../domain/policies'
import { canActorViewSubject } from '../domain/visibility'
import {
  getTeacherAssignments,
  listScopedEnrollments,
  listScopedSemesters,
  listScopedSubjects
} from '../repositories/scopedQueries'

export function registerEducationIpcHandlers(): void {
  const db = getDb()

  // ==========================================
  // 1. SEMESTERS (KHÓA HỌC LINH HOẠT)
  // ==========================================
  ipcMain.handle('semesters:list', async () => {
    try {
      const actor = getCurrentActor()
      const allSemesters = listScopedSemesters(db, actor)
      return { success: true, semesters: allSemesters }
    } catch (error) {
      console.error('Error fetching semesters:', error)
      return { success: false, semesters: [], error: (error as Error).message }
    }
  })

  ipcMain.handle(
    'semesters:create',
    async (
      _event,
      payload: {
        name: string
        year?: string
        startDate?: string
        endDate?: string
        status?: 'active' | 'upcoming' | 'completed' | 'continuous'
        color?: string
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'semester')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const name = payload.name?.trim()
        if (!name) {
          return { success: false, error: 'Tên khóa học không được để trống.' }
        }

        const now = new Date().toISOString()
        const newSemester = {
          id: crypto.randomUUID(),
          name,
          year: payload.year?.trim() || null,
          startDate: payload.startDate || null,
          endDate: payload.endDate || null,
          status: payload.status || 'active',
          color: payload.color || 'blue',
          createdAt: now,
          updatedAt: now
        }

        db.insert(semesters).values(newSemester).run()
        return { success: true, semester: newSemester }
      } catch (error) {
        console.error('Error creating semester:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'semesters:update',
    async (
      _event,
      payload: {
        id: string
        name?: string
        year?: string
        startDate?: string
        endDate?: string
        status?: 'active' | 'upcoming' | 'completed' | 'continuous'
        color?: string
        cascadeCompleteClasses?: boolean
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'semester')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const { id, cascadeCompleteClasses, ...data } = payload
        const now = new Date().toISOString()
        const updateData: Record<string, any> = { updatedAt: now }

        if (data.name !== undefined) updateData.name = data.name.trim()
        if (data.year !== undefined) updateData.year = data.year.trim()
        if (data.startDate !== undefined) updateData.startDate = data.startDate
        if (data.endDate !== undefined) updateData.endDate = data.endDate
        if (data.status !== undefined) updateData.status = data.status
        if (data.color !== undefined) updateData.color = data.color

        db.update(semesters).set(updateData).where(eq(semesters.id, id)).run()

        if (data.status === 'completed' && cascadeCompleteClasses) {
          db.update(classes)
            .set({ status: 'completed', updatedAt: now })
            .where(eq(classes.semesterId, id))
            .run()
        }

        const updated = db.select().from(semesters).where(eq(semesters.id, id)).get()
        return { success: true, semester: updated }
      } catch (error) {
        console.error('Error updating semester:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle('semesters:delete', async (_event, payload: { id: string }) => {
    try {
      const auth = authorizeAcademicMutation(getCurrentActor(), 'semester')
      if (!auth.allowed) return { success: false, error: auth.reason }

      db.delete(semesters).where(eq(semesters.id, payload.id)).run()
      return { success: true }
    } catch (error) {
      console.error('Error deleting semester:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  // ==========================================
  // 2. SUBJECTS (MÔN HỌC)
  // ==========================================
  ipcMain.handle('subjects:list', async (_event, payload?: { semesterId?: string }) => {
    try {
      const actor = getCurrentActor()
      const scopedSubjects = listScopedSubjects(db, actor, payload?.semesterId)
      return { success: true, subjects: scopedSubjects }
    } catch (error) {
      console.error('Error fetching subjects:', error)
      return { success: false, subjects: [], error: (error as Error).message }
    }
  })

  ipcMain.handle('subjects:get-by-id', async (_event, payload: { id: string }) => {
    try {
      if (!payload?.id) {
        return { success: false, error: 'Thiếu ID học phần.' }
      }
      const actor = getCurrentActor()
      if (!actor) {
        return { success: false, error: 'Chưa đăng nhập.' }
      }
      if (actor.kind === 'teacher') {
        const assignments = getTeacherAssignments(db, actor.profileId)
        if (!canActorViewSubject(actor, payload.id, assignments)) {
          return { success: false, error: 'Bạn không có quyền truy cập học phần này.' }
        }
      }
      const subject = db.select().from(subjects).where(eq(subjects.id, payload.id)).get()
      if (!subject) {
        return { success: false, error: 'Không tìm thấy học phần.' }
      }
      return { success: true, subject }
    } catch (error) {
      console.error('Error fetching subject by id:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle(
    'subjects:create',
    async (
      _event,
      payload: {
        code: string
        name: string
        description?: string
        periods?: number
        color?: string
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'subject')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const code = payload.code?.trim().toUpperCase()
        const name = payload.name?.trim()

        if (!code || !name) {
          return { success: false, error: 'Học phần và đối tượng không được để trống.' }
        }

        const existing = db.select().from(subjects).where(eq(subjects.code, code)).get()
        if (existing) {
          return { success: false, error: `Học phần "${code}" đã tồn tại.` }
        }

        const now = new Date().toISOString()
        const newSubject = {
          id: crypto.randomUUID(),
          code,
          name,
          description: payload.description?.trim() || null,
          periods: payload.periods || 30,
          color: payload.color || 'emerald',
          createdAt: now,
          updatedAt: now
        }

        db.insert(subjects).values(newSubject).run()
        return { success: true, subject: newSubject }
      } catch (error) {
        console.error('Error creating subject:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'subjects:update',
    async (
      _event,
      payload: {
        id: string
        code?: string
        name?: string
        description?: string
        periods?: number
        color?: string
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'subject')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const { id, ...data } = payload
        const updateData: Record<string, any> = { updatedAt: new Date().toISOString() }

        if (data.code !== undefined) updateData.code = data.code.trim().toUpperCase()
        if (data.name !== undefined) updateData.name = data.name.trim()
        if (data.description !== undefined) updateData.description = data.description.trim()
        if (data.periods !== undefined) updateData.periods = data.periods
        if (data.color !== undefined) updateData.color = data.color

        db.update(subjects).set(updateData).where(eq(subjects.id, id)).run()
        return { success: true }
      } catch (error) {
        console.error('Error updating subject:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle('subjects:delete', async (_event, payload: { id: string }) => {
    try {
      const auth = authorizeAcademicMutation(getCurrentActor(), 'subject')
      if (!auth.allowed) return { success: false, error: auth.reason }

      db.delete(subjects).where(eq(subjects.id, payload.id)).run()
      return { success: true }
    } catch (error) {
      console.error('Error deleting subject:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  // Helper to generate a unique class code in CLASS-XXXX format
  function generateUniqueClassCode(): string {
    let attempts = 0
    while (attempts < 2000) {
      attempts++
      const randNum = Math.floor(1000 + Math.random() * 9000)
      const code = `CLASS-${randNum}`
      const existing = db.select().from(classes).where(eq(classes.code, code)).get()
      if (!existing) return code
    }
    return `CLASS-${Date.now().toString().slice(-4)}`
  }

  // Helper to generate a unique subject code if not present in CSV
  function generateUniqueSubjectCode(name: string, index: number): string {
    const words = name.trim().split(/\s+/).filter(Boolean)
    const initials = words
      .map((w) => w[0].toUpperCase())
      .join('')
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4)
    const base = initials || 'MH'
    let code = `${base}-${String(index + 1).padStart(2, '0')}`
    let suffix = 1
    while (db.select().from(subjects).where(eq(subjects.code, code)).get()) {
      suffix++
      code = `${base}-${String(index + 1).padStart(2, '0')}_${suffix}`
    }
    return code
  }

  // Import subjects from CSV or Excel file and automatically create CLASS-<random-number>
  ipcMain.handle(
    'subjects:import-file',
    async (
      _event,
      payload?: {
        semesterId?: string
        curriculumId?: string
        stageOrder?: number
        autoCreateClasses?: boolean
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'subject')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const focusedWindow = BrowserWindow.getFocusedWindow()
        const result = await dialog.showOpenDialog(focusedWindow || undefined, {
          title: 'Chọn file danh sách học phần (CSV hoặc Excel)',
          buttonLabel: 'Nhập file',
          properties: ['openFile'],
          filters: [
            { name: 'File Bảng tính & CSV', extensions: ['csv', 'xlsx', 'xls'] },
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

        // Detect columns
        let nameColIndex = -1
        let codeColIndex = -1
        let periodsColIndex = -1
        let descColIndex = -1
        let startRowIndex = 0

        const headerPatternsName = [
          'đối tượng',
          'tên môn',
          'tên môn học',
          'môn học',
          'môn',
          'tên',
          'subject',
          'subject name',
          'subjectname',
          'name'
        ]
        const headerPatternsCode = [
          'học phần',
          'mã môn',
          'mã môn học',
          'mã',
          'mã số',
          'code',
          'subject code',
          'subjectcode'
        ]
        const headerPatternsPeriods = [
          'số buổi',
          'số tiết',
          'số tiết học',
          'buổi',
          'tiết',
          'periods',
          'sessions',
          'hours',
          'thời lượng'
        ]
        const headerPatternsDesc = [
          'mô tả',
          'ghi chú',
          'description',
          'notes',
          'nội dung'
        ]

        // Check row 0 or row 1 for headers
        const checkHeaderRow = (row: any[]) => {
          let found = false
          for (let c = 0; c < row.length; c++) {
            const h = String(row[c] || '').trim().toLowerCase()
            if (headerPatternsName.includes(h) && nameColIndex === -1) {
              nameColIndex = c
              found = true
            } else if (headerPatternsCode.includes(h) && codeColIndex === -1) {
              codeColIndex = c
              found = true
            } else if (headerPatternsPeriods.includes(h) && periodsColIndex === -1) {
              periodsColIndex = c
              found = true
            } else if (headerPatternsDesc.includes(h) && descColIndex === -1) {
              descColIndex = c
              found = true
            }
          }
          return found
        }

        let foundHeader = checkHeaderRow(rawRows[0] || [])
        if (foundHeader) {
          startRowIndex = 1
        } else if (rawRows.length > 1) {
          foundHeader = checkHeaderRow(rawRows[1] || [])
          if (foundHeader) startRowIndex = 2
        }

        // Fallback column detection if no explicit header found
        if (nameColIndex === -1) {
          const firstRow = rawRows[0] || []
          for (let c = 0; c < firstRow.length; c++) {
            const val = String(firstRow[c] || '').trim()
            if (val && !/^\d+$/.test(val)) {
              nameColIndex = c
              break
            }
          }
          if (nameColIndex === -1) nameColIndex = 0
        }

        const now = new Date().toISOString()
        let importedSubjectsCount = 0
        let createdClassesCount = 0
        const sampleSubjects: { code: string; name: string }[] = []

        // Resolve semesterId for auto-creating classes
        let targetSemesterId = payload?.semesterId
        if (!targetSemesterId || targetSemesterId === 'all') {
          const activeSem = db.select().from(semesters).where(eq(semesters.status, 'active')).get()
          targetSemesterId = activeSem?.id || db.select().from(semesters).get()?.id
        }

        const shouldCreateClasses = payload?.autoCreateClasses !== false && Boolean(targetSemesterId)

        db.transaction((tx) => {
          for (let r = startRowIndex; r < rawRows.length; r++) {
            const row = rawRows[r]
            if (!row) continue

            const rawName = String(row[nameColIndex] || '').trim()
            if (!rawName || rawName.length < 2 || headerPatternsName.includes(rawName.toLowerCase())) {
              continue
            }

            // Extract or generate code
            let rawCode = codeColIndex !== -1 ? String(row[codeColIndex] || '').trim().toUpperCase() : ''
            if (!rawCode) {
              rawCode = generateUniqueSubjectCode(rawName, importedSubjectsCount)
            }

            // Extract periods
            let periodsNum = 16
            if (periodsColIndex !== -1 && row[periodsColIndex]) {
              const p = parseInt(String(row[periodsColIndex]).replace(/\D/g, ''), 10)
              if (!isNaN(p) && p > 0) periodsNum = p
            }

            // Extract description
            const rawDesc = descColIndex !== -1 ? String(row[descColIndex] || '').trim() : undefined

            // Check if subject with this code already exists
            const existingSub = tx.select().from(subjects).where(eq(subjects.code, rawCode)).get()
            let subjectId: string

            if (existingSub) {
              subjectId = existingSub.id
              tx.update(subjects)
                .set({
                  name: rawName,
                  periods: periodsNum,
                  description: rawDesc || existingSub.description,
                  updatedAt: now
                })
                .where(eq(subjects.id, subjectId))
                .run()
            } else {
              subjectId = crypto.randomUUID()
              tx.insert(subjects)
                .values({
                  id: subjectId,
                  code: rawCode,
                  name: rawName,
                  periods: periodsNum,
                  description: rawDesc || null,
                  createdAt: now,
                  updatedAt: now
                })
                .run()
            }

            importedSubjectsCount++
            if (sampleSubjects.length < 5) {
              sampleSubjects.push({ code: rawCode, name: rawName })
            }

            // Optionally link to curriculum
            if (payload?.curriculumId) {
              const existingLink = tx
                .select()
                .from(curriculumSubjects)
                .where(
                  and(
                    eq(curriculumSubjects.curriculumId, payload.curriculumId),
                    eq(curriculumSubjects.subjectId, subjectId)
                  )
                )
                .get()

              if (!existingLink) {
                tx.insert(curriculumSubjects)
                  .values({
                    id: crypto.randomUUID(),
                    curriculumId: payload.curriculumId,
                    subjectId,
                    stageOrder: payload.stageOrder || 1,
                    isRequired: true
                  })
                  .run()
              }
            }

            // Automatically create Class with CLASS-<random-number>
            if (shouldCreateClasses && targetSemesterId) {
              const classCode = generateUniqueClassCode()
              const className = `Lớp ${rawName}`

              tx.insert(classes)
                .values({
                  id: crypto.randomUUID(),
                  code: classCode,
                  name: className,
                  semesterId: targetSemesterId,
                  subjectId,
                  curriculumId: payload?.curriculumId || null,
                  status: 'active',
                  createdAt: now,
                  updatedAt: now
                })
                .run()

              createdClassesCount++
            }

            // Automatically create default lessons if subject has none
            const existingLessons = tx
              .select()
              .from(lessons)
              .where(eq(lessons.subjectId, subjectId))
              .all()

            if (existingLessons.length === 0) {
              tx.insert(lessons)
                .values([
                  {
                    id: crypto.randomUUID(),
                    subjectId,
                    order: 1,
                    title: `Nguyên tắc cơ bản & Nhiệm vụ của ${rawName.toLowerCase()}`,
                    type: 'theory',
                    sessionCount: 1,
                    createdAt: now,
                    updatedAt: now
                  },
                  {
                    id: crypto.randomUUID(),
                    subjectId,
                    order: 2,
                    title: `Thực hành động tác chiến thuật & Hiệp đồng phân đội`,
                    type: 'practice',
                    sessionCount: 2,
                    createdAt: now,
                    updatedAt: now
                  },
                  {
                    id: crypto.randomUUID(),
                    subjectId,
                    order: 3,
                    title: `Kiểm tra & Diễn tập đánh giá kết thúc môn`,
                    type: 'exam',
                    sessionCount: 1,
                    createdAt: now,
                    updatedAt: now
                  }
                ])
                .run()
            }
          }
        })

        if (importedSubjectsCount === 0) {
          return {
            success: false,
            error: 'Không tìm thấy học phần hợp lệ trong file đã chọn.'
          }
        }

        return {
          success: true,
          importedSubjectsCount,
          createdClassesCount,
          sampleSubjects
        }
      } catch (error) {
        console.error('Error importing subject file:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // ==========================================
  // 3. CURRICULA (KHUNG CHƯƠNG TRÌNH ĐÀO TẠO)
  // ==========================================
  ipcMain.handle('curricula:list', async () => {
    try {
      const auth = authorizeCurriculumRead(getCurrentActor())
      if (!auth.allowed) return { success: false, curricula: [], error: auth.reason }

      const allCurricula = db.select().from(curricula).orderBy(desc(curricula.createdAt)).all()
      return { success: true, curricula: allCurricula }
    } catch (error) {
      console.error('Error fetching curricula:', error)
      return { success: false, curricula: [], error: (error as Error).message }
    }
  })

  ipcMain.handle('curricula:get-with-subjects', async (_event, payload: { id: string }) => {
    try {
      const auth = authorizeCurriculumRead(getCurrentActor())
      if (!auth.allowed) return { success: false, error: auth.reason }

      const curriculum = db.select().from(curricula).where(eq(curricula.id, payload.id)).get()
      if (!curriculum) {
        return { success: false, error: 'Không tìm thấy khung chương trình.' }
      }

      // Query assigned subjects
      const assigned = db
        .select({
          id: curriculumSubjects.id,
          stageOrder: curriculumSubjects.stageOrder,
          isRequired: curriculumSubjects.isRequired,
          subjectId: subjects.id,
          subjectCode: subjects.code,
          subjectName: subjects.name,
          subjectColor: subjects.color,
          periods: subjects.periods
        })
        .from(curriculumSubjects)
        .innerJoin(subjects, eq(curriculumSubjects.subjectId, subjects.id))
        .where(eq(curriculumSubjects.curriculumId, payload.id))
        .all()

      return {
        success: true,
        curriculum,
        subjects: assigned
      }
    } catch (error) {
      console.error('Error getting curriculum with subjects:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle(
    'curricula:create',
    async (
      _event,
      payload: {
        code: string
        name: string
        description?: string
        stagesCount?: number
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'subject')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const code = payload.code?.trim().toUpperCase()
        const name = payload.name?.trim()

        if (!code || !name) {
          return { success: false, error: 'Mã và tên khung chương trình không được để trống.' }
        }

        const existing = db.select().from(curricula).where(eq(curricula.code, code)).get()
        if (existing) {
          return { success: false, error: `Mã chương trình "${code}" đã tồn tại.` }
        }

        const now = new Date().toISOString()
        const newCurriculum = {
          id: crypto.randomUUID(),
          code,
          name,
          description: payload.description?.trim() || null,
          stagesCount: payload.stagesCount || 2,
          createdAt: now,
          updatedAt: now
        }

        db.insert(curricula).values(newCurriculum).run()
        return { success: true, curriculum: newCurriculum }
      } catch (error) {
        console.error('Error creating curriculum:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'curricula:add-subject',
    async (
      _event,
      payload: {
        curriculumId: string
        subjectId: string
        stageOrder: number
        isRequired?: boolean
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'curriculum')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const { curriculumId, subjectId, stageOrder, isRequired = true } = payload
        const newItem = {
          id: crypto.randomUUID(),
          curriculumId,
          subjectId,
          stageOrder: stageOrder || 1,
          isRequired,
          createdAt: new Date().toISOString()
        }

        db.insert(curriculumSubjects).values(newItem).run()
        return { success: true, item: newItem }
      } catch (error) {
        console.error('Error adding subject to curriculum:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle('curricula:remove-subject', async (_event, payload: { id: string }) => {
    try {
      const auth = authorizeAcademicMutation(getCurrentActor(), 'curriculum')
      if (!auth.allowed) return { success: false, error: auth.reason }

      db.delete(curriculumSubjects).where(eq(curriculumSubjects.id, payload.id)).run()
      return { success: true }
    } catch (error) {
      console.error('Error removing subject from curriculum:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('curricula:delete', async (_event, payload: { id: string }) => {
    try {
      const auth = authorizeAcademicMutation(getCurrentActor(), 'curriculum')
      if (!auth.allowed) return { success: false, error: auth.reason }

      db.delete(curricula).where(eq(curricula.id, payload.id)).run()
      return { success: true }
    } catch (error) {
      console.error('Error deleting curriculum:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  // ==========================================
  // 4. ENROLLMENTS (GHI DANH THEO KỲ)
  // ==========================================
  ipcMain.handle(
    'enrollments:list-by-semester',
    async (_event, payload?: { semesterId?: string; classId?: string; search?: string }) => {
      try {
        const actor = getCurrentActor()
        const auth = authorizeScopedStudentRead(actor)
        if (!auth.allowed) return { success: false, enrollments: [], error: auth.reason }

        const results = listScopedEnrollments(db, actor, payload)
        return { success: true, enrollments: results }
      } catch (error) {
        console.error('Error fetching semester enrollments:', error)
        return { success: false, enrollments: [], error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'enrollments:enroll-student',
    async (
      _event,
      payload: {
        studentId: string
        semesterId: string
        curriculumId?: string
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'enrollment')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const { studentId, semesterId, curriculumId } = payload

        // Check if student already enrolled in this semester
        const existing = db
          .select()
          .from(semesterEnrollments)
          .where(
            and(
              eq(semesterEnrollments.studentId, studentId),
              eq(semesterEnrollments.semesterId, semesterId)
            )
          )
          .get()

        if (existing) {
          return { success: false, error: 'Học viên đã được ghi danh vào khóa học này rồi.' }
        }

        const newEnrollment = {
          id: crypto.randomUUID(),
          studentId,
          semesterId,
          curriculumId: curriculumId || null,
          status: 'active' as const,
          enrolledAt: new Date().toISOString()
        }

        db.insert(semesterEnrollments).values(newEnrollment).run()
        return { success: true, enrollment: newEnrollment }
      } catch (error) {
        console.error('Error enrolling student:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'enrollments:update-status',
    async (
      _event,
      payload: {
        id: string
        status: 'active' | 'paused' | 'completed'
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'enrollment')
        if (!auth.allowed) return { success: false, error: auth.reason }

        db.update(semesterEnrollments)
          .set({ status: payload.status })
          .where(eq(semesterEnrollments.id, payload.id))
          .run()
        return { success: true }
      } catch (error) {
        console.error('Error updating enrollment status:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )
}
