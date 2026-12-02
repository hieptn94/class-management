import { ipcMain } from 'electron'
import crypto from 'node:crypto'
import { eq } from 'drizzle-orm'
import { getDb } from '../db'
import { accounts, profiles } from '../db/schema'
import { hashSecret, verifySecret, generateRecoveryCode } from '../utils/crypto'
import type { Actor, Role } from '../domain/types'

export interface AuthenticatedUser {
  id: string
  profileId?: string
  phone: string
  fullName: string
  role: Role
}

let currentUser: AuthenticatedUser | null = null

export function getCurrentActor(): Actor | null {
  if (!currentUser) return null
  const profileId = currentUser.profileId || currentUser.id
  if (currentUser.role === 'admin') {
    return {
      kind: 'admin',
      accountId: currentUser.id,
      profileId,
      fullName: currentUser.fullName
    }
  }
  return {
    kind: 'teacher',
    accountId: currentUser.id,
    profileId,
    fullName: currentUser.fullName
  }
}

export function registerAuthIpcHandlers(): void {
  // Check if a root account already exists
  ipcMain.handle('auth:has-root-account', async () => {
    try {
      const db = getDb()
      const rootAccount = db.select().from(accounts).where(eq(accounts.isRoot, true)).get()
      return { exists: !!rootAccount }
    } catch (error) {
      console.error('Error checking root account:', error)
      return { exists: false, error: (error as Error).message }
    }
  })

  // Register first/root account
  ipcMain.handle(
    'auth:register-root',
    async (_event, payload: { phone: string; fullName: string; password: string }) => {
      try {
        const { phone, fullName, password } = payload

        if (!phone?.trim() || !fullName?.trim() || !password) {
          return { success: false, error: 'Phone number, full name, and password are required.' }
        }

        const normalizedPhone = phone.trim()
        const db = getDb()

        // Check if root already exists
        const existingRoot = db.select().from(accounts).where(eq(accounts.isRoot, true)).get()
        if (existingRoot) {
          return { success: false, error: 'Root account has already been registered.' }
        }

        const accountId = crypto.randomUUID()
        const profileId = crypto.randomUUID()
        const secretCode = generateRecoveryCode()

        const passwordHash = await hashSecret(password)
        const recoveryCodeHash = await hashSecret(secretCode)

        db.transaction((tx) => {
          tx.insert(accounts)
            .values({
              id: accountId,
              username: normalizedPhone,
              passwordHash,
              recoveryCodeHash,
              role: 'admin',
              isRoot: true
            })
            .run()

          tx.insert(profiles)
            .values({
              id: profileId,
              accountId,
              fullName: fullName.trim(),
              phone: normalizedPhone
            })
            .run()
        })

        currentUser = {
          id: accountId,
          profileId,
          phone: normalizedPhone,
          fullName: fullName.trim(),
          role: 'admin'
        }

        return {
          success: true,
          secretCode,
          user: currentUser
        }
      } catch (error) {
        console.error('Error in auth:register-root:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // Sign in
  ipcMain.handle(
    'auth:sign-in',
    async (_event, payload: { phone: string; password: string }) => {
      try {
        const { phone, password } = payload
        if (!phone?.trim() || !password) {
          return { success: false, error: 'Please enter both phone number and password.' }
        }

        const normalizedPhone = phone.trim()
        const db = getDb()

        const account = db.select().from(accounts).where(eq(accounts.username, normalizedPhone)).get()
        if (!account) {
          return { success: false, error: 'Invalid phone number or password.' }
        }

        const isValid = await verifySecret(password, account.passwordHash)
        if (!isValid) {
          return { success: false, error: 'Invalid phone number or password.' }
        }

        const profile = db.select().from(profiles).where(eq(profiles.accountId, account.id)).get()
        const resolvedRole: Role = account.role || (account.isRoot ? 'admin' : 'teacher')

        currentUser = {
          id: account.id,
          profileId: profile?.id,
          phone: account.username,
          fullName: profile?.fullName || '',
          role: resolvedRole
        }

        return {
          success: true,
          user: currentUser
        }
      } catch (error) {
        console.error('Error in auth:sign-in:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // Reset password using recovery secret code
  ipcMain.handle(
    'auth:reset-password',
    async (_event, payload: { phone: string; secretCode: string; newPassword: string }) => {
      try {
        const { phone, secretCode, newPassword } = payload
        if (!phone?.trim() || !secretCode?.trim() || !newPassword) {
          return { success: false, error: 'Phone number, recovery code, and new password are required.' }
        }

        if (newPassword.length < 6) {
          return { success: false, error: 'New password must be at least 6 characters.' }
        }

        const normalizedPhone = phone.trim()
        const normalizedCode = secretCode.trim().toUpperCase()
        const db = getDb()

        const account = db.select().from(accounts).where(eq(accounts.username, normalizedPhone)).get()
        if (!account) {
          return { success: false, error: 'Account not found.' }
        }

        const isCodeValid = await verifySecret(normalizedCode, account.recoveryCodeHash)
        if (!isCodeValid) {
          return { success: false, error: 'Invalid recovery code.' }
        }

        const newPasswordHash = await hashSecret(newPassword)

        db.update(accounts)
          .set({
            passwordHash: newPasswordHash,
            updatedAt: new Date().toISOString()
          })
          .where(eq(accounts.id, account.id))
          .run()

        return { success: true }
      } catch (error) {
        console.error('Error in auth:reset-password:', error)
        return { success: false, error: (error as Error).message }
      }
    }
  )

  // Get current user session
  ipcMain.handle('auth:get-current-user', () => {
    return { user: currentUser }
  })

  // Sign out
  ipcMain.handle('auth:sign-out', () => {
    currentUser = null
    return { success: true }
  })
}
