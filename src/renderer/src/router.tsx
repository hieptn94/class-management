import React from 'react'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  Navigate,
  createHashHistory
} from '@tanstack/react-router'
import { useAuth } from './context/AuthContext'
import { SemesterProvider } from './context/SemesterContext'
import { AppLayout } from './layouts/AppLayout'
import { SignInPage } from './pages/auth/SignInPage'
import { RegisterRootPage } from './pages/auth/RegisterRootPage'
import { RecoveryCodePage } from './pages/auth/RecoveryCodePage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { ClassesPage } from './pages/ClassesPage'
import { StudentsPage } from './pages/StudentsPage'
import { CalendarPage } from './pages/CalendarPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { AttendancePage } from './pages/AttendancePage'
import { GradesPage } from './pages/GradesPage'
import { SubjectsPage } from './pages/SubjectsPage'
import { SubjectDetailPage } from './pages/SubjectDetailPage'
import { CurriculaPage } from './pages/CurriculaPage'
import { TeachersPage } from './pages/TeachersPage'

function AdminOnlyRoute({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { capabilities } = useAuth()
  if (!capabilities.canManageAcademicEntities) {
    return <Navigate to="/calendar" />
  }
  return <>{children}</>
}

function RootComponent(): React.JSX.Element {
  const { isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-default-500 text-sm animate-pulse">Đang tải ứng dụng...</p>
      </div>
    )
  }

  return <Outlet />
}

function AuthenticatedWrapper(): React.JSX.Element {
  const { user, hasRootAccount, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-default-500 text-sm animate-pulse">Đang tải ứng dụng...</p>
      </div>
    )
  }

  if (!user) {
    if (hasRootAccount === false) {
      return <Navigate to="/auth/register" />
    }
    return <Navigate to="/auth/sign-in" />
  }

  return (
    <SemesterProvider>
      <AppLayout />
    </SemesterProvider>
  )
}

const rootRoute = createRootRoute({
  component: RootComponent
})

const authRegisterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/register',
  component: RegisterRootPage
})

const authRecoveryCodeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/recovery-code',
  component: RecoveryCodePage
})

const authSignInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/sign-in',
  component: SignInPage
})

const authResetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/reset-password',
  component: ResetPasswordPage
})

// Authenticated layout route
const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'authenticated',
  component: AuthenticatedWrapper
})

const indexRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/',
  component: () => <Navigate to="/calendar" />
})

const dashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/dashboard',
  component: () => <Navigate to="/calendar" />
})

const classesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/classes',
  component: ClassesPage
})

const studentsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/students',
  component: StudentsPage
})

const calendarRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/calendar',
  component: CalendarPage
})

const analyticsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/analytics',
  component: AnalyticsPage
})

const attendanceRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/attendance',
  validateSearch: (search: Record<string, unknown>): { scheduleId?: string; classId?: string } => ({
    scheduleId: (search.scheduleId as string) || undefined,
    classId: (search.classId as string) || undefined
  }),
  component: AttendancePage
})

const gradesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/grades',
  component: () => (
    <AdminOnlyRoute>
      <GradesPage />
    </AdminOnlyRoute>
  )
})

const subjectsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/subjects',
  component: () => (
    <AdminOnlyRoute>
      <SubjectsPage />
    </AdminOnlyRoute>
  )
})

const subjectDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/subjects/$subjectId',
  component: SubjectDetailPage
})

const curriculaRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/curricula',
  component: () => (
    <AdminOnlyRoute>
      <CurriculaPage />
    </AdminOnlyRoute>
  )
})

const teachersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/teachers',
  component: () => (
    <AdminOnlyRoute>
      <TeachersPage />
    </AdminOnlyRoute>
  )
})

const routeTree = rootRoute.addChildren([
  authRegisterRoute,
  authRecoveryCodeRoute,
  authSignInRoute,
  authResetPasswordRoute,
  authenticatedRoute.addChildren([
    indexRoute,
    dashboardRoute,
    classesRoute,
    studentsRoute,
    calendarRoute,
    analyticsRoute,
    attendanceRoute,
    gradesRoute,
    subjectsRoute,
    subjectDetailRoute,
    curriculaRoute,
    teachersRoute
  ])
])

const hashHistory = createHashHistory()

export const router = createRouter({
  routeTree,
  history: hashHistory
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
