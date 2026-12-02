import { ipcMain } from 'electron'
import crypto from 'node:crypto'
import { eq, desc, asc, and, gte, lte, or, sql, isNull, ne, inArray } from 'drizzle-orm'
import { getDb } from '../db'
import {
  classes,
  lessons,
  sessionSchedules,
  subjects,
  semesters,
  curricula,
  profiles,
  attendances,
  teacherClassAssignments
} from '../db/schema'
import {
  getActivityById,
  getTeachingMultiplier,
  ScheduleCategoryType,
  LocationType,
  PERIOD_MINUTES,
  NIGHT_START_TIME
} from '../utils/workloadRules'
import { getCurrentActor } from './auth'
import {
  authorizeAcademicMutation,
  authorizeCreateSchedule,
  authorizeDeleteSchedule,
  authorizeUpdateSchedule
} from '../domain/policies'
import { canActorViewSubject, getTeacherAssignedFootprint } from '../domain/visibility'
import { findTeacherScheduleConflicts } from '../domain/conflicts'
import type { CustomActivitySchedule, TeachingSchedule } from '../domain/types'
import {
  getTeacherAssignments,
  getTeacherSemesterSchedulesForConflict,
  listScopedClasses,
  rowToDomainSchedule
} from '../repositories/scopedQueries'

