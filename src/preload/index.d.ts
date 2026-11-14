export interface User {
  id: string
  phone: string
  fullName: string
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
}

declare global {
  interface Window {
    api: IElectronAPI
  }
}
