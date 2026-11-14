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
