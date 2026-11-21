export interface User {
  id: string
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
  status: 'active' | 'paused' | 'completed'
  enrolledAt: string
}

export interface ClassItem {
  id: string
  semesterId: string
  curriculumId?: string | null
  subjectId?: string | null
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
  semesterName?: string | null
  curriculumName?: string | null
  curriculumCode?: string | null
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

export interface TemplateSessionItem {
  id: string
  lessonId: string
  subjectId: string
  sessionIndex: number
  title: string
  type: 'theory' | 'practice' | 'exam'
  description?: string | null
  lessonTitle: string
  lessonOrder: number
  lessonType: 'theory' | 'practice' | 'exam'
  lessonSessionCount: number
}

export interface SessionScheduleItem {
  id: string
  sessionId: string
  classId: string
  semesterId: string
  subjectId: string
  curriculumId?: string | null
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  room?: string | null
  status: 'scheduled' | 'completed' | 'cancelled'
  notes?: string | null
  createdAt: string
  // From template session & lesson
  sessionTitle: string
  sessionType: 'theory' | 'practice' | 'exam'
  sessionIndex: number
  lessonId: string
  lessonTitle: string
  lessonOrder: number
  lessonType: 'theory' | 'practice' | 'exam'
  lessonSessionCount: number
  // From class, subject, semester, curriculum
  className: string
  classCode: string
  classColor?: string | null
  semesterName: string
  subjectName: string
  subjectCode: string
  subjectColor?: string | null
  curriculumName?: string | null
  curriculumCode?: string | null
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
    }) => Promise<{ success: boolean; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
  subjects: {
    list: () => Promise<{ success: boolean; subjects: Subject[]; error?: string }>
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
    listBySemester: (payload?: { semesterId?: string }) => Promise<{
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
      curriculumId?: string
      subjectId?: string
      code: string
      name: string
      room?: string
      color?: string
      scheduleRule?: string
      status?: 'active' | 'upcoming' | 'completed'
    }) => Promise<{ success: boolean; class?: ClassItem; error?: string }>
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
  sessions: {
    listBySubject: (payload: { subjectId: string }) => Promise<{
      success: boolean
      sessions: TemplateSessionItem[]
      error?: string
    }>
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
      sessionId: string
      classId: string
      semesterId: string
      subjectId?: string
      curriculumId?: string
      date: string
      startTime: string
      endTime: string
      room?: string
      notes?: string
      status?: 'scheduled' | 'completed' | 'cancelled'
    }) => Promise<{ success: boolean; schedule?: any; error?: string }>
    update: (payload: {
      id: string
      date?: string
      startTime?: string
      endTime?: string
      room?: string
      notes?: string
      status?: 'scheduled' | 'completed' | 'cancelled'
    }) => Promise<{ success: boolean; error?: string }>
    delete: (payload: { id: string }) => Promise<{ success: boolean; error?: string }>
  }
}

declare global {
  interface Window {
    api: IElectronAPI
  }
}