export function registerClassesAndSessionsIpcHandlers(): void {
  const db = getDb()

  // ==========================================
  // 1. CLASSES (LỚP HỌC)
  // ==========================================
  ipcMain.handle(
    'classes:list',
    async (_event, payload?: { semesterId?: string }) => {
      try {
        const actor = getCurrentActor()
        const results = listScopedClasses(db, actor, payload?.semesterId)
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
        subjectId: string
        curriculumId?: string
        teacherId?: string
        code: string
        name: string
        room?: string
        color?: string
        scheduleRule?: string
        status?: 'active' | 'upcoming' | 'completed'
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'class')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const code = payload.code?.trim().toUpperCase()
        const name = payload.name?.trim()

        if (!code) return { success: false, error: 'Mã lớp không được để trống.' }
        if (!name) return { success: false, error: 'Tên lớp không được để trống.' }
        if (!payload.semesterId) return { success: false, error: 'Vui lòng chọn khóa học.' }
        if (!payload.subjectId) return { success: false, error: 'Vui lòng chọn học phần cho lớp học này.' }

        // Check unique code
        const existing = db.select().from(classes).where(eq(classes.code, code)).get()
        if (existing) {
          return { success: false, error: `Mã lớp "${code}" đã tồn tại.` }
        }

        const now = new Date().toISOString()
        const newClass = {
          id: crypto.randomUUID(),
          semesterId: payload.semesterId,
          subjectId: payload.subjectId,
          curriculumId: payload.curriculumId || null,
          code,
          name,
          room: payload.room?.trim() || null,
          color: payload.color || 'blue',
          scheduleRule: payload.scheduleRule || null,
          status: payload.status || 'active',
          createdAt: now,
          updatedAt: now
        }

        db.transaction((tx) => {
          tx.insert(classes).values(newClass).run()
          if (payload.teacherId) {
            tx.insert(teacherClassAssignments)
              .values({
                id: crypto.randomUUID(),
                teacherId: payload.teacherId,
                classId: newClass.id,
                semesterId: newClass.semesterId,
                createdAt: now
              })
              .run()
          }
        })
        return { success: true, class: newClass }
      } catch (error) {
        console.error('Lỗi khi tạo lớp học:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'classes:assign-teacher',
    async (_event, payload: { classId: string; teacherId: string | null }) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'class')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const cls = db.select().from(classes).where(eq(classes.id, payload.classId)).get()
        if (!cls) return { success: false, error: 'Lớp học không tồn tại.' }

        db.transaction((tx) => {
          tx.delete(teacherClassAssignments)
            .where(
              and(
                eq(teacherClassAssignments.classId, cls.id),
                eq(teacherClassAssignments.semesterId, cls.semesterId)
              )
            )
            .run()

          if (payload.teacherId) {
            tx.insert(teacherClassAssignments)
              .values({
                id: crypto.randomUUID(),
                teacherId: payload.teacherId,
                classId: cls.id,
                semesterId: cls.semesterId,
                createdAt: new Date().toISOString()
              })
              .run()
          }
        })

        return { success: true }
      } catch (error) {
        console.error('Lỗi khi phân công giáo viên:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  ipcMain.handle(
    'classes:delete',
    async (_event, payload: { id: string }) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'class')
        if (!auth.allowed) return { success: false, error: auth.reason }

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
        const actor = getCurrentActor()
        if (!actor) return { success: false, lessons: [], error: 'Chưa đăng nhập.' }
        if (actor.kind === 'teacher') {
          const assignments = getTeacherAssignments(db, actor.profileId)
          if (!canActorViewSubject(actor, payload.subjectId, assignments)) {
            return { success: false, lessons: [], error: 'Bạn không có quyền xem bài học của học phần này.' }
          }
        }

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
        const auth = authorizeAcademicMutation(getCurrentActor(), 'lesson')
        if (!auth.allowed) return { success: false, error: auth.reason }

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
        const auth = authorizeAcademicMutation(getCurrentActor(), 'lesson')
        if (!auth.allowed) return { success: false, error: auth.reason }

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
  // Helper to auto-complete passed schedules
  // ==========================================
  const autoCompletePassedSchedules = (): void => {
    try {
      const now = new Date()
      const currentDate = now.toISOString().slice(0, 10)
      const currentHours = String(now.getHours()).padStart(2, '0')
      const currentMinutes = String(now.getMinutes()).padStart(2, '0')
      const currentTime = `${currentHours}:${currentMinutes}`
      const nowIso = now.toISOString()

      // Find all scheduled sessions that are in the past:
      // (date < currentDate) OR (date == currentDate AND (endTime <= currentTime OR (endTime IS NULL AND startTime <= currentTime)))
      db.update(sessionSchedules)
        .set({
          status: 'completed',
          updatedAt: nowIso
        })
        .where(
          and(
            eq(sessionSchedules.status, 'scheduled'),
            or(
              sql`${sessionSchedules.date} < ${currentDate}`,
              and(
                sql`${sessionSchedules.date} = ${currentDate}`,
                or(
                  sql`${sessionSchedules.endTime} <= ${currentTime}`,
                  and(
                    sql`${sessionSchedules.endTime} IS NULL`,
                    sql`${sessionSchedules.startTime} <= ${currentTime}`
                  )
                )
              )
            )
          )
        )
        .run()
    } catch (err) {
      console.error('Lỗi khi tự động cập nhật ca học hoàn thành:', err)
    }
  }

  // ==========================================
  // 3. SESSION SCHEDULES (LỊCH GIẢNG DẠY CỦA LỚP HỌC & SỰ KIỆN CHUYÊN MÔN)
  // ==========================================
  ipcMain.handle(
    'schedules:list',
    async (
      _event,
      payload?: {
        semesterId?: string
        classId?: string
        type?: string
        date?: string // "YYYY-MM-DD"
        startDate?: string
        endDate?: string
      }
    ) => {
      try {
        // Tự động chuyển ca học sang trạng thái completed nếu thời gian ca học đã qua
        autoCompletePassedSchedules()

        const query = db
          .select({
            id: sessionSchedules.id,
            type: sessionSchedules.type,
            title: sessionSchedules.title,
            activityType: sessionSchedules.activityType,
            locationType: sessionSchedules.locationType,
            quantity: sessionSchedules.quantity,
            standardHours: sessionSchedules.standardHours,
            rawHours: sessionSchedules.rawHours,
            classId: sessionSchedules.classId,
            lessonId: sessionSchedules.lessonId,
            sessionIndex: sessionSchedules.sessionIndex,
            semesterId: sessionSchedules.semesterId,
            subjectId: sessionSchedules.subjectId,
            curriculumId: sessionSchedules.curriculumId,
            teacherId: sessionSchedules.teacherId,
            teacherName: sessionSchedules.teacherName,
            date: sessionSchedules.date,
            startTime: sessionSchedules.startTime,
            endTime: sessionSchedules.endTime,
            room: sessionSchedules.room,
            status: sessionSchedules.status,
            evaluation: sessionSchedules.evaluation,
            notes: sessionSchedules.notes,
            createdAt: sessionSchedules.createdAt,
            updatedAt: sessionSchedules.updatedAt,
            // From lesson (optional if not class teaching)
            lessonTitle: lessons.title,
            lessonOrder: lessons.order,
            lessonType: lessons.type,
            lessonSessionCount: lessons.sessionCount,
            // From class, subject, semester, curriculum (optional if not class teaching)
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
          .leftJoin(lessons, eq(sessionSchedules.lessonId, lessons.id))
          .leftJoin(classes, eq(sessionSchedules.classId, classes.id))
          .leftJoin(subjects, eq(sessionSchedules.subjectId, subjects.id))
          .leftJoin(semesters, eq(sessionSchedules.semesterId, semesters.id))
          .leftJoin(curricula, eq(sessionSchedules.curriculumId, curricula.id))
          .orderBy(sessionSchedules.date, sessionSchedules.startTime)

        const actor = getCurrentActor()
        if (!actor) {
          return { success: true, schedules: [] }
        }

        const conditions: any[] = []

        if (actor.kind === 'teacher') {
          const assignments = getTeacherAssignments(db, actor.profileId)
          const footprint = getTeacherAssignedFootprint(actor.profileId, assignments)
          const classIds = [...footprint.classIds]
          const semesterIds = [...footprint.semesterIds]

          if (semesterIds.length === 0) {
            return { success: true, schedules: [] }
          }

          const customOwnCond = and(
            ne(sessionSchedules.type, 'teaching'),
            eq(sessionSchedules.teacherId, actor.profileId),
            inArray(sessionSchedules.semesterId, semesterIds)
          )

          if (classIds.length > 0) {
            conditions.push(
              or(
                and(
                  eq(sessionSchedules.type, 'teaching'),
                  inArray(sessionSchedules.classId, classIds),
                  inArray(sessionSchedules.semesterId, semesterIds)
                ),
                customOwnCond
              )
            )
          } else {
            conditions.push(customOwnCond)
          }
        } else {
          // Admin: standard teaching schedules (admin custom-activity inspection is out of scope)
          conditions.push(eq(sessionSchedules.type, 'teaching'))
        }

        if (payload?.type && payload.type !== 'all') {
          conditions.push(eq(sessionSchedules.type, payload.type as any))
        }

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
        type?: ScheduleCategoryType
        title?: string
        activityType?: string
        locationType?: LocationType
        quantity?: number
        standardHours?: number
        rawHours?: number
        classId?: string
        lessonId?: string
        sessionIndex?: number
        semesterId?: string
        subjectId?: string
        curriculumId?: string
        date: string // "YYYY-MM-DD"
        startTime: string // "HH:MM"
        endTime: string // "HH:MM"
        room?: string
        notes?: string
        status?: 'scheduled' | 'completed' | 'cancelled'
        teacherId?: string
        teacherName?: string
      }
    ) => {
      try {
        const actor = getCurrentActor()
        if (!actor) return { success: false, error: 'Chưa đăng nhập.' }

        if (!payload.date) return { success: false, error: 'Vui lòng chọn ngày thực hiện.' }
        if (!payload.startTime || !payload.endTime) {
          return { success: false, error: 'Vui lòng nhập khung giờ.' }
        }

        const isNonClass = payload.type && payload.type !== 'teaching'

        // Determine Teacher (teachers can only act for themselves)
        let teacherId = actor.kind === 'teacher' ? actor.profileId : payload.teacherId || null
        let teacherName = actor.kind === 'teacher' ? actor.fullName : payload.teacherName || null

        if (teacherId && actor.kind === 'admin') {
          const matchedProfile = db
            .select({ id: profiles.id, fullName: profiles.fullName })
            .from(profiles)
            .where(or(eq(profiles.id, teacherId), eq(profiles.accountId, teacherId)))
            .get()
          if (matchedProfile) {
            teacherId = matchedProfile.id
            teacherName = teacherName || matchedProfile.fullName
          }
        } else if (!teacherId) {
          const defaultProfile =
            db.select().from(profiles).where(eq(profiles.fullName, 'Quản trị viên Hệ thống')).get() ||
            db.select().from(profiles).get()
          if (defaultProfile) {
            teacherId = defaultProfile.id
            teacherName = defaultProfile.fullName
          }
        }

        const [sh, sm] = payload.startTime.split(':').map((v) => parseInt(v, 10) || 0)
        const [eh, em] = payload.endTime.split(':').map((v) => parseInt(v, 10) || 0)
        const durationMinutes = Math.max(0, eh * 60 + em - (sh * 60 + sm))

        const now = new Date().toISOString()
        const scheduleId = crypto.randomUUID()

        if (isNonClass) {
          // --- Custom Activity / Non-class Event ---
          if (!payload.activityType) {
            return { success: false, error: 'Vui lòng chọn nội dung hoạt động/nhiệm vụ.' }
          }

          const resolvedTeacherId = teacherId || actor.profileId
          const resolvedSemesterId = payload.semesterId || ''
          const assignments = getTeacherAssignments(db, resolvedTeacherId)

          const candidate: CustomActivitySchedule = {
            kind: 'custom_activity',
            id: scheduleId,
            teacherId: resolvedTeacherId,
            semesterId: resolvedSemesterId,
            activityType: payload.activityType,
            title: payload.title?.trim() || payload.activityType,
            date: payload.date,
            startTime: payload.startTime,
            endTime: payload.endTime,
            room: payload.room?.trim() || null,
            classId: payload.classId || null,
            subjectId: payload.subjectId || null,
            status: payload.status || 'scheduled',
            notes: payload.notes?.trim() || null
          }

          const auth = authorizeCreateSchedule(actor, candidate, assignments)
          if (!auth.allowed) {
            return { success: false, error: auth.reason }
          }

          const existingInSemester = getTeacherSemesterSchedulesForConflict(
            db,
            resolvedTeacherId,
            resolvedSemesterId,
            payload.date
          )
          const conflictRes = findTeacherScheduleConflicts(candidate, existingInSemester, assignments)
          if (conflictRes.hasConflict) {
            const first = conflictRes.conflictingSchedules[0]
            return {
              success: false,
              error: `Trùng lịch với "${first.kind === 'custom_activity' ? first.title : 'ca giảng dạy'}" (${first.startTime} - ${first.endTime}) ngày ${first.date}.`
            }
          }

          const activity = getActivityById(payload.activityType)
          let quantity = Number(payload.quantity) || 1
          let rawHours = quantity
          const coeff = activity?.coefficient ?? 1.0

          if (!activity || activity.unit === 'tiết') {
            if (!payload.quantity || Number(payload.quantity) <= 0) {
              quantity = Math.max(1, Math.round(durationMinutes / PERIOD_MINUTES))
            }
            rawHours = quantity
          }

          const standardHours =
            payload.standardHours !== undefined
              ? Number(payload.standardHours)
              : Math.round(rawHours * coeff * 100) / 100

          const title = payload.title?.trim() || activity?.label || payload.activityType
          const locationType = payload.locationType || activity?.locationType || 'hall'

          const newSchedule = {
            id: scheduleId,
            type: payload.type || ('custom_activity' as const),
            title,
            activityType: payload.activityType,
            locationType,
            quantity,
            rawHours,
            standardHours,
            classId: payload.classId || null,
            lessonId: null,
            sessionIndex: 1,
            semesterId: resolvedSemesterId || null,
            subjectId: payload.subjectId || null,
            curriculumId: payload.curriculumId || null,
            date: payload.date,
            startTime: payload.startTime,
            endTime: payload.endTime,
            room: payload.room?.trim() || null,
            notes: payload.notes?.trim() || null,
            status: payload.status || 'scheduled',
            teacherId: resolvedTeacherId,
            teacherName,
            createdAt: now,
            updatedAt: now
          }

          db.insert(sessionSchedules).values(newSchedule).run()
          return { success: true, schedule: newSchedule }
        } else {
          // --- Class-based Teaching Session ---
          if (!payload.classId) return { success: false, error: 'Vui lòng chọn lớp học.' }
          if (!payload.lessonId) return { success: false, error: 'Vui lòng chọn bài học trong giáo trình.' }

          const parentClass = db.select().from(classes).where(eq(classes.id, payload.classId)).get()
          if (!parentClass) {
            return { success: false, error: 'Lớp học không tồn tại.' }
          }

          const semesterId = payload.semesterId || parentClass.semesterId
          const subjectId = payload.subjectId || parentClass.subjectId
          const curriculumId = payload.curriculumId || parentClass.curriculumId || null
          const sessionIndex = Math.max(1, Number(payload.sessionIndex) || 1)

          const candidate: TeachingSchedule = {
            kind: 'teaching',
            id: scheduleId,
            classId: payload.classId,
            lessonId: payload.lessonId,
            sessionIndex,
            semesterId,
            subjectId,
            curriculumId,
            teacherId: teacherId || '',
            date: payload.date,
            startTime: payload.startTime,
            endTime: payload.endTime,
            room: payload.room?.trim() || parentClass.room || null,
            status: payload.status || 'scheduled',
            notes: payload.notes?.trim() || null
          }

          const auth = authorizeCreateSchedule(actor, candidate, [])
          if (!auth.allowed) {
            return { success: false, error: auth.reason }
          }

          const isNight = payload.startTime >= NIGHT_START_TIME
          const locType: LocationType =
            payload.locationType ||
            (parentClass.room?.toLowerCase().includes('thao trường') ||
            parentClass.room?.toLowerCase().includes('bãi tập')
              ? 'field'
              : 'hall')

          const mult = getTeachingMultiplier(locType, isNight)
          const rawHours = Math.round((durationMinutes / PERIOD_MINUTES) * 10) / 10
          const standardHours = Math.round(rawHours * mult * 10) / 10

          const newSchedule = {
            id: scheduleId,
            type: 'teaching' as const,
            title: null,
            activityType: null,
            locationType: locType,
            quantity: rawHours,
            rawHours,
            standardHours,
            classId: payload.classId,
            lessonId: payload.lessonId,
            sessionIndex,
            semesterId,
            subjectId,
            curriculumId,
            date: payload.date,
            startTime: payload.startTime,
            endTime: payload.endTime,
            room: payload.room?.trim() || parentClass.room || null,
            notes: payload.notes?.trim() || null,
            status: payload.status || 'scheduled',
            teacherId,
            teacherName,
            createdAt: now,
            updatedAt: now
          }

          db.insert(sessionSchedules).values(newSchedule).run()
          return { success: true, schedule: newSchedule }
        }
      } catch (error) {
        console.error('Lỗi khi xếp lịch:', error)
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
        type?: ScheduleCategoryType
        title?: string
        activityType?: string
        locationType?: LocationType
        quantity?: number
        standardHours?: number
        rawHours?: number
        semesterId?: string
        classId?: string | null
        subjectId?: string | null
        date?: string
        startTime?: string
        endTime?: string
        room?: string
        notes?: string
        status?: 'scheduled' | 'completed' | 'cancelled'
      }
    ) => {
      try {
        const actor = getCurrentActor()
        if (!actor) return { success: false, error: 'Chưa đăng nhập.' }
        if (!payload.id) return { success: false, error: 'Thiếu ID ca học.' }

        const existing = db
          .select()
          .from(sessionSchedules)
          .where(eq(sessionSchedules.id, payload.id))
          .get()
        if (!existing) return { success: false, error: 'Ca học không tồn tại.' }

        const domainExisting = rowToDomainSchedule(existing)
        const assignmentOwnerId =
          actor.kind === 'teacher' ? actor.profileId : existing.teacherId || ''
        const assignments = assignmentOwnerId
          ? getTeacherAssignments(db, assignmentOwnerId)
          : []
        const patchForAuth = {
          title: payload.title,
          activityType: payload.activityType,
          semesterId: payload.semesterId,
          classId: payload.classId,
          subjectId: payload.subjectId,
          date: payload.date,
          startTime: payload.startTime,
          endTime: payload.endTime,
          room: payload.room,
          notes: payload.notes,
          status: payload.status
        }
        const auth = authorizeUpdateSchedule(actor, domainExisting, patchForAuth, assignments)
        if (!auth.allowed) return { success: false, error: auth.reason }

        const nextDate = payload.date ?? existing.date
        const nextStart = payload.startTime ?? existing.startTime
        const nextEnd = payload.endTime ?? existing.endTime
        const nextSemesterId = payload.semesterId ?? existing.semesterId
        const nextStatus = payload.status ?? existing.status

        if (existing.type !== 'teaching' && nextStatus !== 'cancelled' && existing.teacherId && nextSemesterId) {
          const existingInSemester = getTeacherSemesterSchedulesForConflict(
            db,
            existing.teacherId,
            nextSemesterId,
            nextDate
          )
          const conflictRes = findTeacherScheduleConflicts(
            {
              teacherId: existing.teacherId,
              semesterId: nextSemesterId,
              date: nextDate,
              startTime: nextStart,
              endTime: nextEnd
            },
            existingInSemester,
            assignments,
            payload.id
          )
          if (conflictRes.hasConflict) {
            const first = conflictRes.conflictingSchedules[0]
            return {
              success: false,
              error: `Trùng lịch với "${first.kind === 'custom_activity' ? first.title : 'ca giảng dạy'}" (${first.startTime} - ${first.endTime}) ngày ${first.date}.`
            }
          }
        }

        const updates: any = {
          updatedAt: new Date().toISOString()
        }
        if (payload.type !== undefined) updates.type = payload.type
        if (payload.title !== undefined) updates.title = payload.title?.trim() || null
        if (payload.activityType !== undefined) updates.activityType = payload.activityType
        if (payload.locationType !== undefined) updates.locationType = payload.locationType
        if (payload.quantity !== undefined) updates.quantity = payload.quantity
        if (payload.rawHours !== undefined) updates.rawHours = payload.rawHours
        if (payload.standardHours !== undefined) updates.standardHours = payload.standardHours
        if (payload.semesterId !== undefined) updates.semesterId = payload.semesterId || null
        if (payload.classId !== undefined) updates.classId = payload.classId || null
        if (payload.subjectId !== undefined) updates.subjectId = payload.subjectId || null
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
        const actor = getCurrentActor()
        if (!actor) return { success: false, error: 'Chưa đăng nhập.' }
        if (!payload.id) return { success: false, error: 'Thiếu ID ca học.' }

        // Kiểm tra thông tin ca học hiện tại
        const schedule = db
          .select()
          .from(sessionSchedules)
          .where(eq(sessionSchedules.id, payload.id))
          .get()

        if (!schedule) {
          return { success: false, error: 'Ca học không tồn tại.' }
        }

        const auth = authorizeDeleteSchedule(actor, rowToDomainSchedule(schedule))
        if (!auth.allowed) {
          return { success: false, error: auth.reason }
        }

        // 1. Không cho phép xóa ca học đã hoàn thành
        if (schedule.status === 'completed') {
          return {
            success: false,
            error: 'Không thể xóa ca học đã hoàn thành.'
          }
        }

        // 2. Không cho phép xóa nếu thời gian ca học đã qua (dựa trên ngày và giờ kết thúc / bắt đầu)
        const sessionEndTimeStr = schedule.endTime || schedule.startTime || '23:59'
        const sessionDateTime = new Date(`${schedule.date}T${sessionEndTimeStr}:00`)
        const now = new Date()

        if (sessionDateTime < now) {
          return {
            success: false,
            error: 'Không thể xóa ca học trong quá khứ hoặc thời gian ca học đã qua.'
          }
        }

        db.delete(attendances).where(eq(attendances.scheduleId, payload.id)).run()
        db.delete(sessionSchedules).where(eq(sessionSchedules.id, payload.id)).run()
        return { success: true }
      } catch (error) {
        console.error('Lỗi khi xóa ca học khỏi lịch:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )
}
