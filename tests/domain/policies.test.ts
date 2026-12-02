import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  authorizeAcademicMutation,
  authorizeCreateSchedule,
  authorizeCurriculumRead,
  authorizeDeleteSchedule,
  authorizeScopedStudentRead,
  authorizeStudentRosterRead,
  authorizeUpdateSchedule
} from '../../src/main/domain/policies'
import type {
  Actor,
  CustomActivitySchedule,
  TeacherClassAssignment,
  TeachingSchedule
} from '../../src/main/domain/types'

const adminActor: Actor = {
  kind: 'admin',
  accountId: 'acc-admin',
  profileId: 'prof-admin',
  fullName: 'Admin'
}

const teacherA: Actor = {
  kind: 'teacher',
  accountId: 'acc-t1',
  profileId: 'prof-t1',
  fullName: 'Teacher A'
}

const assignments: TeacherClassAssignment[] = [
  {
    id: 'asg-1',
    teacherId: 'prof-t1',
    classId: 'cls-1',
    semesterId: 'sem-1',
    subjectId: 'sub-1'
  }
]

const teachingSlot: TeachingSchedule = {
  kind: 'teaching',
  id: 'sch-1',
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
}

const ownCustomSlot: CustomActivitySchedule = {
  kind: 'custom_activity',
  id: 'custom-1',
  teacherId: 'prof-t1',
  semesterId: 'sem-1',
  activityType: 'preparing_test',
  title: 'Biên soạn đề thi',
  date: '2026-12-10',
  startTime: '13:30',
  endTime: '15:05',
  room: 'VP',
  classId: 'cls-1',
  subjectId: 'sub-1',
  status: 'scheduled',
  notes: null
}

describe('Domain Authorization Policies', () => {
  it('denies teacher mutations on academic entities and global reads', () => {
    for (const entity of ['curriculum', 'class', 'subject', 'student', 'semester', 'teacher'] as const) {
      assert.equal(authorizeAcademicMutation(teacherA, entity).allowed, false)
    }
    assert.equal(authorizeStudentRosterRead(teacherA).allowed, false)
    assert.equal(authorizeScopedStudentRead(teacherA).allowed, true)
    assert.equal(authorizeCurriculumRead(teacherA).allowed, false)
  })

  it('allows admin full CRUD on academic entities and teaching schedules', () => {
    for (const entity of ['curriculum', 'class', 'subject', 'student', 'semester', 'teacher'] as const) {
      assert.equal(authorizeAcademicMutation(adminActor, entity).allowed, true)
    }
    assert.equal(authorizeStudentRosterRead(adminActor).allowed, true)
    assert.equal(authorizeCurriculumRead(adminActor).allowed, true)
    assert.equal(authorizeCreateSchedule(adminActor, teachingSlot, assignments).allowed, true)
    assert.equal(authorizeUpdateSchedule(adminActor, teachingSlot, {}, assignments).allowed, true)
    assert.equal(authorizeDeleteSchedule(adminActor, teachingSlot).allowed, true)
  })

  it('denies teacher creating, deleting, or editing time of TeachingSchedule, but allows marking assigned TeachingSchedule completed', () => {
    assert.equal(authorizeCreateSchedule(teacherA, teachingSlot, assignments).allowed, false)
    assert.equal(authorizeUpdateSchedule(teacherA, teachingSlot, { startTime: '08:00' }, assignments).allowed, false)
    assert.equal(authorizeUpdateSchedule(teacherA, teachingSlot, { status: 'completed' }, assignments).allowed, true)
    const unassignedTeaching: TeachingSchedule = { ...teachingSlot, classId: 'cls-other' }
    assert.equal(authorizeUpdateSchedule(teacherA, unassignedTeaching, { status: 'completed' }, assignments).allowed, false)
    assert.equal(authorizeDeleteSchedule(teacherA, teachingSlot).allowed, false)
  })

  it('allows teacher to manage own CustomActivitySchedule within assigned footprint', () => {
    assert.equal(authorizeCreateSchedule(teacherA, ownCustomSlot, assignments).allowed, true)
    assert.equal(
      authorizeUpdateSchedule(teacherA, ownCustomSlot, { classId: 'cls-1' }, assignments).allowed,
      true
    )
    assert.equal(authorizeDeleteSchedule(teacherA, ownCustomSlot).allowed, true)
  })

  it('denies teacher linking CustomActivitySchedule to unassigned semester, class, or subject', () => {
    const wrongSemester: CustomActivitySchedule = { ...ownCustomSlot, semesterId: 'sem-unassigned' }
    assert.equal(authorizeCreateSchedule(teacherA, wrongSemester, assignments).allowed, false)

    const wrongClass: CustomActivitySchedule = { ...ownCustomSlot, classId: 'cls-unassigned' }
    assert.equal(authorizeCreateSchedule(teacherA, wrongClass, assignments).allowed, false)

    const wrongSubject: CustomActivitySchedule = {
      ...ownCustomSlot,
      classId: null,
      subjectId: 'sub-unassigned'
    }
    assert.equal(authorizeCreateSchedule(teacherA, wrongSubject, assignments).allowed, false)
  })

  it('denies teacher mutating another teacher custom activity', () => {
    const otherCustom: CustomActivitySchedule = { ...ownCustomSlot, teacherId: 'prof-t2' }
    assert.equal(authorizeCreateSchedule(teacherA, otherCustom, assignments).allowed, false)
    assert.equal(authorizeUpdateSchedule(teacherA, otherCustom, {}, assignments).allowed, false)
    assert.equal(authorizeDeleteSchedule(teacherA, otherCustom).allowed, false)
  })
})
