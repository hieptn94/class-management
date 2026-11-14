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
import { SignInPage } from './pages/auth/SignInPage'
import { RegisterRootPage } from './pages/auth/RegisterRootPage'
import { RecoveryCodePage } from './pages/auth/RecoveryCodePage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { DashboardPage } from './pages/DashboardPage'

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

function IndexComponent(): React.JSX.Element {
  const { user, hasRootAccount } = useAuth()

  if (user) {
    return <Navigate to="/dashboard" />
  }

  if (hasRootAccount === false) {
    return <Navigate to="/auth/register" />
  }

  return <Navigate to="/auth/sign-in" />
}

function ProtectedDashboard(): React.JSX.Element {
  const { user, hasRootAccount } = useAuth()

  if (!user) {
    if (hasRootAccount === false) {
      return <Navigate to="/auth/register" />
    }
    return <Navigate to="/auth/sign-in" />
  }

  return <DashboardPage />
}

const rootRoute = createRootRoute({
  component: RootComponent
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: IndexComponent
})

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/register',
  component: RegisterRootPage
})

const recoveryCodeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/recovery-code',
  component: RecoveryCodePage
})

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/sign-in',
  component: SignInPage
})

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/reset-password',
  component: ResetPasswordPage
})

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  component: ProtectedDashboard
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  registerRoute,
  recoveryCodeRoute,
  signInRoute,
  resetPasswordRoute,
  dashboardRoute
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
