import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  canActorViewClass,
  canActorViewSemester,
  canActorViewSubject,
  filterTeacherScopedEnrollments,
  filterVisibleSchedules,
  getTeacherAssignedFootprint
} from '../../src/main/domain/visibility'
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
  fullName: 'Admin User'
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
  },
  {
    id: 'asg-2',
    teacherId: 'prof-t2',
    classId: 'cls-2',
    semesterId: 'sem-1',
    subjectId: 'sub-2'
  },
  {
    id: 'asg-3',
    teacherId: 'prof-t2',
    classId: 'cls-3',
    semesterId: 'sem-2',
    subjectId: 'sub-1'
  }
]

const schedules: (TeachingSchedule | CustomActivitySchedule)[] = [
  {
    kind: 'teaching',
    id: 'sch-t1-cls1',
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
    kind: 'teaching',
    id: 'sch-t2-cls2',
    classId: 'cls-2',
    lessonId: 'les-2',
    sessionIndex: 1,
    semesterId: 'sem-1',
    subjectId: 'sub-2',
    curriculumId: null,
    teacherId: 'prof-t2',
    date: '2026-12-10',
    startTime: '09:30',
    endTime: '11:05',
    room: 'P102',
    status: 'scheduled',
    notes: null
  },
  {
    kind: 'custom_activity',
    id: 'sch-custom-t1',
    teacherId: 'prof-t1',
    semesterId: 'sem-1',
    activityType: 'preparing_test',
    title: 'Soạn đề giữa kỳ',
    date: '2026-12-10',
    startTime: '13:30',
    endTime: '15:05',
    room: 'P201',
    classId: 'cls-1',
    subjectId: 'sub-1',
    status: 'scheduled',
    notes: null
  },
  {
    kind: 'custom_activity',
    id: 'sch-custom-t2',
    teacherId: 'prof-t2',
    semesterId: 'sem-1',
    activityType: 'supervising_exam',
    title: 'Coi thi',
    date: '2026-12-10',
    startTime: '13:30',
    endTime: '15:05',
    room: 'P202',
    status: 'scheduled',
    notes: null
  }
]

describe('Domain Visibility (Assignment-Scoped)', () => {
  it('computes teacher footprint strictly from (teacher, class, semester) assignments', () => {
    const fp = getTeacherAssignedFootprint('prof-t1', assignments)
    assert.deepEqual([...fp.semesterIds], ['sem-1'])
    assert.deepEqual([...fp.classIds], ['cls-1'])
    assert.deepEqual([...fp.subjectIds], ['sub-1'])
  })

  it('allows teacher to view only assigned semesters, classes, and subjects', () => {
    assert.equal(canActorViewSemester(teacherA, 'sem-1', assignments), true)
    assert.equal(canActorViewSemester(teacherA, 'sem-2', assignments), false)

    assert.equal(canActorViewClass(teacherA, 'cls-1', 'sem-1', assignments), true)
    assert.equal(canActorViewClass(teacherA, 'cls-2', 'sem-1', assignments), false)
    assert.equal(canActorViewClass(teacherA, 'cls-1', 'sem-2', assignments), false)

    assert.equal(canActorViewSubject(teacherA, 'sub-1', assignments, 'sem-1'), true)
    assert.equal(canActorViewSubject(teacherA, 'sub-1', assignments, 'sem-2'), false)
    assert.equal(canActorViewSubject(teacherA, 'sub-2', assignments, 'sem-1'), false)
  })

  it('filters schedules for teacher to assigned teaching slots and own custom activities only', () => {
    const visible = filterVisibleSchedules(teacherA, schedules, assignments)
    assert.deepEqual(
      visible.map((s) => s.id),
      ['sch-t1-cls1', 'sch-custom-t1']
    )
  })

  it('gives admin visibility to all semesters, classes, subjects, and teaching schedules', () => {
    assert.equal(canActorViewSemester(adminActor, 'sem-2', assignments), true)
    assert.equal(canActorViewClass(adminActor, 'cls-2', 'sem-1', assignments), true)
    assert.equal(canActorViewSubject(adminActor, 'sub-2', assignments), true)
    const adminVisible = filterVisibleSchedules(adminActor, schedules, assignments)
    assert.deepEqual(
      adminVisible.map((s) => s.id),
      ['sch-t1-cls1', 'sch-t2-cls2']
    )
  })

  it('scopes enrollments for teacher to only students in their assigned classes', () => {
    const clsList = [
      { id: 'cls-1', semesterId: 'sem-1', curriculumId: 'cur-1' },
      { id: 'cls-2', semesterId: 'sem-1', curriculumId: 'cur-2' },
      { id: 'cls-3', semesterId: 'sem-2', curriculumId: 'cur-1' }
    ]
    const enrollmentList = [
      { id: 'enr-1', studentId: 'stu-1', semesterId: 'sem-1', curriculumId: 'cur-1', status: 'active' as const },
      { id: 'enr-2', studentId: 'stu-2', semesterId: 'sem-1', curriculumId: 'cur-2', status: 'active' as const },
      { id: 'enr-3', studentId: 'stu-3', semesterId: 'sem-2', curriculumId: 'cur-1', status: 'active' as const }
    ]

    const teacherEnrollments = filterTeacherScopedEnrollments(
      teacherA,
      assignments,
      clsList,
      enrollmentList
    )
    assert.deepEqual(
      teacherEnrollments.map((e) => e.studentId),
      ['stu-1']
    )

    const adminEnrollments = filterTeacherScopedEnrollments(
      adminActor,
      assignments,
      clsList,
      enrollmentList
    )
    assert.equal(adminEnrollments.length, 3)
  })
})
