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
    create: (payload: any): Promise<{ success: boolean; subject?: any; error?: string }> =>
      ipcRenderer.invoke('subjects:create', payload),
    update: (payload: any): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('subjects:update', payload),
    delete: (payload: { id: string }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('subjects:delete', payload)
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
    listBySemester: (payload?: { semesterId?: string }): Promise<{ success: boolean; enrollments: any[]; error?: string }> =>
      ipcRenderer.invoke('enrollments:list-by-semester', payload),
    enrollStudent: (payload: { studentId: string; semesterId: string; curriculumId?: string }): Promise<{ success: boolean; enrollment?: any; error?: string }> =>
      ipcRenderer.invoke('enrollments:enroll-student', payload),
    updateStatus: (payload: { id: string; status: 'active' | 'paused' | 'completed' }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('enrollments:update-status', payload)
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
