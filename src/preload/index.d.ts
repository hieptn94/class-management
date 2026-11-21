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
}

declare global {
  interface Window {
    api: IElectronAPI
  }
}
