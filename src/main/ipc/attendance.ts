import { ipcMain } from 'electron'
import crypto from 'node:crypto'
import { eq, and, sql, inArray } from 'drizzle-orm'
import { getDb } from '../db'
import {
  accounts,
  attendances,
  sessionSchedules,
  classes,
  lessons,
  subjects,
  curricula,
  semesters,
  students,
  semesterEnrollments,
  profiles,
  teacherClassAssignments
} from '../db/schema'
import { hashSecret, generateRecoveryCode } from '../utils/crypto'
import { getCurrentActor } from './auth'
import { authorizeAcademicMutation } from '../domain/policies'
import { canActorViewClass, getTeacherAssignedFootprint } from '../domain/visibility'
import { getTeacherAssignments } from '../repositories/scopedQueries'

function generateReadablePassword(length = 10): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length]
  }
  return out
}

export function registerAttendanceIpcHandlers(): void {
  const db = getDb()

  // 1. Get session info, syllabus lesson, student roster, and existing attendance records
  ipcMain.handle('attendance:get-session-roster', async (_event, payload: { scheduleId: string }) => {
    try {
      const { scheduleId } = payload
      if (!scheduleId) {
        return { success: false, error: 'Mã buổi học không hợp lệ.' }
      }

      // Fetch schedule detail
      const scheduleRecord = db
        .select({
          id: sessionSchedules.id,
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
          // From class
          className: classes.name,
          classCode: classes.code,
          classColor: classes.color,
          // From lesson
          lessonTitle: lessons.title,
          lessonOrder: lessons.order,
          lessonType: lessons.type,
          lessonSessionCount: lessons.sessionCount,
          lessonDescription: lessons.description,
          // From subject
          subjectName: subjects.name,
          subjectCode: subjects.code,
          // From semester & curriculum
          semesterName: semesters.name,
          curriculumName: curricula.name,
          curriculumCode: curricula.code
        })
        .from(sessionSchedules)
        .innerJoin(classes, eq(sessionSchedules.classId, classes.id))
        .innerJoin(lessons, eq(sessionSchedules.lessonId, lessons.id))
        .innerJoin(subjects, eq(sessionSchedules.subjectId, subjects.id))
        .innerJoin(semesters, eq(sessionSchedules.semesterId, semesters.id))
        .leftJoin(curricula, eq(sessionSchedules.curriculumId, curricula.id))
        .where(eq(sessionSchedules.id, scheduleId))
        .get()

      if (!scheduleRecord) {
        return { success: false, error: 'Không tìm thấy thông tin buổi học.' }
      }

      const actor = getCurrentActor()
      if (actor?.kind === 'teacher' && scheduleRecord.classId && scheduleRecord.semesterId) {
        const assignments = getTeacherAssignments(db, actor.profileId)
        if (!canActorViewClass(actor, scheduleRecord.classId, scheduleRecord.semesterId, assignments)) {
          return { success: false, error: 'Bạn không được phân công giảng dạy lớp học này.' }
        }
      }

      // Check if session start time has passed (to allow/disallow teacher change)
      const sessionStart = new Date(`${scheduleRecord.date}T${scheduleRecord.startTime}:00`)
      const now = new Date()
      const canChangeTeacher = scheduleRecord.status !== 'completed' && now < sessionStart

      // Query trainees enrolled in this semester/curriculum
      let enrolledStudents = db
        .select({
          studentId: students.id,
          studentName: students.name,
          curriculumId: semesterEnrollments.curriculumId
        })
        .from(semesterEnrollments)
        .innerJoin(students, eq(semesterEnrollments.studentId, students.id))
        .where(
          and(
            eq(semesterEnrollments.semesterId, scheduleRecord.semesterId),
            eq(semesterEnrollments.status, 'active')
          )
        )
        .all()

      // If class has a specific curriculum, filter trainees of that curriculum
      if (scheduleRecord.curriculumId) {
        const matchingStudents = enrolledStudents.filter(
          (s) => s.curriculumId === scheduleRecord.curriculumId
        )
        if (matchingStudents.length > 0) {
          enrolledStudents = matchingStudents
        }
      }

      // Fallback to all students if none enrolled in semester
      let studentList: { id: string; name: string }[] = enrolledStudents.map((s) => ({
        id: s.studentId,
        name: s.studentName
      }))

      if (studentList.length === 0) {
        const allStudents = db.select({ id: students.id, name: students.name }).from(students).all()
        studentList = allStudents
      }

      // Fetch existing attendance records for this schedule
      const existingAttendance = db
        .select()
        .from(attendances)
        .where(eq(attendances.scheduleId, scheduleId))
        .all()

      const attendanceMap = new Map(existingAttendance.map((a) => [a.studentId, a]))

      // Build roster with rule:
      // Default status is 'present'. If present, evaluation defaults to 'pass'.
      const roster = studentList.map((st) => {
        const att = attendanceMap.get(st.id)
        const status = (att?.status as 'present' | 'absent') || 'present'
        const evaluation =
          status === 'absent'
            ? null
            : ((att?.evaluation as 'good' | 'pass' | 'fail') || 'pass')

        return {
          studentId: st.id,
          studentName: st.name,
          attendanceId: att?.id || null,
          status,
          remarks: att?.remarks || '',
          evaluation,
          isRecorded: Boolean(att)
        }
      })

      const presentCount = roster.filter((r) => r.status === 'present').length
      const absentCount = roster.filter((r) => r.status === 'absent').length
      const goodCount = roster.filter((r) => r.status === 'present' && r.evaluation === 'good').length
      const passCount = roster.filter((r) => r.status === 'present' && r.evaluation === 'pass').length
      const failCount = roster.filter((r) => r.status === 'present' && r.evaluation === 'fail').length

      return {
        success: true,
        session: {
          ...scheduleRecord,
          canChangeTeacher
        },
        roster,
        summary: {
          totalStudents: roster.length,
          presentCount,
          absentCount,
          goodCount,
          passCount,
          failCount,
          attendanceRate: roster.length > 0 ? Math.round((presentCount / roster.length) * 100) : 0,
          isCompleted: scheduleRecord.status === 'completed'
        }
      }
    } catch (error) {
      console.error('Error in attendance:get-session-roster:', error)
      return { success: false, error: (error as Error).message }
    }
  })

  // 2. Save attendance and remarks
  ipcMain.handle(
    'attendance:save',
    async (
      _event,
      payload: {
        scheduleId: string
        sessionNotes?: string
        overallEvaluation?: 'good' | 'pass' | 'fail' | null
        markCompleted?: boolean
        records: Array<{
          studentId: string
          status: 'present' | 'absent'
          remarks?: string
          evaluation?: 'good' | 'pass' | 'fail' | null
        }>
      }
    ) => {
      try {
        const actor = getCurrentActor()
        if (!actor) return { success: false, error: 'Chưa đăng nhập.' }

        if (actor.kind === 'teacher' && payload.scheduleId) {
          const sched = db
            .select({
              type: sessionSchedules.type,
              classId: sessionSchedules.classId,
              semesterId: sessionSchedules.semesterId
            })
            .from(sessionSchedules)
            .where(eq(sessionSchedules.id, payload.scheduleId))
            .get()
          if (!sched || sched.type !== 'teaching' || !sched.classId || !sched.semesterId) {
            return { success: false, error: 'Chỉ có thể điểm danh cho ca giảng dạy theo lớp.' }
          }
          const assignments = getTeacherAssignments(db, actor.profileId)
          if (!canActorViewClass(actor, sched.classId, sched.semesterId, assignments)) {
            return { success: false, error: 'Bạn không được phân công giảng dạy lớp học này.' }
          }
        }
        const { scheduleId, sessionNotes, overallEvaluation, markCompleted = true, records } = payload
        if (!scheduleId || !records) {
          return { success: false, error: 'Dữ liệu điểm danh không hợp lệ.' }
        }

        // Kiểm tra ca học: Không cho phép cập nhật điểm danh nếu ca học đã hoàn thành hoặc đã qua thời gian
        const scheduleRecord = db
          .select({
            id: sessionSchedules.id,
            date: sessionSchedules.date,
            startTime: sessionSchedules.startTime,
            endTime: sessionSchedules.endTime,
            status: sessionSchedules.status
          })
          .from(sessionSchedules)
          .where(eq(sessionSchedules.id, scheduleId))
          .get()

        if (!scheduleRecord) {
          return { success: false, error: 'Không tìm thấy ca học.' }
        }

        if (scheduleRecord.status === 'completed') {
          return {
            success: false,
            error: 'Không thể cập nhật điểm danh: Buổi học đã hoàn thành.'
          }
        }

        const endTimeStr = scheduleRecord.endTime || scheduleRecord.startTime || '23:59'
        const sessionEndDateTime = new Date(`${scheduleRecord.date}T${endTimeStr}:00`)
        const nowTime = new Date()

        if (sessionEndDateTime < nowTime) {
          return {
            success: false,
            error: 'Không thể cập nhật điểm danh: Thời gian buổi học đã qua.'
          }
        }

        // Validate rule: If absent, must provide reason in remarks
        for (const item of records) {
          if (item.status === 'absent' && !item.remarks?.trim()) {
            return {
              success: false,
              error: 'Học viên vắng mặt bắt buộc phải có lý do.'
            }
          }
        }

        const now = new Date().toISOString()

        db.transaction((tx) => {
          for (const item of records) {
            const existing = tx
              .select()
              .from(attendances)
              .where(
                and(
                  eq(attendances.scheduleId, scheduleId),
                  eq(attendances.studentId, item.studentId)
                )
              )
              .get()

            const cleanRemarks = item.remarks?.trim() || null
            // If present, default to 'pass' if not explicitly set; if absent, evaluation is null
            const cleanEval = item.status === 'absent' ? null : item.evaluation || 'pass'

            if (existing) {
              tx.update(attendances)
                .set({
                  status: item.status,
                  remarks: cleanRemarks,
                  evaluation: cleanEval,
                  updatedAt: now
                })
                .where(eq(attendances.id, existing.id))
                .run()
            } else {
              tx.insert(attendances)
                .values({
                  id: crypto.randomUUID(),
                  scheduleId,
                  studentId: item.studentId,
                  status: item.status,
                  remarks: cleanRemarks,
                  evaluation: cleanEval,
                  createdAt: now,
                  updatedAt: now
                })
                .run()
            }
          }

          // Update session schedule notes, evaluation & status
          const scheduleUpdate: Record<string, any> = { updatedAt: now }
          if (sessionNotes !== undefined) {
            scheduleUpdate.notes = sessionNotes.trim() || null
          }
          if (overallEvaluation !== undefined) {
            scheduleUpdate.evaluation = overallEvaluation
          }
          if (markCompleted) {
            scheduleUpdate.status = 'completed'
          }

          tx.update(sessionSchedules)
            .set(scheduleUpdate)
            .where(eq(sessionSchedules.id, scheduleId))
            .run()
        })

        return {
          success: true,
          savedCount: records.length,
          message: 'Đã lưu điểm danh và đánh giá thành công!'
        }
      } catch (error) {
        console.error('Error saving attendance:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // 3. Change teacher with time constraint validation
  ipcMain.handle(
    'attendance:change-teacher',
    async (_event, payload: { scheduleId: string; newTeacherProfileId: string }) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'class')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const { scheduleId, newTeacherProfileId } = payload
        if (!scheduleId || !newTeacherProfileId) {
          return { success: false, error: 'Thông tin đổi giáo viên không hợp lệ.' }
        }

        const scheduleRecord = db
          .select({
            id: sessionSchedules.id,
            date: sessionSchedules.date,
            startTime: sessionSchedules.startTime,
            status: sessionSchedules.status
          })
          .from(sessionSchedules)
          .where(eq(sessionSchedules.id, scheduleId))
          .get()

        if (!scheduleRecord) {
          return { success: false, error: 'Không tìm thấy buổi học.' }
        }

        // Time constraint: Cannot change teacher if session has started or is completed
        const sessionStart = new Date(`${scheduleRecord.date}T${scheduleRecord.startTime}:00`)
        const now = new Date()

        if (scheduleRecord.status === 'completed' || now >= sessionStart) {
          return {
            success: false,
            error: 'Chỉ được phép đổi giáo viên trước thời gian buổi học bắt đầu.'
          }
        }

        // Find new teacher
        const newTeacher = db
          .select({ id: profiles.id, fullName: profiles.fullName })
          .from(profiles)
          .where(eq(profiles.id, newTeacherProfileId))
          .get()

        if (!newTeacher) {
          return { success: false, error: 'Không tìm thấy hồ sơ giáo viên được chọn.' }
        }

        db.update(sessionSchedules)
          .set({
            teacherId: newTeacher.id,
            teacherName: newTeacher.fullName,
            updatedAt: new Date().toISOString()
          })
          .where(eq(sessionSchedules.id, scheduleId))
          .run()

        return {
          success: true,
          teacherName: newTeacher.fullName,
          message: `Đã đổi giáo viên phụ trách sang "${newTeacher.fullName}".`
        }
      } catch (error) {
        console.error('Error changing teacher:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // 4. List all teachers / instructors
  ipcMain.handle('teachers:list', async () => {
    try {
      const actor = getCurrentActor()
      if (!actor) return { success: false, teachers: [], error: 'Chưa đăng nhập.' }

      const allProfiles = db
        .select({
          id: profiles.id,
          accountId: profiles.accountId,
          fullName: profiles.fullName,
          phone: profiles.phone,
          email: profiles.email,
          notes: profiles.notes,
          role: accounts.role,
          createdAt: profiles.createdAt
        })
        .from(profiles)
        .innerJoin(accounts, eq(profiles.accountId, accounts.id))
        .orderBy(profiles.fullName)
        .all()

      const assignmentRows = db
        .select({
          teacherId: teacherClassAssignments.teacherId,
          classId: teacherClassAssignments.classId
        })
        .from(teacherClassAssignments)
        .all()

      const countByTeacher = new Map<string, number>()
      for (const r of assignmentRows) {
        countByTeacher.set(r.teacherId, (countByTeacher.get(r.teacherId) || 0) + 1)
      }

      const teachers = allProfiles.map((p) => ({
        ...p,
        assignedClassCount: countByTeacher.get(p.id) || 0
      }))

      return { success: true, teachers }
    } catch (error) {
      console.error('Error fetching teachers:', error)
      return { success: false, teachers: [], error: (error as Error).message }
    }
  })

  // 4b. Create a new teacher account (Admin-only) with generated password
  ipcMain.handle(
    'teachers:create',
    async (
      _event,
      payload: {
        fullName: string
        phone: string
        email?: string
        notes?: string
      }
    ) => {
      try {
        const auth = authorizeAcademicMutation(getCurrentActor(), 'teacher')
        if (!auth.allowed) return { success: false, error: auth.reason }

        const fullName = payload.fullName?.trim()
        const phone = payload.phone?.trim()
        if (!fullName) return { success: false, error: 'Họ và tên giáo viên không được để trống.' }
        if (!phone) return { success: false, error: 'Số điện thoại (tên đăng nhập) không được để trống.' }

        const existingAccount = db
          .select()
          .from(accounts)
          .where(eq(accounts.username, phone))
          .get()
        if (existingAccount) {
          return { success: false, error: `Số điện thoại "${phone}" đã được đăng ký tài khoản.` }
        }

        const generatedPassword = generateReadablePassword(10)
        const recoveryCode = generateRecoveryCode()
        const passwordHash = await hashSecret(generatedPassword)
        const recoveryCodeHash = await hashSecret(recoveryCode)

        const accountId = crypto.randomUUID()
        const profileId = crypto.randomUUID()
        const now = new Date().toISOString()

        db.transaction((tx) => {
          tx.insert(accounts)
            .values({
              id: accountId,
              username: phone,
              passwordHash,
              recoveryCodeHash,
              role: 'teacher',
              isRoot: false,
              createdAt: now,
              updatedAt: now
            })
            .run()

          tx.insert(profiles)
            .values({
              id: profileId,
              accountId,
              fullName,
              phone,
              email: payload.email?.trim() || null,
              notes: payload.notes?.trim() || null,
              createdAt: now,
              updatedAt: now
            })
            .run()
        })

        return {
          success: true,
          teacher: {
            id: profileId,
            accountId,
            fullName,
            phone,
            email: payload.email?.trim() || null,
            notes: payload.notes?.trim() || null,
            role: 'teacher' as const,
            assignedClassCount: 0,
            createdAt: now
          },
          generatedPassword,
          recoveryCode
        }
      } catch (error) {
        console.error('Error creating teacher:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // 5. List scheduled sessions for a class
  ipcMain.handle(
    'attendance:list-class-sessions',
    async (_event, payload: { classId?: string; semesterId?: string }) => {
      try {
        // Tự động hoàn thành các ca học đã qua trước khi thống kê buổi học
        try {
          const now = new Date()
          const currentDate = now.toISOString().slice(0, 10)
          const currentHours = String(now.getHours()).padStart(2, '0')
          const currentMinutes = String(now.getMinutes()).padStart(2, '0')
          const currentTime = `${currentHours}:${currentMinutes}`
          const nowIso = now.toISOString()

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
        } catch (e) {
          console.error('Lỗi tự động hoàn thành ca học trong attendance:', e)
        }

        let query = db
          .select({
            id: sessionSchedules.id,
            classId: sessionSchedules.classId,
            lessonId: sessionSchedules.lessonId,
            sessionIndex: sessionSchedules.sessionIndex,
            date: sessionSchedules.date,
            startTime: sessionSchedules.startTime,
            endTime: sessionSchedules.endTime,
            room: sessionSchedules.room,
            status: sessionSchedules.status,
            evaluation: sessionSchedules.evaluation,
            notes: sessionSchedules.notes,
            teacherId: sessionSchedules.teacherId,
            teacherName: sessionSchedules.teacherName,
            className: classes.name,
            classCode: classes.code,
            lessonTitle: lessons.title,
            lessonType: lessons.type,
            lessonSessionCount: lessons.sessionCount,
            subjectName: subjects.name,
            subjectCode: subjects.code,
            semesterId: sessionSchedules.semesterId,
            semesterName: semesters.name
          })
          .from(sessionSchedules)
          .innerJoin(classes, eq(sessionSchedules.classId, classes.id))
          .innerJoin(lessons, eq(sessionSchedules.lessonId, lessons.id))
          .innerJoin(subjects, eq(sessionSchedules.subjectId, subjects.id))
          .innerJoin(semesters, eq(sessionSchedules.semesterId, semesters.id))

        const actor = getCurrentActor()
        const conditions: any[] = []

        if (actor?.kind === 'teacher') {
          const assignments = getTeacherAssignments(db, actor.profileId)
          const footprint = getTeacherAssignedFootprint(actor.profileId, assignments)
          const classIds = [...footprint.classIds]
          if (classIds.length === 0) {
            return { success: true, sessions: [] }
          }
          conditions.push(inArray(sessionSchedules.classId, classIds))
        }

        if (payload.classId) {
          conditions.push(eq(sessionSchedules.classId, payload.classId))
        } else if (payload.semesterId && payload.semesterId !== 'all') {
          conditions.push(eq(sessionSchedules.semesterId, payload.semesterId))
        }

        if (conditions.length > 0) {
          query = query.where(and(...conditions)) as any
        }

        const sessionList = query
          .orderBy(sql`${sessionSchedules.date} DESC`, sql`${sessionSchedules.startTime} DESC`)
          .all()

        const results = sessionList.map((s) => {
          const countRow = db
            .select({
              total: sql<number>`count(*)`,
              present: sql<number>`sum(case when status = 'present' then 1 else 0 end)`,
              absent: sql<number>`sum(case when status = 'absent' then 1 else 0 end)`
            })
            .from(attendances)
            .where(eq(attendances.scheduleId, s.id))
            .get()

          const totalRecorded = countRow?.total || 0
          return {
            ...s,
            recordedCount: totalRecorded,
            presentCount: countRow?.present || 0,
            absentCount: countRow?.absent || 0,
            isAttended: totalRecorded > 0
          }
        })

        return { success: true, sessions: results }
      } catch (error) {
        console.error('Error in attendance:list-class-sessions:', error)
        return { success: false, sessions: [], error: (error as Error).message }
      }
    }
  )
}
