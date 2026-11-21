import { ipcMain } from 'electron'
import crypto from 'node:crypto'
import { eq, desc, asc, and, gte, lte } from 'drizzle-orm'
import { getDb } from '../db'
import {
  classes,
  lessons,
  sessions,
  sessionSchedules,
  subjects,
  semesters,
  curricula
} from '../db/schema'

export function registerClassesAndSessionsIpcHandlers(): void {
  const db = getDb()

  // ==========================================
  // 1. CLASSES (LỚP HỌC)
  // ==========================================
  ipcMain.handle(
    'classes:list',
    async (_event, payload?: { semesterId?: string }) => {
      try {
        const query = db
          .select({
            id: classes.id,
            semesterId: classes.semesterId,
            curriculumId: classes.curriculumId,
            subjectId: classes.subjectId,
            code: classes.code,
            name: classes.name,
            room: classes.room,
            color: classes.color,
            scheduleRule: classes.scheduleRule,
            status: classes.status,
            createdAt: classes.createdAt,
            updatedAt: classes.updatedAt,
            subjectName: subjects.name,
            subjectCode: subjects.code,
            subjectPeriods: subjects.periods,
            semesterName: semesters.name,
            curriculumName: curricula.name,
            curriculumCode: curricula.code
          })
          .from(classes)
          .leftJoin(subjects, eq(classes.subjectId, subjects.id))
          .leftJoin(semesters, eq(classes.semesterId, semesters.id))
          .leftJoin(curricula, eq(classes.curriculumId, curricula.id))
          .orderBy(desc(classes.createdAt))

        let results
        if (payload?.semesterId && payload.semesterId !== 'all') {
          results = query.where(eq(classes.semesterId, payload.semesterId)).all()
        } else {
          results = query.all()
        }

        return { success: true, classes: results }
      } catch (error) {
        console.error('Lỗi khi lấy danh sách lớp học:', error)
        return { success: false, classes: [], error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'classes:create',
    async (
      _event,
      payload: {
        semesterId: string
        curriculumId?: string
        subjectId?: string
        code: string
        name: string
        room?: string
        color?: string
        scheduleRule?: string
        status?: 'active' | 'upcoming' | 'completed'
      }
    ) => {
      try {
        const code = payload.code?.trim().toUpperCase()
        const name = payload.name?.trim()

        if (!code) return { success: false, error: 'Mã lớp không được để trống.' }
        if (!name) return { success: false, error: 'Tên lớp không được để trống.' }
        if (!payload.semesterId) return { success: false, error: 'Vui lòng chọn kỳ học.' }

        // Check unique code
        const existing = db.select().from(classes).where(eq(classes.code, code)).get()
        if (existing) {
          return { success: false, error: `Mã lớp "${code}" đã tồn tại.` }
        }

        const now = new Date().toISOString()
        const newClass = {
          id: crypto.randomUUID(),
          semesterId: payload.semesterId,
          curriculumId: payload.curriculumId || null,
          subjectId: payload.subjectId || null,
          code,
          name,
          room: payload.room?.trim() || null,
          color: payload.color || 'blue',
          scheduleRule: payload.scheduleRule || null,
          status: payload.status || 'active',
          createdAt: now,
          updatedAt: now
        }

        db.insert(classes).values(newClass).run()
        return { success: true, class: newClass }
      } catch (error) {
        console.error('Lỗi khi tạo lớp học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'classes:delete',
    async (_event, payload: { id: string }) => {
      try {
        if (!payload.id) return { success: false, error: 'Thiếu ID lớp học.' }
        db.delete(classes).where(eq(classes.id, payload.id)).run()
        return { success: true }
      } catch (error) {
        console.error('Lỗi khi xóa lớp học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // ==========================================
  // 2. LESSONS (BÀI HỌC TRONG MÔN HỌC)
  // ==========================================
  ipcMain.handle(
    'lessons:list',
    async (_event, payload: { subjectId: string }) => {
      try {
        if (!payload.subjectId) return { success: false, lessons: [], error: 'Thiếu ID môn học.' }

        const allLessons = db
          .select()
          .from(lessons)
          .where(eq(lessons.subjectId, payload.subjectId))
          .orderBy(asc(lessons.order))
          .all()

        return { success: true, lessons: allLessons }
      } catch (error) {
        console.error('Lỗi khi lấy danh sách bài học:', error)
        return { success: false, lessons: [], error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'lessons:create',
    async (
      _event,
      payload: {
        subjectId: string
        order?: number
        title: string
        type: 'theory' | 'practice' | 'exam'
        sessionCount: number // Ít nhất 1 buổi
        description?: string
      }
    ) => {
      try {
        if (!payload.subjectId) return { success: false, error: 'Thiếu ID môn học.' }
        const title = payload.title?.trim()
        if (!title) return { success: false, error: 'Tên bài học không được để trống.' }

        const sessionCount = Math.max(1, Number(payload.sessionCount) || 1)
        const type = payload.type || 'theory'

        // Determine next order
        let order = payload.order
        if (order === undefined) {
          const currentLessons = db
            .select()
            .from(lessons)
            .where(eq(lessons.subjectId, payload.subjectId))
            .all()
          order = currentLessons.length + 1
        }

        const now = new Date().toISOString()
        const lessonId = crypto.randomUUID()
        const newLesson = {
          id: lessonId,
          subjectId: payload.subjectId,
          order,
          title,
          type,
          sessionCount,
          description: payload.description?.trim() || null,
          createdAt: now,
          updatedAt: now
        }

        // Insert Lesson
        db.insert(lessons).values(newLesson).run()

        // Automatically generate `sessionCount` template sessions for this lesson
        for (let i = 1; i <= sessionCount; i++) {
          const sessionTitle =
            sessionCount > 1
              ? `${title} (Buổi ${i}/${sessionCount})`
              : title

          db.insert(sessions)
            .values({
              id: crypto.randomUUID(),
              lessonId,
              subjectId: payload.subjectId,
              sessionIndex: i,
              title: sessionTitle,
              type,
              description: payload.description?.trim() || null,
              createdAt: now,
              updatedAt: now
            })
            .run()
        }

        return { success: true, lesson: newLesson }
      } catch (error) {
        console.error('Lỗi khi tạo bài học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'lessons:delete',
    async (_event, payload: { id: string }) => {
      try {
        if (!payload.id) return { success: false, error: 'Thiếu ID bài học.' }
        db.delete(lessons).where(eq(lessons.id, payload.id)).run()
        return { success: true }
      } catch (error) {
        console.error('Lỗi khi xóa bài học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // ==========================================
  // 3. SESSIONS (SESSION MẪU CỦA BÀI HỌC)
  // ==========================================
  ipcMain.handle(
    'sessions:listBySubject',
    async (_event, payload: { subjectId: string }) => {
      try {
        if (!payload.subjectId) return { success: false, sessions: [], error: 'Thiếu ID môn học.' }

        const templateSessions = db
          .select({
            id: sessions.id,
            lessonId: sessions.lessonId,
            subjectId: sessions.subjectId,
            sessionIndex: sessions.sessionIndex,
            title: sessions.title,
            type: sessions.type,
            description: sessions.description,
            lessonTitle: lessons.title,
            lessonOrder: lessons.order,
            lessonType: lessons.type,
            lessonSessionCount: lessons.sessionCount
          })
          .from(sessions)
          .innerJoin(lessons, eq(sessions.lessonId, lessons.id))
          .where(eq(sessions.subjectId, payload.subjectId))
          .orderBy(asc(lessons.order), asc(sessions.sessionIndex))
          .all()

        return { success: true, sessions: templateSessions }
      } catch (error) {
        console.error('Lỗi khi lấy danh sách session mẫu:', error)
        return { success: false, sessions: [], error: (error as Error).message }
      }
    }
  )

  // ==========================================
  // 4. SESSION SCHEDULES (XẾP LỊCH THỰC TẾ TRÊN CALENDAR)
  // ==========================================
  ipcMain.handle(
    'schedules:list',
    async (
      _event,
      payload?: {
        semesterId?: string
        classId?: string
        date?: string // "YYYY-MM-DD"
        startDate?: string
        endDate?: string
      }
    ) => {
      try {
        const query = db
          .select({
            id: sessionSchedules.id,
            sessionId: sessionSchedules.sessionId,
            classId: sessionSchedules.classId,
            semesterId: sessionSchedules.semesterId,
            subjectId: sessionSchedules.subjectId,
            curriculumId: sessionSchedules.curriculumId,
            date: sessionSchedules.date,
            startTime: sessionSchedules.startTime,
            endTime: sessionSchedules.endTime,
            room: sessionSchedules.room,
            status: sessionSchedules.status,
            notes: sessionSchedules.notes,
            createdAt: sessionSchedules.createdAt,
            // From template session & lesson
            sessionTitle: sessions.title,
            sessionType: sessions.type,
            sessionIndex: sessions.sessionIndex,
            lessonId: lessons.id,
            lessonTitle: lessons.title,
            lessonOrder: lessons.order,
            lessonType: lessons.type,
            lessonSessionCount: lessons.sessionCount,
            // From class, subject, semester, curriculum
            className: classes.name,
            classCode: classes.code,
            classColor: classes.color,
            semesterName: semesters.name,
            subjectName: subjects.name,
            subjectCode: subjects.code,
            subjectColor: subjects.color,
            curriculumName: curricula.name,
            curriculumCode: curricula.code
          })
          .from(sessionSchedules)
          .innerJoin(sessions, eq(sessionSchedules.sessionId, sessions.id))
          .innerJoin(lessons, eq(sessions.lessonId, lessons.id))
          .innerJoin(classes, eq(sessionSchedules.classId, classes.id))
          .innerJoin(subjects, eq(sessionSchedules.subjectId, subjects.id))
          .innerJoin(semesters, eq(sessionSchedules.semesterId, semesters.id))
          .leftJoin(curricula, eq(sessionSchedules.curriculumId, curricula.id))
          .orderBy(sessionSchedules.date, sessionSchedules.startTime)

        const conditions: any[] = []

        if (payload?.semesterId && payload.semesterId !== 'all') {
          conditions.push(eq(sessionSchedules.semesterId, payload.semesterId))
        }

        if (payload?.classId) {
          conditions.push(eq(sessionSchedules.classId, payload.classId))
        }

        if (payload?.date) {
          conditions.push(eq(sessionSchedules.date, payload.date))
        } else {
          if (payload?.startDate) {
            conditions.push(gte(sessionSchedules.date, payload.startDate))
          }
          if (payload?.endDate) {
            conditions.push(lte(sessionSchedules.date, payload.endDate))
          }
        }

        let results
        if (conditions.length > 0) {
          results = query.where(and(...conditions)).all()
        } else {
          results = query.all()
        }

        return { success: true, schedules: results }
      } catch (error) {
        console.error('Lỗi khi lấy lịch học session_schedules:', error)
        return { success: false, schedules: [], error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'schedules:create',
    async (
      _event,
      payload: {
        sessionId: string
        classId: string
        semesterId: string
        subjectId?: string
        curriculumId?: string
        date: string // "YYYY-MM-DD"
        startTime: string // "HH:MM"
        endTime: string // "HH:MM"
        room?: string
        notes?: string
        status?: 'scheduled' | 'completed' | 'cancelled'
      }
    ) => {
      try {
        if (!payload.sessionId) return { success: false, error: 'Vui lòng chọn bài học (session mẫu).' }
        if (!payload.classId) return { success: false, error: 'Vui lòng chọn lớp học.' }
        if (!payload.semesterId) return { success: false, error: 'Vui lòng chọn kỳ học.' }
        if (!payload.date) return { success: false, error: 'Vui lòng chọn ngày học.' }
        if (!payload.startTime || !payload.endTime) {
          return { success: false, error: 'Vui lòng nhập khung giờ học.' }
        }

        // Lookup template session if subjectId or curriculumId missing
        const templateSession = db
          .select()
          .from(sessions)
          .where(eq(sessions.id, payload.sessionId))
          .get()

        if (!templateSession) {
          return { success: false, error: 'Session mẫu của bài học không tồn tại.' }
        }

        const subjectId = payload.subjectId || templateSession.subjectId

        let finalCurriculumId = payload.curriculumId || null
        if (!finalCurriculumId) {
          const parentClass = db.select().from(classes).where(eq(classes.id, payload.classId)).get()
          if (parentClass?.curriculumId) {
            finalCurriculumId = parentClass.curriculumId
          }
        }

        const now = new Date().toISOString()
        const newSchedule = {
          id: crypto.randomUUID(),
          sessionId: payload.sessionId,
          classId: payload.classId,
          semesterId: payload.semesterId,
          subjectId,
          curriculumId: finalCurriculumId,
          date: payload.date,
          startTime: payload.startTime,
          endTime: payload.endTime,
          room: payload.room?.trim() || null,
          notes: payload.notes?.trim() || null,
          status: payload.status || 'scheduled',
          createdAt: now,
          updatedAt: now
        }

        db.insert(sessionSchedules).values(newSchedule).run()
        return { success: true, schedule: newSchedule }
      } catch (error) {
        console.error('Lỗi khi xếp lịch bài học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'schedules:update',
    async (
      _event,
      payload: {
        id: string
        date?: string
        startTime?: string
        endTime?: string
        room?: string
        notes?: string
        status?: 'scheduled' | 'completed' | 'cancelled'
      }
    ) => {
      try {
        if (!payload.id) return { success: false, error: 'Thiếu ID ca học.' }

        const existing = db
          .select()
          .from(sessionSchedules)
          .where(eq(sessionSchedules.id, payload.id))
          .get()
        if (!existing) return { success: false, error: 'Ca học không tồn tại.' }

        const updates: any = {
          updatedAt: new Date().toISOString()
        }
        if (payload.date !== undefined) updates.date = payload.date
        if (payload.startTime !== undefined) updates.startTime = payload.startTime
        if (payload.endTime !== undefined) updates.endTime = payload.endTime
        if (payload.room !== undefined) updates.room = payload.room?.trim() || null
        if (payload.notes !== undefined) updates.notes = payload.notes?.trim() || null
        if (payload.status !== undefined) updates.status = payload.status

        db.update(sessionSchedules).set(updates).where(eq(sessionSchedules.id, payload.id)).run()
        return { success: true }
      } catch (error) {
        console.error('Lỗi khi cập nhật ca học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'schedules:delete',
    async (_event, payload: { id: string }) => {
      try {
        if (!payload.id) return { success: false, error: 'Thiếu ID ca học.' }
        db.delete(sessionSchedules).where(eq(sessionSchedules.id, payload.id)).run()
        return { success: true }
      } catch (error) {
        console.error('Lỗi khi xóa ca học khỏi lịch:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )
}
