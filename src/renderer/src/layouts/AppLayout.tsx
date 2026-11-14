import React, { useState } from 'react'
import { Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { useAuth } from '../context/AuthContext'

interface NavItem {
  id: string
  label: string
  sublabel: string
  to: string
  icon: React.ReactNode
}

export const AppLayout: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const routerState = useRouterState()
  const currentPath = routerState.location.pathname

  const heroNavItems: NavItem[] = [
    {
      id: 'calendar',
      label: 'Lịch học',
      sublabel: 'Calendar',
      to: '/calendar',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
          />
        </svg>
      )
    },
    {
      id: 'analytics',
      label: 'Thống kê',
      sublabel: 'Analytics',
      to: '/analytics',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
          />
        </svg>
      )
    },
    {
      id: 'students',
      label: 'Học viên',
      sublabel: 'Students',
      to: '/students',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
          />
        </svg>
      )
    },
    {
      id: 'classes',
      label: 'Lớp học',
      sublabel: 'Classes',
      to: '/classes',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5"
          />
        </svg>
      )
    }
  ]

  const secondaryNavItems: NavItem[] = [
    {
      id: 'attendance',
      label: 'Điểm danh',
      sublabel: 'Attendance',
      to: '/attendance',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
          />
        </svg>
      )
    },
    {
      id: 'grades',
      label: 'Bảng điểm',
      sublabel: 'Grades',
      to: '/grades',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
          />
        </svg>
      )
    }
  ]

  const isItemActive = (to: string): boolean => {
    return currentPath === to || (to === '/calendar' && currentPath === '/')
  }

  const handleSignOut = async (): Promise<void> => {
    await signOut()
    navigate({ to: '/auth/sign-in' })
  }

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-white text-foreground">
      {/* 
        Sidebar Container (relative)
        Smoothly animates width between expanded (w-64 = 256px) and collapsed (w-16 = 64px)
      */}
      <aside
        className={`relative h-full shrink-0 border-r border-default-200/80 bg-white transition-all duration-300 ease-in-out select-none ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* ========================================================
            PANEL 1: EXPANDED VIEW (absolute positioned in container)
           ======================================================== */}
        <div
          className={`absolute inset-0 flex w-64 flex-col justify-between p-4 transition-all duration-300 ease-in-out ${
            isCollapsed
              ? '-translate-x-4 opacity-0 pointer-events-none'
              : 'translate-x-0 opacity-100 pointer-events-auto'
          }`}
        >
          {/* Top Section */}
          <div className="flex flex-col gap-5">
            {/* Logo and Collapse Toggle */}
            <div className="flex items-center justify-between px-1 pt-1">
              <span className="font-extrabold text-lg tracking-tight">ClassDesk</span>

              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="flex size-7 items-center justify-center rounded-lg text-default-500 hover:bg-default-100 hover:text-default-900 transition-colors"
                title="Thu gọn thanh điều hướng"
                aria-label="Thu gọn thanh điều hướng"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4"
                >
                  <rect width="18" height="18" x="3" y="3" rx="2" />
                  <path d="M9 3v18" />
                </svg>
              </button>
            </div>

            {/* 2x2 Hero Nav Grid */}
            <div className="grid grid-cols-2 gap-2">
              {heroNavItems.map((item) => {
                const active = isItemActive(item.to)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate({ to: item.to })}
                    className={`flex flex-col items-center justify-center rounded-xl p-3.5 transition-all text-center ${
                      active
                        ? 'bg-default-100/90 text-foreground shadow-xs font-semibold ring-1 ring-default-300/60'
                        : 'bg-default-50/70 text-default-600 hover:bg-default-100/60 hover:text-foreground'
                    }`}
                  >
                    <div className={`mb-1.5 ${active ? 'text-foreground' : 'text-default-500'}`}>
                      {item.icon}
                    </div>
                    <span className="text-xs font-medium leading-tight">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Secondary Nav List */}
            <div className="flex flex-col gap-1 pt-2">
              <span className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-default-400">
                Mở rộng
              </span>
              {secondaryNavItems.map((item) => {
                const active = isItemActive(item.to)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate({ to: item.to })}
                    className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-default-100 text-foreground font-semibold'
                        : 'text-default-600 hover:bg-default-50 hover:text-foreground'
                    }`}
                  >
                    <span className={active ? 'text-foreground' : 'text-default-500'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Bottom Section: User Profile & Sign Out */}
          <div className="border-t border-default-200/70 pt-3">
            <div className="flex items-center justify-between rounded-xl p-2 hover:bg-default-50 transition-colors">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-default-200 font-semibold text-xs text-default-700">
                  {user?.fullName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex flex-col overflow-hidden text-left">
                  <span className="truncate text-xs font-semibold text-foreground">
                    {user?.fullName || 'Người dùng'}
                  </span>
                  <span className="truncate text-[11px] text-default-400">
                    {user?.phone || 'Chưa có SĐT'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg text-default-400 hover:bg-danger-50 hover:text-danger-600 transition-colors"
                title="Đăng xuất"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="size-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================
            PANEL 2: COLLAPSED VIEW (absolute positioned in container)
            Matches the reference screenshot with vertical icon stack!
           ======================================================== */}
        <div
          className={`absolute inset-0 flex w-16 flex-col items-center justify-between py-4 transition-all duration-300 ease-in-out ${
            isCollapsed
              ? 'translate-x-0 opacity-100 pointer-events-auto'
              : '-translate-x-4 opacity-0 pointer-events-none'
          }`}
        >
          {/* Top Section in Collapsed Rail */}
          <div className="flex flex-col items-center gap-4 w-full px-2">
            {/* Toggle button to expand */}
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="flex size-9 items-center justify-center rounded-xl text-default-500 hover:bg-default-100 hover:text-default-900 transition-colors"
              title="Mở rộng thanh điều hướng"
              aria-label="Mở rộng thanh điều hướng"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <rect width="18" height="18" x="3" y="3" rx="2" />
                <path d="M9 3v18" />
              </svg>
            </button>

            {/* Vertical Stack: 4 Hero Nav Items */}
            <div className="flex flex-col items-center gap-1.5 w-full pt-1">
              {heroNavItems.map((item) => {
                const active = isItemActive(item.to)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate({ to: item.to })}
                    title={`${item.label} (${item.sublabel})`}
                    className={`flex size-10 items-center justify-center rounded-xl transition-all ${
                      active
                        ? 'bg-default-100 text-foreground shadow-xs font-semibold ring-1 ring-default-300/60'
                        : 'text-default-500 hover:bg-default-50 hover:text-foreground'
                    }`}
                  >
                    {item.icon}
                  </button>
                )
              })}
            </div>

            {/* Thin divider */}
            <div className="w-8 h-px bg-default-200/80 my-1" />

            {/* Vertical Stack: Secondary Nav Items */}
            <div className="flex flex-col items-center gap-1.5 w-full">
              {secondaryNavItems.map((item) => {
                const active = isItemActive(item.to)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate({ to: item.to })}
                    title={item.label}
                    className={`flex size-10 items-center justify-center rounded-xl transition-all ${
                      active
                        ? 'bg-default-100 text-foreground font-semibold ring-1 ring-default-300/60'
                        : 'text-default-500 hover:bg-default-50 hover:text-foreground'
                    }`}
                  >
                    {item.icon}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Bottom Section in Collapsed Rail */}
          <div className="flex flex-col items-center gap-3 w-full px-2">
            {/* User Avatar Circle */}
            <div
              className="flex size-8 items-center justify-center rounded-full bg-default-200 font-bold text-xs text-default-700 cursor-pointer"
              title={`${user?.fullName} (${user?.phone})`}
            >
              {user?.fullName?.charAt(0).toUpperCase() || 'U'}
            </div>

            {/* Sign Out Button */}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex size-8 items-center justify-center rounded-lg text-default-400 hover:bg-danger-50 hover:text-danger-600 transition-colors"
              title="Đăng xuất"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-white transition-all duration-300">
        <main className="flex-1 overflow-y-auto bg-white p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
