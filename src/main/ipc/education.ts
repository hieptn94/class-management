import { ipcMain } from 'electron'
import crypto from 'node:crypto'
import { eq, desc, and } from 'drizzle-orm'
import { getDb } from '../db'
import {
  semesters,
  subjects,
  curricula,
  curriculumSubjects,
  semesterEnrollments,
  students
} from '../db/schema'

export function registerEducationIpcHandlers(): void {
  const db = getDb()

  // ==========================================
  // 1. SEMESTERS (KỲ HỌC LINH HOẠT)
  // ==========================================
  ipcMain.handle('semesters:list', async () => {
    try {
      const allSemesters = db.select().from(semesters).orderBy(desc(semesters.createdAt)).all()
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
        const name = payload.name?.trim()
        if (!name) {
          return { success: false, error: 'Tên kỳ học không được để trống.' }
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
      }
    ) => {
      try {
        const { id, ...data } = payload
        const updateData: Record<string, any> = { updatedAt: new Date().toISOString() }

        if (data.name !== undefined) updateData.name = data.name.trim()
        if (data.year !== undefined) updateData.year = data.year.trim()
        if (data.startDate !== undefined) updateData.startDate = data.startDate
        if (data.endDate !== undefined) updateData.endDate = data.endDate
        if (data.status !== undefined) updateData.status = data.status
        if (data.color !== undefined) updateData.color = data.color

        db.update(semesters).set(updateData).where(eq(semesters.id, id)).run()
        return { success: true }
      } catch (error) {
        console.error('Error updating semester:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle('semesters:delete', async (_event, payload: { id: string }) => {
    try {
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
  ipcMain.handle('subjects:list', async () => {
    try {
      const allSubjects = db.select().from(subjects).orderBy(subjects.name).all()
      return { success: true, subjects: allSubjects }
    } catch (error) {
      console.error('Error fetching subjects:', error)
      return { success: false, subjects: [], error: (error as Error).message }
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
        const code = payload.code?.trim().toUpperCase()
        const name = payload.name?.trim()

        if (!code || !name) {
          return { success: false, error: 'Mã môn và tên môn học không được để trống.' }
        }

        const existing = db.select().from(subjects).where(eq(subjects.code, code)).get()
        if (existing) {
          return { success: false, error: `Mã môn "${code}" đã tồn tại.` }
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
      db.delete(subjects).where(eq(subjects.id, payload.id)).run()
      return { success: true }
    } catch (error) {
      console.error('Error deleting subject:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  // ==========================================
  // 3. CURRICULA (KHUNG CHƯƠNG TRÌNH ĐÀO TẠO)
  // ==========================================
  ipcMain.handle('curricula:list', async () => {
    try {
      const allCurricula = db.select().from(curricula).orderBy(desc(curricula.createdAt)).all()
      return { success: true, curricula: allCurricula }
    } catch (error) {
      console.error('Error fetching curricula:', error)
      return { success: false, curricula: [], error: (error as Error).message }
    }
  })

  ipcMain.handle('curricula:get-with-subjects', async (_event, payload: { id: string }) => {
    try {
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
      db.delete(curriculumSubjects).where(eq(curriculumSubjects.id, payload.id)).run()
      return { success: true }
    } catch (error) {
      console.error('Error removing subject from curriculum:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('curricula:delete', async (_event, payload: { id: string }) => {
    try {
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
    async (_event, payload?: { semesterId?: string }) => {
      try {
        if (!payload?.semesterId) {
          // List all enrollments
          const results = db
            .select({
              id: semesterEnrollments.id,
              studentId: students.id,
              studentName: students.name,
              semesterId: semesters.id,
              semesterName: semesters.name,
              curriculumId: curricula.id,
              curriculumName: curricula.name,
              status: semesterEnrollments.status,
              enrolledAt: semesterEnrollments.enrolledAt
            })
            .from(semesterEnrollments)
            .innerJoin(students, eq(semesterEnrollments.studentId, students.id))
            .innerJoin(semesters, eq(semesterEnrollments.semesterId, semesters.id))
            .leftJoin(curricula, eq(semesterEnrollments.curriculumId, curricula.id))
            .orderBy(desc(semesterEnrollments.enrolledAt))
            .all()
          return { success: true, enrollments: results }
        }

        const results = db
          .select({
            id: semesterEnrollments.id,
            studentId: students.id,
            studentName: students.name,
            semesterId: semesters.id,
            semesterName: semesters.name,
            curriculumId: curricula.id,
            curriculumName: curricula.name,
            status: semesterEnrollments.status,
            enrolledAt: semesterEnrollments.enrolledAt
          })
          .from(semesterEnrollments)
          .innerJoin(students, eq(semesterEnrollments.studentId, students.id))
          .innerJoin(semesters, eq(semesterEnrollments.semesterId, semesters.id))
          .leftJoin(curricula, eq(semesterEnrollments.curriculumId, curricula.id))
          .where(eq(semesterEnrollments.semesterId, payload.semesterId))
          .orderBy(desc(semesterEnrollments.enrolledAt))
          .all()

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
          return { success: false, error: 'Học viên đã được ghi danh vào kỳ học này rồi.' }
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
