import type { Actor, Schedule, TeacherClassAssignment } from './types'

export interface TeacherFootprint {
  semesterIds: Set<string>
  classIds: Set<string>
  subjectIds: Set<string>
  assignmentKeys: Set<string> // `${classId}::${semesterId}`
}

export function getTeacherAssignedFootprint(
  teacherId: string,
  assignments: readonly TeacherClassAssignment[],
  targetSemesterId?: string
): TeacherFootprint {
  const semesterIds = new Set<string>()
  const classIds = new Set<string>()
  const subjectIds = new Set<string>()
  const assignmentKeys = new Set<string>()

  for (const a of assignments) {
    if (a.teacherId !== teacherId) continue
    semesterIds.add(a.semesterId)
    if (targetSemesterId && a.semesterId !== targetSemesterId) continue
    classIds.add(a.classId)
    subjectIds.add(a.subjectId)
    assignmentKeys.add(`${a.classId}::${a.semesterId}`)
  }

  return { semesterIds, classIds, subjectIds, assignmentKeys }
}

export function canActorViewSemester(
  actor: Actor | null,
  semesterId: string,
  assignments: readonly TeacherClassAssignment[]
): boolean {
  if (!actor) return false
  if (actor.kind === 'admin') return true
  const footprint = getTeacherAssignedFootprint(actor.profileId, assignments)
  return footprint.semesterIds.has(semesterId)
}

export function canActorViewClass(
  actor: Actor | null,
  classId: string,
  semesterId: string,
  assignments: readonly TeacherClassAssignment[]
): boolean {
  if (!actor) return false
  if (actor.kind === 'admin') return true
  const footprint = getTeacherAssignedFootprint(actor.profileId, assignments, semesterId)
  return footprint.assignmentKeys.has(`${classId}::${semesterId}`)
}

export function canActorViewSubject(
  actor: Actor | null,
  subjectId: string,
  assignments: readonly TeacherClassAssignment[],
  targetSemesterId?: string
): boolean {
  if (!actor) return false
  if (actor.kind === 'admin') return true
  const footprint = getTeacherAssignedFootprint(actor.profileId, assignments, targetSemesterId)
  return footprint.subjectIds.has(subjectId)
}

export function filterVisibleSchedules<T extends Schedule>(
  actor: Actor | null,
  schedules: readonly T[],
  assignments: readonly TeacherClassAssignment[]
): T[] {
  if (!actor) return []
  if (actor.kind === 'admin') {
    // Admin views teaching schedules; inspecting teachers' custom activities is out of scope
    return schedules.filter((s) => s.kind === 'teaching')
  }

  const footprint = getTeacherAssignedFootprint(actor.profileId, assignments)
  return schedules.filter((s) => {
    if (s.kind === 'teaching') {
      return footprint.assignmentKeys.has(`${s.classId}::${s.semesterId}`)
    }
    return s.teacherId === actor.profileId && footprint.semesterIds.has(s.semesterId)
  })
}

export interface ScopedClassInfo {
  id: string
  semesterId: string
  curriculumId?: string | null
}

export interface ScopedEnrollmentInfo {
  id: string
  studentId: string
  semesterId: string
  curriculumId?: string | null
  status: 'active' | 'paused' | 'completed'
}

export function filterTeacherScopedEnrollments<E extends ScopedEnrollmentInfo>(
  actor: Actor | null,
  assignments: readonly TeacherClassAssignment[],
  classes: readonly ScopedClassInfo[],
  enrollments: readonly E[],
  targetSemesterId?: string,
  targetClassId?: string
): E[] {
  if (!actor) return []
  if (actor.kind === 'admin') {
    return targetSemesterId && targetSemesterId !== 'all'
      ? enrollments.filter((e) => e.semesterId === targetSemesterId)
      : [...enrollments]
  }

  const footprint = getTeacherAssignedFootprint(actor.profileId, assignments, targetSemesterId)
  const assignedClasses = classes.filter((c) => {
    if (!footprint.assignmentKeys.has(`${c.id}::${c.semesterId}`)) return false
    if (targetClassId && targetClassId !== 'all' && c.id !== targetClassId) return false
    return true
  })

  if (assignedClasses.length === 0) return []

  return enrollments.filter((e) =>
    assignedClasses.some(
      (c) =>
        e.semesterId === c.semesterId &&
        (!c.curriculumId || e.curriculumId === c.curriculumId)
    )
  )
}
