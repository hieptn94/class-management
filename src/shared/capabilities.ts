import type { Actor } from '../main/domain/types'

export interface ActorCapabilities {
  canManageAcademicEntities: boolean
  canViewGlobalStudents: boolean
  canViewScopedStudents: boolean
  canViewCurricula: boolean
  canViewGradesAndAttendanceNav: boolean
  canMutateTeachingSchedule: boolean
  canUpdateAssignedAttendanceAndComplete: boolean
  canManageCustomActivities: boolean
  isAssignmentScoped: boolean
}

export function getActorCapabilities(actor: Actor | null): ActorCapabilities {
  if (!actor) {
    return {
      canManageAcademicEntities: false,
      canViewGlobalStudents: false,
      canViewScopedStudents: false,
      canViewCurricula: false,
      canViewGradesAndAttendanceNav: false,
      canMutateTeachingSchedule: false,
      canUpdateAssignedAttendanceAndComplete: false,
      canManageCustomActivities: false,
      isAssignmentScoped: true
    }
  }

  if (actor.kind === 'admin') {
    return {
      canManageAcademicEntities: true,
      canViewGlobalStudents: true,
      canViewScopedStudents: true,
      canViewCurricula: true,
      canViewGradesAndAttendanceNav: true,
      canMutateTeachingSchedule: true,
      canUpdateAssignedAttendanceAndComplete: true,
      canManageCustomActivities: true,
      isAssignmentScoped: false
    }
  }

  return {
    canManageAcademicEntities: false,
    canViewGlobalStudents: false,
    canViewScopedStudents: true,
    canViewCurricula: false,
    canViewGradesAndAttendanceNav: false,
    canMutateTeachingSchedule: false,
    canUpdateAssignedAttendanceAndComplete: true,
    canManageCustomActivities: true,
    isAssignmentScoped: true
  }
}
