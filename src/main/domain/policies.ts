import type {
  AcademicEntity,
  Actor,
  AuthDecision,
  CustomActivitySchedule,
  Schedule,
  TeacherClassAssignment
} from './types'
import { getTeacherAssignedFootprint } from './visibility'

export function authorizeAcademicMutation(
  actor: Actor | null,
  _entity: AcademicEntity
): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }
  if (actor.kind === 'admin') {
    return { allowed: true }
  }
  return {
    allowed: false,
    reason: 'Giảng viên không có quyền thêm, sửa hoặc xóa dữ liệu học vụ.'
  }
}

export function authorizeStudentRosterRead(actor: Actor | null): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }
  if (actor.kind === 'admin') {
    return { allowed: true }
  }
  return {
    allowed: false,
    reason: 'Giảng viên không có quyền truy cập danh sách học viên toàn cục.'
  }
}

export function authorizeScopedStudentRead(actor: Actor | null): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }
  return { allowed: true }
}

export function authorizeCurriculumRead(actor: Actor | null): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }
  if (actor.kind === 'admin') {
    return { allowed: true }
  }
  return {
    allowed: false,
    reason: 'Giảng viên không có quyền truy cập khung chương trình đào tạo.'
  }
}

function validateCustomActivityLinks(
  teacherId: string,
  semesterId: string,
  classId: string | null | undefined,
  subjectId: string | null | undefined,
  assignments: readonly TeacherClassAssignment[]
): AuthDecision {
  if (!semesterId) {
    return { allowed: false, reason: 'Hoạt động chuyên môn phải gắn với một khóa học (học kỳ).' }
  }

  const footprintAll = getTeacherAssignedFootprint(teacherId, assignments)
  if (!footprintAll.semesterIds.has(semesterId)) {
    return {
      allowed: false,
      reason: 'Bạn không được phân công giảng dạy trong khóa học (học kỳ) này.'
    }
  }

  const footprintInSemester = getTeacherAssignedFootprint(teacherId, assignments, semesterId)

  if (classId) {
    if (!footprintInSemester.assignmentKeys.has(`${classId}::${semesterId}`)) {
      return {
        allowed: false,
        reason: 'Lớp học liên kết không thuộc phân công giảng dạy của bạn trong khóa học này.'
      }
    }
    if (subjectId) {
      const assignedClass = assignments.find(
        (a) => a.teacherId === teacherId && a.classId === classId && a.semesterId === semesterId
      )
      if (assignedClass && assignedClass.subjectId !== subjectId) {
        return {
          allowed: false,
          reason: 'Học phần liên kết không khớp với lớp học đã chọn.'
        }
      }
    }
  } else if (subjectId) {
    if (!footprintInSemester.subjectIds.has(subjectId)) {
      return {
        allowed: false,
        reason: 'Học phần liên kết không thuộc phân công giảng dạy của bạn trong khóa học này.'
      }
    }
  }

  return { allowed: true }
}

export function authorizeCreateSchedule(
  actor: Actor | null,
  input: Schedule,
  assignments: readonly TeacherClassAssignment[]
): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }

  if (actor.kind === 'admin') {
    return { allowed: true }
  }

  if (input.kind === 'teaching') {
    return {
      allowed: false,
      reason: 'Giảng viên không có quyền tạo hoặc chỉnh sửa lịch giảng dạy theo lớp.'
    }
  }

  if (input.teacherId !== actor.profileId) {
    return {
      allowed: false,
      reason: 'Giảng viên chỉ được phép tạo hoạt động chuyên môn cho chính mình.'
    }
  }

  return validateCustomActivityLinks(
    actor.profileId,
    input.semesterId,
    input.classId,
    input.subjectId,
    assignments
  )
}

export type ScheduleUpdatePatch = Partial<
  Pick<
    CustomActivitySchedule,
    | 'semesterId'
    | 'classId'
    | 'subjectId'
    | 'title'
    | 'activityType'
    | 'date'
    | 'startTime'
    | 'endTime'
    | 'room'
    | 'notes'
    | 'status'
  >
>

export function authorizeUpdateSchedule(
  actor: Actor | null,
  existing: Schedule,
  patch: ScheduleUpdatePatch,
  assignments: readonly TeacherClassAssignment[]
): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }

  if (actor.kind === 'admin') {
    return { allowed: true }
  }

  if (existing.kind === 'teaching') {
    const footprint = getTeacherAssignedFootprint(actor.profileId, assignments, existing.semesterId)
    if (!footprint.assignmentKeys.has(`${existing.classId}::${existing.semesterId}`)) {
      return {
        allowed: false,
        reason: 'Bạn không được phân công giảng dạy lớp học này.'
      }
    }

    const definedKeys = (Object.keys(patch) as (keyof ScheduleUpdatePatch)[]).filter(
      (k) => patch[k] !== undefined
    )
    const isMarkCompletedOnly =
      definedKeys.length === 1 && definedKeys[0] === 'status' && patch.status === 'completed'

    if (!isMarkCompletedOnly) {
      return {
        allowed: false,
        reason: 'Giảng viên chỉ có quyền đánh dấu hoàn thành đối với lịch giảng dạy theo lớp.'
      }
    }
    return { allowed: true }
  }

  if (existing.teacherId !== actor.profileId) {
    return {
      allowed: false,
      reason: 'Bạn chỉ có quyền chỉnh sửa hoạt động chuyên môn của chính mình.'
    }
  }

  const nextSemesterId = patch.semesterId ?? existing.semesterId
  const nextClassId = patch.classId !== undefined ? patch.classId : existing.classId
  const nextSubjectId = patch.subjectId !== undefined ? patch.subjectId : existing.subjectId

  return validateCustomActivityLinks(
    actor.profileId,
    nextSemesterId,
    nextClassId,
    nextSubjectId,
    assignments
  )
}

export function authorizeDeleteSchedule(
  actor: Actor | null,
  existing: Schedule
): AuthDecision {
  if (!actor) {
    return { allowed: false, reason: 'Chưa đăng nhập.' }
  }

  if (actor.kind === 'admin') {
    return { allowed: true }
  }

  if (existing.kind === 'teaching') {
    return {
      allowed: false,
      reason: 'Giảng viên không có quyền xóa lịch giảng dạy theo lớp.'
    }
  }

  if (existing.teacherId !== actor.profileId) {
    return {
      allowed: false,
      reason: 'Bạn chỉ có quyền xóa hoạt động chuyên môn của chính mình.'
    }
  }

  return { allowed: true }
}
