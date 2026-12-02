import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import type { Actor, Role } from '../../../main/domain/types'
import { getActorCapabilities, type ActorCapabilities } from '../../../shared/capabilities'

export interface User {
  id: string
  profileId?: string
  phone: string
  fullName: string
  role: Role
}

interface AuthContextType {
  user: User | null
  actor: Actor | null
  capabilities: ActorCapabilities
  isLoading: boolean
  hasRootAccount: boolean | null
  recoveryCode: string | null
  setRecoveryCode: (code: string | null) => void
  checkInitialState: () => Promise<void>
  signIn: (phone: string, password: string) => Promise<{ success: boolean; error?: string }>
  registerRoot: (
    phone: string,
    fullName: string,
    password: string
  ) => Promise<{ success: boolean; secretCode?: string; error?: string }>
  resetPassword: (
    phone: string,
    secretCode: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [hasRootAccount, setHasRootAccount] = useState<boolean | null>(null)
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null)

  const checkInitialState = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const rootRes = await window.api.auth.hasRootAccount()
      setHasRootAccount(rootRes.exists)

      if (rootRes.exists) {
        const userRes = await window.api.auth.getCurrentUser()
        if (userRes.user) {
          setUser(userRes.user)
        }
      }
    } catch (err) {
      console.error('Lỗi khởi tạo trạng thái xác thực:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkInitialState()
  }, [])

  const signIn = async (
    phone: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await window.api.auth.signIn({ phone, password })
      if (res.success && res.user) {
        setUser(res.user)
        return { success: true }
      }
      return { success: false, error: res.error || 'Đăng nhập không thành công' }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  }

  const registerRoot = async (
    phone: string,
    fullName: string,
    password: string
  ): Promise<{ success: boolean; secretCode?: string; error?: string }> => {
    try {
      const res = await window.api.auth.registerRoot({ phone, fullName, password })
      if (res.success && res.secretCode && res.user) {
        setUser(res.user)
        setHasRootAccount(true)
        setRecoveryCode(res.secretCode)
        return { success: true, secretCode: res.secretCode }
      }
      return { success: false, error: res.error || 'Đăng ký tài khoản quản trị thất bại' }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  }

  const resetPassword = async (
    phone: string,
    secretCode: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await window.api.auth.resetPassword({ phone, secretCode, newPassword })
      if (res.success) {
        return { success: true }
      }
      return { success: false, error: res.error || 'Đặt lại mật khẩu thất bại' }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  }

  const signOut = async (): Promise<void> => {
    await window.api.auth.signOut()
    setUser(null)
  }

  const actor: Actor | null = useMemo(() => {
    if (!user) return null
    const profileId = user.profileId || user.id
    if (user.role === 'admin') {
      return {
        kind: 'admin',
        accountId: user.id,
        profileId,
        fullName: user.fullName
      }
    }
    return {
      kind: 'teacher',
      accountId: user.id,
      profileId,
      fullName: user.fullName
    }
  }, [user])

  const capabilities = useMemo(() => getActorCapabilities(actor), [actor])

  return (
    <AuthContext.Provider
      value={{
        user,
        actor,
        capabilities,
        isLoading,
        hasRootAccount,
        recoveryCode,
        setRecoveryCode,
        checkInitialState,
        signIn,
        registerRoot,
        resetPassword,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider')
  }
  return context
}
