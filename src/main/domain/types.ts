export type Role = 'admin' | 'teacher'

export type Actor =
  | {
      kind: 'admin'
      accountId: string
      profileId: string
      fullName: string
    }
  | {
      kind: 'teacher'
      accountId: string
      profileId: string
      fullName: string
    }

export interface TeacherClassAssignment {
  id: string
  teacherId: string
  classId: string
  semesterId: string
  subjectId: string
}

export type ScheduleStatus = 'scheduled' | 'completed' | 'cancelled'

export type CustomActivityType = 'preparing_test' | 'supervising_exam' | (string & {})

export interface TeachingSchedule {
  kind: 'teaching'
  id: string
  classId: string
  lessonId: string
  sessionIndex: number
  semesterId: string
  subjectId: string
  curriculumId: string | null
  teacherId: string
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  room: string | null
  status: ScheduleStatus
  notes: string | null
}

export interface CustomActivitySchedule {
  kind: 'custom_activity'
  id: string
  teacherId: string
  semesterId: string
  activityType: CustomActivityType
  title: string
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  room: string | null
  classId?: string | null
  subjectId?: string | null
  status: ScheduleStatus
  notes: string | null
}

export type Schedule = TeachingSchedule | CustomActivitySchedule

export type AcademicEntity =
  | 'curriculum'
  | 'class'
  | 'subject'
  | 'student'
  | 'semester'
  | 'enrollment'
  | 'lesson'
  | 'teacher'

export type AuthDecision = { allowed: true } | { allowed: false; reason: string }
