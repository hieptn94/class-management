import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findTeacherScheduleConflicts, hasTimeOverlap } from '../../src/main/domain/conflicts'
import type {
  CustomActivitySchedule,
  TeacherClassAssignment,
  TeachingSchedule
} from '../../src/main/domain/types'

const assignments: TeacherClassAssignment[] = [
  {
    id: 'asg-1',
    teacherId: 'prof-t1',
    classId: 'cls-1',
    semesterId: 'sem-1',
    subjectId: 'sub-1'
  }
]

const existingSchedules: (TeachingSchedule | CustomActivitySchedule)[] = [
  {
    kind: 'teaching',
    id: 'teach-1',
    classId: 'cls-1',
    lessonId: 'les-1',
    sessionIndex: 1,
    semesterId: 'sem-1',
    subjectId: 'sub-1',
    curriculumId: null,
    teacherId: 'prof-t1',
    date: '2026-12-10',
    startTime: '07:00',
    endTime: '08:35',
    room: 'P101',
    status: 'scheduled',
    notes: null
  },
  {
    kind: 'custom_activity',
    id: 'custom-1',
    teacherId: 'prof-t1',
    semesterId: 'sem-1',
    activityType: 'preparing_test',
    title: 'Soạn đề kiểm tra',
    date: '2026-12-10',
    startTime: '13:30',
    endTime: '15:05',
    room: 'VP',
    status: 'scheduled',
    notes: null
  },
  {
    kind: 'custom_activity',
    id: 'custom-cancelled',
    teacherId: 'prof-t1',
    semesterId: 'sem-1',
    activityType: 'supervising_exam',
    title: 'Coi thi (đã hủy)',
    date: '2026-12-10',
    startTime: '18:15',
    endTime: '19:50',
    room: 'P103',
    status: 'cancelled',
    notes: null
  }
]

describe('Domain Schedule Conflict Detection', () => {
  it('detects strict interval overlaps and ignores touching boundaries', () => {
    assert.equal(hasTimeOverlap('07:00', '08:35', '08:00', '09:00'), true)
    assert.equal(hasTimeOverlap('07:00', '08:35', '08:35', '09:20'), false)
  })

  it('detects conflict when custom activity collides with assigned TeachingSchedule', () => {
    const candidate: CustomActivitySchedule = {
      kind: 'custom_activity',
      id: 'cand-1',
      teacherId: 'prof-t1',
      semesterId: 'sem-1',
      activityType: 'supervising_exam',
      title: 'Coi thi KTHP',
      date: '2026-12-10',
      startTime: '07:50',
      endTime: '09:25',
      room: 'P202',
      status: 'scheduled',
      notes: null
    }
    const res = findTeacherScheduleConflicts(candidate, existingSchedules, assignments)
    assert.equal(res.hasConflict, true)
    assert.deepEqual(
      res.conflictingSchedules.map((s) => s.id),
      ['teach-1']
    )
  })

  it('detects conflict when custom activity collides with another CustomActivitySchedule', () => {
    const candidate: CustomActivitySchedule = {
      kind: 'custom_activity',
      id: 'cand-2',
      teacherId: 'prof-t1',
      semesterId: 'sem-1',
      activityType: 'supervising_exam',
      title: 'Coi thi',
      date: '2026-12-10',
      startTime: '14:00',
      endTime: '15:55',
      room: 'P203',
      status: 'scheduled',
      notes: null
    }
    const res = findTeacherScheduleConflicts(candidate, existingSchedules, assignments)
    assert.equal(res.hasConflict, true)
    assert.deepEqual(
      res.conflictingSchedules.map((s) => s.id),
      ['custom-1']
    )
  })

  it('ignores cancelled schedules, self when updating, and non-overlapping slots', () => {
    const nonOverlapping: CustomActivitySchedule = {
      kind: 'custom_activity',
      id: 'cand-3',
      teacherId: 'prof-t1',
      semesterId: 'sem-1',
      activityType: 'supervising_exam',
      title: 'Coi thi tối',
      date: '2026-12-10',
      startTime: '18:15',
      endTime: '19:50',
      room: 'P103',
      status: 'scheduled',
      notes: null
    }
    assert.equal(
      findTeacherScheduleConflicts(nonOverlapping, existingSchedules, assignments).hasConflict,
      false
    )
    assert.equal(
      findTeacherScheduleConflicts(existingSchedules[1], existingSchedules, assignments, 'custom-1')
        .hasConflict,
      false
    )
  })
})
