import { contextBridge, ipcRenderer } from 'electron'

const api = {
  auth: {
    hasRootAccount: (): Promise<{ exists: boolean; error?: string }> =>
      ipcRenderer.invoke('auth:has-root-account'),

    registerRoot: (payload: {
      phone: string
      fullName: string
      password: string
    }): Promise<{ success: boolean; secretCode?: string; user?: any; error?: string }> =>
      ipcRenderer.invoke('auth:register-root', payload),

    signIn: (payload: {
      phone: string
      password: string
    }): Promise<{ success: boolean; user?: any; error?: string }> =>
      ipcRenderer.invoke('auth:sign-in', payload),

    resetPassword: (payload: {
      phone: string
      secretCode: string
      newPassword: string
    }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('auth:reset-password', payload),

    getCurrentUser: (): Promise<{ user: any | null }> =>
      ipcRenderer.invoke('auth:get-current-user'),

    signOut: (): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('auth:sign-out')
  },

  students: {
    list: (payload?: { search?: string }): Promise<{ success: boolean; students: any[]; error?: string }> =>
      ipcRenderer.invoke('students:list', payload),

    create: (payload: { name: string }): Promise<{ success: boolean; student?: any; error?: string }> =>
      ipcRenderer.invoke('students:create', payload),

    importFile: (): Promise<{
      success?: boolean
      canceled?: boolean
      importedCount?: number
      names?: string[]
      error?: string
    }> => ipcRenderer.invoke('students:import-file')
  },

  semesters: {
    list: (): Promise<{ success: boolean; semesters: any[]; error?: string }> =>
      ipcRenderer.invoke('semesters:list'),
    create: (payload: any): Promise<{ success: boolean; semester?: any; error?: string }> =>
      ipcRenderer.invoke('semesters:create', payload),
    update: (payload: any): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('semesters:update', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('semesters:delete', payload)
  },

  subjects: {
    list: (): Promise<{ success: boolean; subjects: any[]; error?: string }> =>
      ipcRenderer.invoke('subjects:list'),
    getById: (payload: { id: string }): Promise<{ success: boolean; subject?: any; error?: string }> =>
      ipcRenderer.invoke('subjects:get-by-id', payload),
    create: (payload: any): Promise<{ success: boolean; subject?: any; error?: string }> =>
      ipcRenderer.invoke('subjects:create', payload),
    update: (payload: any): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('subjects:update', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('subjects:delete', payload),
    importFile: (payload?: {
      semesterId?: string
      curriculumId?: string
      stageOrder?: number
      autoCreateClasses?: boolean
    }): Promise<{
      success?: boolean
      canceled?: boolean
      importedSubjectsCount?: number
      createdClassesCount?: number
      sampleSubjects?: { code: string; name: string }[]
      error?: string
    }> => ipcRenderer.invoke('subjects:import-file', payload)
  },

  curricula: {
    list: (): Promise<{ success: boolean; curricula: any[]; error?: string }> =>
      ipcRenderer.invoke('curricula:list'),
    getWithSubjects: (payload: { id: string }): Promise<{ success: boolean; curriculum?: any; subjects?: any[]; error?: string }> =>
      ipcRenderer.invoke('curricula:get-with-subjects', payload),
    create: (payload: any): Promise<{ success: boolean; curriculum?: any; error?: string }> =>
      ipcRenderer.invoke('curricula:create', payload),
    addSubject: (payload: any): Promise<{ success: boolean; item?: any; error?: string }> =>
      ipcRenderer.invoke('curricula:add-subject', payload),
    removeSubject: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('curricula:remove-subject', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('curricula:delete', payload)
  },

  enrollments: {
    listBySemester: (payload?: { semesterId?: string; classId?: string; search?: string }): Promise<{ success: boolean; enrollments: any[]; error?: string }> =>
      ipcRenderer.invoke('enrollments:list-by-semester', payload),
    enrollStudent: (payload: { studentId: string; semesterId: string; curriculumId?: string }): Promise<{ success: boolean; enrollment?: any; error?: string }> =>
      ipcRenderer.invoke('enrollments:enroll-student', payload),
    updateStatus: (payload: { id: string; status: 'active' | 'paused' | 'completed' }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('enrollments:update-status', payload)
  },

  classes: {
    list: (payload?: { semesterId?: string }): Promise<{ success: boolean; classes: any[]; error?: string }> =>
      ipcRenderer.invoke('classes:list', payload),
    create: (payload: any): Promise<{ success: boolean; class?: any; error?: string }> =>
      ipcRenderer.invoke('classes:create', payload),
    assignTeacher: (payload: { classId: string; teacherId: string | null }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('classes:assign-teacher', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('classes:delete', payload)
  },

  lessons: {
    list: (payload: { subjectId: string }): Promise<{ success: boolean; lessons: any[]; error?: string }> =>
      ipcRenderer.invoke('lessons:list', payload),
    create: (payload: any): Promise<{ success: boolean; lesson?: any; error?: string }> =>
      ipcRenderer.invoke('lessons:create', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('lessons:delete', payload)
  },

  schedules: {
    list: (payload?: {
      semesterId?: string
      classId?: string
      startDate?: string
      endDate?: string
      date?: string
    }): Promise<{ success: boolean; schedules: any[]; error?: string }> =>
      ipcRenderer.invoke('schedules:list', payload),
    create: (payload: any): Promise<{ success: boolean; schedule?: any; error?: string }> =>
      ipcRenderer.invoke('schedules:create', payload),
    update: (payload: any): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('schedules:update', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('schedules:delete', payload)
  },

  attendance: {
    getSessionRoster: (payload: { scheduleId: string }): Promise<{
      success: boolean
      session?: any
      roster?: any[]
      summary?: any
      error?: string
    }> => ipcRenderer.invoke('attendance:get-session-roster', payload),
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
    }): Promise<{ success: boolean; savedCount?: number; message?: string; error?: string }> =>
      ipcRenderer.invoke('attendance:save', payload),
    changeTeacher: (payload: {
      scheduleId: string
      newTeacherProfileId: string
    }): Promise<{ success: boolean; teacherName?: string; message?: string; error?: string }> =>
      ipcRenderer.invoke('attendance:change-teacher', payload),
    listClassSessions: (payload: { classId?: string; semesterId?: string }): Promise<{
      success: boolean
      sessions: any[]
      error?: string
    }> => ipcRenderer.invoke('attendance:list-class-sessions', payload)
  },

  teachers: {
    list: (): Promise<{ success: boolean; teachers: any[]; error?: string }> =>
      ipcRenderer.invoke('teachers:list'),
    create: (payload: {
      fullName: string
      phone: string
      email?: string
      notes?: string
    }): Promise<{
      success: boolean
      teacher?: any
      generatedPassword?: string
      recoveryCode?: string
      error?: string
    }> => ipcRenderer.invoke('teachers:create', payload)
  },

  analytics: {
    getTeachingWorkload: (filters?: {
      teacherId?: string
      semesterId?: string
      classId?: string
      status?: 'all' | 'completed' | 'scheduled'
      startDate?: string
      endDate?: string
    }): Promise<{
      success: boolean
      summary?: any
      breakdown?: any
      subjects?: any[]
      error?: string
    }> => ipcRenderer.invoke('analytics:get-teaching-workload', filters)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.api = api
}
