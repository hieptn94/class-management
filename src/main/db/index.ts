import { app } from 'electron'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import * as schema from './schema'

export type DatabaseInstance = ReturnType<typeof drizzle<typeof schema>>

let dbInstance: DatabaseInstance | null = null

export function getDatabasePath(): string {
  if (app && app.isReady()) {
    return join(app.getPath('userData'), 'class_management.db')
  }
  return join(process.cwd(), 'class_management.db')
}

export function initDatabase(): DatabaseInstance {
  if (dbInstance) return dbInstance

  const dbPath = getDatabasePath()
  const sqlite = new Database(dbPath)

  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  dbInstance = drizzle(sqlite, { schema })

  // Path to drizzle migrations folder
  // In dev / build, resolve relative to project root or app resources
  const migrationsFolder = app?.isPackaged
    ? join(process.resourcesPath, 'drizzle')
    : join(process.cwd(), 'drizzle')

  try {
    migrate(dbInstance, { migrationsFolder })
  } catch (error) {
    console.error('Failed to run database migrations:', error)
  }

  return dbInstance
}

export function getDb(): DatabaseInstance {
  if (!dbInstance) {
    return initDatabase()
  }
  return dbInstance
}
