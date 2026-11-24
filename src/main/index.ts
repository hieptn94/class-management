import { app, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { initDatabase } from './db'
import { registerAuthIpcHandlers } from './ipc/auth'
import { registerStudentsIpcHandlers } from './ipc/students'
import { registerEducationIpcHandlers } from './ipc/education'
import { registerClassesAndSessionsIpcHandlers } from './ipc/classesAndSessions'
import { registerAttendanceIpcHandlers } from './ipc/attendance'
import { registerAnalyticsIpcHandlers } from './ipc/analytics'

function createWindow(): void {
  const preloadPath = existsSync(join(__dirname, '../preload/index.mjs'))
    ? join(__dirname, '../preload/index.mjs')
    : join(__dirname, '../preload/index.js')

  const mainWindow = new BrowserWindow({
    width: 1024,
    height: 720,
    minWidth: 800,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  // Initialize SQLite database and run Drizzle migrations
  initDatabase()

  // Register Auth IPC handlers
  registerAuthIpcHandlers()

  // Register Students IPC handlers
  registerStudentsIpcHandlers()

  // Register Education IPC handlers (Semesters, Subjects, Curricula, Enrollments)
  registerEducationIpcHandlers()

  // Register Classes and Sessions IPC handlers
  registerClassesAndSessionsIpcHandlers()

  // Register Attendance and Teacher handlers
  registerAttendanceIpcHandlers()

  // Register Analytics handlers
  registerAnalyticsIpcHandlers()

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
