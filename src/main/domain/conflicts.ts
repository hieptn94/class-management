import type { Schedule, TeacherClassAssignment } from './types'
import { getTeacherAssignedFootprint } from './visibility'

function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':')
  const h = parseInt(hStr || '0', 10)
  const m = parseInt(mStr || '0', 10)
  return h * 60 + m
}

export function hasTimeOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const s1 = parseTimeToMinutes(aStart)
  const e1 = parseTimeToMinutes(aEnd)
  const s2 = parseTimeToMinutes(bStart)
  const e2 = parseTimeToMinutes(bEnd)
  return s1 < e2 && s2 < e1
}

export interface ConflictCheckResult {
  hasConflict: boolean
  conflictingSchedules: Schedule[]
}

export function findTeacherScheduleConflicts(
  candidate: Pick<Schedule, 'teacherId' | 'semesterId' | 'date' | 'startTime' | 'endTime'>,
  existingSchedules: readonly Schedule[],
  assignments: readonly TeacherClassAssignment[],
  excludeScheduleId?: string
): ConflictCheckResult {
  const footprint = getTeacherAssignedFootprint(
    candidate.teacherId,
    assignments,
    candidate.semesterId
  )

  const conflictingSchedules = existingSchedules.filter((existing) => {
    if (excludeScheduleId && existing.id === excludeScheduleId) return false
    if (existing.status === 'cancelled') return false
    if (existing.date !== candidate.date) return false
    if (existing.semesterId !== candidate.semesterId) return false

    const belongsToTeacher =
      existing.kind === 'custom_activity'
        ? existing.teacherId === candidate.teacherId
        : existing.teacherId === candidate.teacherId ||
          footprint.assignmentKeys.has(`${existing.classId}::${existing.semesterId}`)

    if (!belongsToTeacher) return false

    return hasTimeOverlap(
      candidate.startTime,
      candidate.endTime,
      existing.startTime,
      existing.endTime
    )
  })

  return {
    hasConflict: conflictingSchedules.length > 0,
    conflictingSchedules
  }
}
