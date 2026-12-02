import { and, desc, eq, inArray, like, or } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import * as schema from '../db/schema'
import {
  classes,
  curricula,
  profiles,
  semesterEnrollments,
  semesters,
  sessionSchedules,
  students,
  subjects,
  teacherClassAssignments
} from '../db/schema'
import type {
  Actor,
  CustomActivitySchedule,
  Schedule,
  TeacherClassAssignment,
  TeachingSchedule
} from '../domain/types'
import { filterTeacherScopedEnrollments } from '../domain/visibility'

type AppDb = BetterSQLite3Database<typeof schema>

export function getTeacherAssignments(
  db: AppDb,
  teacherId: string,
  semesterId?: string
): TeacherClassAssignment[] {
  const conditions = [eq(teacherClassAssignments.teacherId, teacherId)]
  if (semesterId && semesterId !== 'all') {
    conditions.push(eq(teacherClassAssignments.semesterId, semesterId))
  }

  return db
    .select({
      id: teacherClassAssignments.id,
      teacherId: teacherClassAssignments.teacherId,
      classId: teacherClassAssignments.classId,
      semesterId: teacherClassAssignments.semesterId,
      subjectId: classes.subjectId
    })
    .from(teacherClassAssignments)
    .innerJoin(classes, eq(teacherClassAssignments.classId, classes.id))
    .where(and(...conditions))
    .all()
}

export function listScopedSemesters(db: AppDb, actor: Actor | null) {
  if (!actor) return []
  if (actor.kind === 'admin') {
    return db.select().from(semesters).orderBy(desc(semesters.createdAt)).all()
  }

  const assignedRows = db
    .selectDistinct({ semesterId: teacherClassAssignments.semesterId })
    .from(teacherClassAssignments)
    .where(eq(teacherClassAssignments.teacherId, actor.profileId))
    .all()

  const semesterIds = assignedRows.map((r) => r.semesterId)
  if (semesterIds.length === 0) return []

  return db
    .select()
    .from(semesters)
    .where(inArray(semesters.id, semesterIds))
    .orderBy(desc(semesters.createdAt))
    .all()
}

export function listScopedClasses(db: AppDb, actor: Actor | null, semesterId?: string) {
  if (!actor) return []

  const baseSelect = {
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
    curriculumCode: curricula.code,
    teacherId: teacherClassAssignments.teacherId,
    teacherName: profiles.fullName
  }

  if (actor.kind === 'admin') {
    const query = db
      .select(baseSelect)
      .from(classes)
      .leftJoin(subjects, eq(classes.subjectId, subjects.id))
      .leftJoin(semesters, eq(classes.semesterId, semesters.id))
      .leftJoin(curricula, eq(classes.curriculumId, curricula.id))
      .leftJoin(teacherClassAssignments, eq(classes.id, teacherClassAssignments.classId))
      .leftJoin(profiles, eq(teacherClassAssignments.teacherId, profiles.id))
      .orderBy(desc(classes.createdAt))

    if (semesterId && semesterId !== 'all') {
      return query.where(eq(classes.semesterId, semesterId)).all()
    }
    return query.all()
  }

  const conditions = [eq(teacherClassAssignments.teacherId, actor.profileId)]
  if (semesterId && semesterId !== 'all') {
    conditions.push(eq(classes.semesterId, semesterId))
  }

  return db
    .select(baseSelect)
    .from(classes)
    .innerJoin(
      teacherClassAssignments,
      and(
        eq(classes.id, teacherClassAssignments.classId),
        eq(classes.semesterId, teacherClassAssignments.semesterId)
      )
    )
    .leftJoin(subjects, eq(classes.subjectId, subjects.id))
    .leftJoin(semesters, eq(classes.semesterId, semesters.id))
    .leftJoin(curricula, eq(classes.curriculumId, curricula.id))
    .leftJoin(profiles, eq(teacherClassAssignments.teacherId, profiles.id))
    .where(and(...conditions))
    .orderBy(desc(classes.createdAt))
    .all()
}

export function listScopedSubjects(db: AppDb, actor: Actor | null, semesterId?: string) {
  if (!actor) return []
  if (actor.kind === 'admin') {
    return db.select().from(subjects).orderBy(desc(subjects.createdAt)).all()
  }

  const conditions = [eq(teacherClassAssignments.teacherId, actor.profileId)]
  if (semesterId && semesterId !== 'all') {
    conditions.push(eq(teacherClassAssignments.semesterId, semesterId))
  }

  const assignedSubjectRows = db
    .selectDistinct({ subjectId: classes.subjectId })
    .from(teacherClassAssignments)
    .innerJoin(classes, eq(teacherClassAssignments.classId, classes.id))
    .where(and(...conditions))
    .all()

  const subjectIds = assignedSubjectRows.map((r) => r.subjectId)
  if (subjectIds.length === 0) return []

  return db
    .select()
    .from(subjects)
    .where(inArray(subjects.id, subjectIds))
    .orderBy(desc(subjects.createdAt))
    .all()
}

