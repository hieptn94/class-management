export interface User {
  id: string
  profileId?: string
  phone: string
  fullName: string
}

export interface Student {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface Semester {
  id: string
  name: string
  year?: string | null
  startDate?: string | null
  endDate?: string | null
  status: 'active' | 'upcoming' | 'completed' | 'continuous'
  color?: string | null
  createdAt: string
  updatedAt: string
}

export interface Subject {
  id: string
  code: string
  name: string
  description?: string | null
  periods: number
  color: string
  createdAt: string
  updatedAt: string
}

export interface Curriculum {
  id: string
  code: string
  name: string
  description?: string | null
  stagesCount: number
  createdAt: string
  updatedAt: string
}

export interface AssignedSubject {
  id: string
  stageOrder: number
  isRequired: boolean
  subjectId: string
  subjectCode: string
  subjectName: string
  subjectColor: string
  periods: number
}

export interface EnrolledStudent {
  id: string
  studentId: string
  studentName: string
  semesterId: string
  semesterName: string
  curriculumId?: string | null
  curriculumName?: string | null
  classNames?: string
  status: 'active' | 'paused' | 'completed'
  enrolledAt: string
}

export interface ClassItem {
  id: string
  semesterId: string
  subjectId: string
  curriculumId?: string | null
  code: string
  name: string
  room?: string | null
  color?: string | null
  scheduleRule?: string | null
  status: 'active' | 'upcoming' | 'completed'
  createdAt: string
  updatedAt: string
  subjectName?: string | null
  subjectCode?: string | null
  subjectPeriods?: number | null
  subjectColor?: string | null
  semesterName?: string | null
  curriculumName?: string | null
  curriculumCode?: string | null
  teacherId?: string | null
  teacherName?: string | null
}

export interface LessonItem {
  id: string
  subjectId: string
  order: number
  title: string
  type: 'theory' | 'practice' | 'exam'
  sessionCount: number
  description?: string | null
  createdAt: string
  updatedAt: string
}

export interface SessionScheduleItem {
  id: string
  type?: 'teaching' | 'custom_activity' | 'exam_module' | 'exam_graduation' | 'other_duty'
  title?: string | null
  activityType?: string | null
  locationType?: 'hall' | 'field' | null
  quantity?: number | null
  standardHours?: number | null
  rawHours?: number | null
  classId?: string | null
  lessonId?: string | null
  sessionIndex?: number | null
  semesterId?: string | null
  subjectId?: string | null
  curriculumId?: string | null
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  room?: string | null
  status: 'scheduled' | 'completed' | 'cancelled'
  evaluation?: 'good' | 'pass' | 'fail' | null
  notes?: string | null
  teacherId?: string | null
  teacherName?: string | null
  canChangeTeacher?: boolean
  createdAt: string
  updatedAt?: string
  // From lesson (optional if not class teaching)
  lessonTitle?: string | null
  lessonOrder?: number | null
  lessonType?: 'theory' | 'practice' | 'exam' | null
  lessonSessionCount?: number | null
  lessonDescription?: string | null
  // From class, subject, semester, curriculum (optional if not class teaching)
  className?: string | null
  classCode?: string | null
  classColor?: string | null
  semesterName?: string | null
  subjectName?: string | null
  subjectCode?: string | null
  subjectColor?: string | null
  curriculumName?: string | null
  curriculumCode?: string | null
}

export interface AttendanceRosterItem {
  studentId: string
  studentName: string
  attendanceId?: string | null
  status: 'present' | 'absent'
  remarks: string
  evaluation?: 'good' | 'pass' | 'fail' | null
  isRecorded: boolean
}

export interface AttendanceSummary {
  totalStudents: number
  presentCount: number
  absentCount: number
  goodCount: number
  passCount: number
  failCount: number
  attendanceRate: number
  isCompleted: boolean
}

export interface TeacherProfile {
  id: string
  accountId?: string
  fullName: string
  phone?: string | null
  email?: string | null
  notes?: string | null
  role?: 'admin' | 'teacher'
  assignedClassCount?: number
  createdAt?: string
}

export interface IElectronAPI {
  auth: {
    hasRootAccount: () => Promise<{ exists: boolean; error?: string }>
    registerRoot: (payload: {
      phone: string
      fullName: string
      password: string
    }) => Promise<{ success: boolean; secretCode?: string; user?: User; error?: string }>
    signIn: (payload: {
      phone: string
      password: string
    }) => Promise<{ success: boolean; user?: User; error?: string }>
    resetPassword: (payload: {
      phone: string
      secretCode: string
      newPassword: string
    }) => Promise<{ success: boolean; error?: string }>
    getCurrentUser: () => Promise<{ user: User | null }>
    signOut: () => Promise<{ success: boolean }>
  }
  students: {
    list: (payload?: { search?: string }) => Promise<{ success: boolean; students: Student[]; error?: string }>
    create: (payload: { name: string }) => Promise<{ success: boolean; student?: Student; error?: string }>
    importFile: () => Promise<{
      success?: boolean
      canceled?: boolean
      importedCount?: number
      names?: string[]
      error?: string
    }>
  }
  semesters: {
    list: () => Promise<{ success: boolean; semesters: Semester[]; error?: string }>
    create: (payload: {
      name: string
      year?: string
      startDate?: string
      endDate?: string
      status?: 'active' | 'upcoming' | 'completed' | 'continuous'
      color?: string
    }) => Promise<{ success: boolean; semester?: Semester; error?: string }>
    update: (payload: {
      id: string
      name?: string
      year?: string
      startDate?: string
      endDate?: string
      status?: 'active' | 'upcoming' | 'completed' | 'continuous'
      color?: string
      cascadeCompleteClasses?: boolean
    }) => Promise<{ success: boolean; semester?: Semester; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
  subjects: {
    list: () => Promise<{ success: boolean; subjects: Subject[]; error?: string }>
    getById: (payload: { id: string }) => Promise<{ success: boolean; subject?: Subject; error?: string }>
    create: (payload: {
      code: string
      name: string
      description?: string
      periods?: number
      color?: string
    }) => Promise<{ success: boolean; subject?: Subject; error?: string }>
    update: (payload: {
      id: string
      code?: string
      name?: string
      description?: string
      periods?: number
      color?: string
    }) => Promise<{ success: boolean; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
    importFile: (payload?: {
      semesterId?: string
      curriculumId?: string
      stageOrder?: number
      autoCreateClasses?: boolean
    }) => Promise<{
      success?: boolean
      canceled?: boolean
      importedSubjectsCount?: number
      createdClassesCount?: number
      sampleSubjects?: { code: string; name: string }[]
      error?: string
    }>
  }
  curricula: {
    list: () => Promise<{ success: boolean; curricula: Curriculum[]; error?: string }>
    getWithSubjects: (payload: { id: string }) => Promise<{
      success: boolean
      curriculum?: Curriculum
      subjects?: AssignedSubject[]
      error?: string
    }>
    create: (payload: {
      code: string
      name: string
      description?: string
      stagesCount?: number
    }) => Promise<{ success: boolean; curriculum?: Curriculum; error?: string }>
    addSubject: (payload: {
      curriculumId: string
      subjectId: string
      stageOrder: number
      isRequired?: boolean
    }) => Promise<{ success: boolean; item?: any; error?: string }>
    removeSubject: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
  enrollments: {
    listBySemester: (payload?: { semesterId?: string; classId?: string; search?: string }) => Promise<{
      success: boolean
      enrollments: EnrolledStudent[]
      error?: string
    }>
    enrollStudent: (payload: {
      studentId: string
      semesterId: string
      curriculumId?: string
    }) => Promise<{ success: boolean; enrollment?: any; error?: string }>
    updateStatus: (payload: {
      id: string
      status: 'active' | 'paused' | 'completed'
    }) => Promise<{ success: boolean; error?: string }>
  }
  classes: {
    list: (payload?: { semesterId?: string }) => Promise<{
      success: boolean
      classes: ClassItem[]
      error?: string
    }>
    create: (payload: {
      semesterId: string
      subjectId: string
      curriculumId?: string
      teacherId?: string
      code: string
      name: string
      room?: string
      color?: string
      scheduleRule?: string
      status?: 'active' | 'upcoming' | 'completed'
    }) => Promise<{ success: boolean; class?: ClassItem; error?: string }>
    assignTeacher: (payload: { classId: string; teacherId: string | null }) => Promise<{ success: boolean; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
  lessons: {
    list: (payload: { subjectId: string }) => Promise<{
      success: boolean
      lessons: LessonItem[]
      error?: string
    }>
    create: (payload: {
      subjectId: string
      order?: number
      title: string
      type: 'theory' | 'practice' | 'exam'
      sessionCount: number
      description?: string
    }) => Promise<{ success: boolean; lesson?: LessonItem; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
  schedules: {
    list: (payload?: {
      semesterId?: string
      classId?: string
      startDate?: string
      endDate?: string
      date?: string
    }) => Promise<{
      success: boolean
      schedules: SessionScheduleItem[]
      error?: string
    }>
    create: (payload: {
      type?: 'teaching' | 'custom_activity' | 'exam_module' | 'exam_graduation' | 'other_duty'
      title?: string
      activityType?: string
      locationType?: 'hall' | 'field'
      quantity?: number
      standardHours?: number
      rawHours?: number
      classId?: string
      lessonId?: string
      sessionIndex?: number
      semesterId?: string
      subjectId?: string
      curriculumId?: string
      date: string
      startTime: string
      endTime: string
      room?: string
      notes?: string
      status?: 'scheduled' | 'completed' | 'cancelled'
      teacherId?: string
      teacherName?: string
    }) => Promise<{ success: boolean; schedule?: any; error?: string }>
    update: (payload: {
      id: string
      type?: 'teaching' | 'custom_activity' | 'exam_module' | 'exam_graduation' | 'other_duty'
      title?: string
      activityType?: string
      locationType?: 'hall' | 'field'
      quantity?: number
      standardHours?: number
      rawHours?: number
      semesterId?: string
      classId?: string | null
      subjectId?: string | null
      date?: string
      startTime?: string
      endTime?: string
      room?: string
      notes?: string
      status?: 'scheduled' | 'completed' | 'cancelled'
    }) => Promise<{ success: boolean; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
  attendance: {
    getSessionRoster: (payload: { scheduleId: string }) => Promise<{
      success: boolean
      session?: SessionScheduleItem
      roster?: AttendanceRosterItem[]
      summary?: AttendanceSummary
      error?: string
    }>
    save: (payload: {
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
    }) => Promise<{ success: boolean; savedCount?: number; message?: string; error?: string }>
    changeTeacher: (payload: {
      scheduleId: string
      newTeacherProfileId: string
    }): Promise<{ success: boolean; teacherName?: string; message?: string; error?: string }>
    listClassSessions: (payload: { classId?: string; semesterId?: string }) => Promise<{
      success: boolean
      sessions: any[]
      error?: string
    }>
  }
  teachers: {
    list: () => Promise<{ success: boolean; teachers: TeacherProfile[]; error?: string }>
    create: (payload: {
      fullName: string
      phone: string
      email?: string
      notes?: string
    }) => Promise<{
      success: boolean
      teacher?: TeacherProfile
      generatedPassword?: string
      recoveryCode?: string
      error?: string
    }>
  }
  analytics: {
    getTeachingWorkload: (filters?: {
      teacherId?: string
      semesterId?: string
      classId?: string
      status?: 'all' | 'completed' | 'scheduled'
      startDate?: string
      endDate?: string
    }) => Promise<TeachingWorkloadResult>
  }
}

export interface TeachingWorkloadSummary {
  totalSessions: number
  completedSessions: number
  scheduledSessions: number
  totalRawMinutes: number
  totalRawHours: number
  totalPeriods: number
  totalConvertedHours: number
  totalConvertedPeriods: number
  averageMultiplier: number
  nonStandardCount: number
  annualQuota?: number
  quotaProgress?: number
  remainingQuota?: number
  researchQuota?: number
}

export interface CategoryWorkloadDetail {
  count: number
  rawHours: number
  convertedHours: number
  [key: string]: any
}

export interface ActivityWorkloadItem {
  id: string
  date: string
  startTime: string
  endTime: string
  type: 'teaching' | 'exam_module' | 'exam_graduation' | 'other_duty'
  categoryLabel: string
  group: string
  title: string
  activityType?: string
  locationType: 'hall' | 'field'
  quantity: number
  unit: string
  coefficient: number
  rawHours: number
  standardHours: number
  status: 'scheduled' | 'completed' | 'cancelled'
  room?: string | null
  className?: string | null
  subjectName?: string | null
}

export interface WorkloadTypeDetail {
  count: number
  rawMinutes: number
  rawHours: number
  periods: number
  convertedHours: number
  convertedPeriods: number
  dayMinutes: number
  nightMinutes: number
  dayHours: number
  nightHours: number
  dayPeriods: number
  nightPeriods: number
  percentage: number
}

export interface SubjectWorkloadItem {
  subjectId: string
  subjectCode: string
  subjectName: string
  subjectColor: string
  sessionCount: number
  rawHours: number
  periods: number
  convertedHours: number
  convertedPeriods: number
  theoryHours: number
  theoryConvertedHours: number
  practiceHours: number
  practiceConvertedHours: number
  examHours: number
  examConvertedHours: number
}

export interface TeachingWorkloadResult {
  success: boolean
  summary?: TeachingWorkloadSummary
  categories?: {
    teaching: CategoryWorkloadDetail
    exam_module: CategoryWorkloadDetail
    exam_graduation: CategoryWorkloadDetail
    other_duty: CategoryWorkloadDetail
  }
  breakdown?: {
    theory: WorkloadTypeDetail
    practice: WorkloadTypeDetail
    exam: WorkloadTypeDetail
  }
  subjects?: SubjectWorkloadItem[]
  activities?: ActivityWorkloadItem[]
  error?: string
}

declare global {
  interface Window {
    api: IElectronAPI
  }
}