export function rowToDomainSchedule(row: typeof sessionSchedules.$inferSelect): Schedule {
  if (row.type === 'teaching') {
    const teaching: TeachingSchedule = {
      kind: 'teaching',
      id: row.id,
      classId: row.classId || '',
      lessonId: row.lessonId || '',
      sessionIndex: row.sessionIndex ?? 1,
      semesterId: row.semesterId || '',
      subjectId: row.subjectId || '',
      curriculumId: row.curriculumId || null,
      teacherId: row.teacherId || '',
      date: row.date,
      startTime: row.startTime,
      endTime: row.endTime,
      room: row.room || null,
      status: row.status,
      notes: row.notes || null
    }
    return teaching
  }

  const custom: CustomActivitySchedule = {
    kind: 'custom_activity',
    id: row.id,
    teacherId: row.teacherId || '',
    semesterId: row.semesterId || '',
    activityType: row.activityType || row.type || 'preparing_test',
    title: row.title || 'Hoạt động chuyên môn',
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    room: row.room || null,
    classId: row.classId || null,
    subjectId: row.subjectId || null,
    status: row.status,
    notes: row.notes || null
  }
  return custom
}

export function getTeacherSemesterSchedulesForConflict(
  db: AppDb,
  teacherId: string,
  semesterId: string,
  date: string
): Schedule[] {
  const assignments = getTeacherAssignments(db, teacherId, semesterId)
  const assignedClassIds = assignments.map((a) => a.classId)

  const ownerCondition =
    assignedClassIds.length > 0
      ? or(eq(sessionSchedules.teacherId, teacherId), inArray(sessionSchedules.classId, assignedClassIds))
      : eq(sessionSchedules.teacherId, teacherId)

  const rows = db
    .select()
    .from(sessionSchedules)
    .where(
      and(
        eq(sessionSchedules.semesterId, semesterId),
        eq(sessionSchedules.date, date),
        ownerCondition
      )
    )
    .all()

  return rows.map(rowToDomainSchedule)
}

export function listScopedEnrollments(
  db: AppDb,
  actor: Actor | null,
  filters?: { semesterId?: string; classId?: string; search?: string }
) {
  if (!actor) return []

  const searchPattern = filters?.search?.trim() ? `%${filters.search.trim()}%` : null

  const baseSelect = {
    id: semesterEnrollments.id,
    studentId: students.id,
    studentName: students.name,
    semesterId: semesters.id,
    semesterName: semesters.name,
    curriculumId: curricula.id,
    curriculumName: curricula.name,
    status: semesterEnrollments.status,
    enrolledAt: semesterEnrollments.enrolledAt
  }

  if (actor.kind === 'admin') {
    const conditions: any[] = []
    if (filters?.semesterId && filters.semesterId !== 'all') {
      conditions.push(eq(semesterEnrollments.semesterId, filters.semesterId))
    }
    if (searchPattern) {
      conditions.push(like(students.name, searchPattern))
    }

    const q = db
      .select(baseSelect)
      .from(semesterEnrollments)
      .innerJoin(students, eq(semesterEnrollments.studentId, students.id))
      .innerJoin(semesters, eq(semesterEnrollments.semesterId, semesters.id))
      .leftJoin(curricula, eq(semesterEnrollments.curriculumId, curricula.id))
      .orderBy(desc(semesterEnrollments.enrolledAt))

    return conditions.length > 0 ? q.where(and(...conditions)).all() : q.all()
  }

  // Teacher: strictly scoped to students enrolled in classes assigned to this teacher
  const assignedClassRows = db
    .select({
      assignmentId: teacherClassAssignments.id,
      teacherId: teacherClassAssignments.teacherId,
      classId: classes.id,
      className: classes.name,
      classCode: classes.code,
      semesterId: classes.semesterId,
      subjectId: classes.subjectId,
      curriculumId: classes.curriculumId
    })
    .from(teacherClassAssignments)
    .innerJoin(classes, eq(teacherClassAssignments.classId, classes.id))
    .where(eq(teacherClassAssignments.teacherId, actor.profileId))
    .all()

  if (assignedClassRows.length === 0) return []

  const assignments: TeacherClassAssignment[] = assignedClassRows.map((r) => ({
    id: r.assignmentId,
    teacherId: r.teacherId,
    classId: r.classId,
    semesterId: r.semesterId,
    subjectId: r.subjectId
  }))

  const scopedSemesterIds = [...new Set(assignedClassRows.map((r) => r.semesterId))]
  const conditions: any[] = [inArray(semesterEnrollments.semesterId, scopedSemesterIds)]
  if (filters?.semesterId && filters.semesterId !== 'all') {
    conditions.push(eq(semesterEnrollments.semesterId, filters.semesterId))
  }
  if (searchPattern) {
    conditions.push(like(students.name, searchPattern))
  }

  const candidateEnrollments = db
    .select(baseSelect)
    .from(semesterEnrollments)
    .innerJoin(students, eq(semesterEnrollments.studentId, students.id))
    .innerJoin(semesters, eq(semesterEnrollments.semesterId, semesters.id))
    .leftJoin(curricula, eq(semesterEnrollments.curriculumId, curricula.id))
    .where(and(...conditions))
    .orderBy(desc(semesterEnrollments.enrolledAt))
    .all()

  const filtered = filterTeacherScopedEnrollments(
    actor,
    assignments,
    assignedClassRows.map((c) => ({
      id: c.classId,
      semesterId: c.semesterId,
      curriculumId: c.curriculumId
    })),
    candidateEnrollments,
    filters?.semesterId,
    filters?.classId
  )

  return filtered.map((enr) => {
    const matchingClasses = assignedClassRows.filter(
      (c) =>
        (!filters?.classId || filters.classId === 'all' || c.classId === filters.classId) &&
        c.semesterId === enr.semesterId &&
        (!c.curriculumId || enr.curriculumId === c.curriculumId)
    )
    return {
      ...enr,
      classNames: matchingClasses.map((c) => `[${c.classCode}] ${c.className}`).join(', ')
    }
  })
}
