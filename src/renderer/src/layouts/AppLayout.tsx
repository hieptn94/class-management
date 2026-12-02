import React, { useState } from 'react'
import { Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { Button, Input, TextField, Label, ComboBox, ListBox } from '@heroui/react'
import { useAuth } from '../context/AuthContext'
import { useSemester } from '../context/SemesterContext'

interface NavItem {
  id: string
  label: string
  sublabel: string
  to: string
  icon: React.ReactNode
}

export const AppLayout: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const { user, capabilities, signOut } = useAuth()
  const navigate = useNavigate()
  const routerState = useRouterState()
  const currentPath = routerState.location.pathname

  const allHeroNavItems: NavItem[] = [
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

  const heroNavItems = allHeroNavItems
    .filter((item) => {
      if (item.id === 'students') return capabilities.canViewScopedStudents
      return true
    })
    .map((item) => {
      if (capabilities.isAssignmentScoped && item.id === 'classes') {
        return {
          ...item,
          label: 'Học phần',
          sublabel: 'Assigned Classes'
        }
      }
      return item
    })

  const allSecondaryNavItems: NavItem[] = [
    {
      id: 'teachers',
      label: 'Giáo viên',
      sublabel: 'Teachers',
      to: '/teachers',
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
            d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
          />
        </svg>
      )
    },
    {
      id: 'subjects',
      label: 'Học phần',
      sublabel: 'Subjects',
      to: '/subjects',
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
            d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
          />
        </svg>
      )
    },
    {
      id: 'curricula',
      label: 'Đối tượng đào tạo',
      sublabel: 'Curricula',
      to: '/curricula',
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
            d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3"
          />
        </svg>
      )
    },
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

  const secondaryNavItems = allSecondaryNavItems.filter((item) => {
    if (capabilities.isAssignmentScoped) return false
    if (item.id === 'curricula') return capabilities.canViewCurricula
    if (item.id === 'teachers') return capabilities.canManageAcademicEntities
    if (item.id === 'attendance' || item.id === 'grades') return capabilities.canViewGradesAndAttendanceNav
    return true
  })

  const isItemActive = (to: string): boolean => {
    return currentPath === to || (to === '/calendar' && currentPath === '/')
  }

  const {
    semesters,
    selectedSemesterId,
    selectedSemester,
    setSelectedSemesterId,
    createSemester,
    completeSemester,
    reopenSemester,
    deleteSemester
  } = useSemester()
  const [showCreateSemesterModal, setShowCreateSemesterModal] = useState(false)
  const [showManageSemestersModal, setShowManageSemestersModal] = useState(false)
  const [showCompleteConfirmModal, setShowCompleteConfirmModal] = useState(false)
  const [targetCompleteSemester, setTargetCompleteSemester] = useState<any | null>(null)
  const [cascadeClasses, setCascadeClasses] = useState(true)
  const [isProcessingComplete, setIsProcessingComplete] = useState(false)

  const [newSemesterName, setNewSemesterName] = useState('')
  const [newSemesterYear, setNewSemesterYear] = useState('')
  const [newSemesterStatus, setNewSemesterStatus] = useState<
    'active' | 'upcoming' | 'completed' | 'continuous'
  >('active')
  const [createSemesterError, setCreateSemesterError] = useState<string | null>(null)
  const [isSubmittingSemester, setIsSubmittingSemester] = useState(false)

  const handleCreateSemester = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newSemesterName.trim()) {
      setCreateSemesterError('Vui lòng nhập tên khóa học')
      return
    }
    setCreateSemesterError(null)
    setIsSubmittingSemester(true)
    try {
      const res = await createSemester({
        name: newSemesterName.trim(),
        year: newSemesterYear.trim() || undefined,
        status: newSemesterStatus
      })
      if (res.success) {
        setShowCreateSemesterModal(false)
        setNewSemesterName('')
        setNewSemesterYear('')
      } else {
        setCreateSemesterError(res.error || 'Lỗi khi tạo khóa học')
      }
    } finally {
      setIsSubmittingSemester(false)
    }
  }

  const handleOpenCompleteModal = (sem: any): void => {
    setTargetCompleteSemester(sem)
    setCascadeClasses(true)
    setShowCompleteConfirmModal(true)
  }

  const handleConfirmCompleteSemester = async (): Promise<void> => {
    if (!targetCompleteSemester) return
    setIsProcessingComplete(true)
    try {
      const res = await completeSemester(targetCompleteSemester.id, cascadeClasses)
      if (res.success) {
        setShowCompleteConfirmModal(false)
        setTargetCompleteSemester(null)
      } else {
        alert(res.error || 'Có lỗi xảy ra khi hoàn thành khóa học')
      }
    } finally {
      setIsProcessingComplete(false)
    }
  }

  const handleReopenSemester = async (semId: string): Promise<void> => {
    if (confirm('Bạn có chắc muốn kích hoạt lại khóa học này sang trạng thái đang hoạt động?')) {
      const res = await reopenSemester(semId)
      if (!res.success) {
        alert(res.error || 'Có lỗi khi kích hoạt lại khóa học')
      }
    }
  }

  const handleDeleteSemester = async (semId: string, name: string): Promise<void> => {
    if (
      confirm(
        `Bạn có chắc chắn muốn xóa khóa học "${name}"? Thao tác này sẽ xóa các lớp học và dữ liệu gắn liền với khóa này.`
      )
    ) {
      const res = await deleteSemester(semId)
      if (!res.success) {
        alert(res.error || 'Có lỗi khi xóa khóa học')
      }
    }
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
                    className={`flex flex-col items-center justify-center rounded-xl p-3.5 transition-colors duration-200 text-center ${
                      active
                        ? 'bg-[rgba(17,17,0,0.09)] text-foreground shadow-xs font-semibold ring-1 ring-default-300/60'
                        : 'bg-[rgba(17,17,0,0.04)] text-default-600 hover:bg-[rgba(17,17,0,0.09)] hover:text-foreground'
                    }`}
                  >
                    <div className={`mb-1.5 transition-colors duration-200 ${active ? 'text-foreground' : 'text-default-500'}`}>
                      {item.icon}
                    </div>
                    <span className="text-xs font-medium leading-tight">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Secondary Nav List */}
            <div className="flex flex-col gap-1 pt-1">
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
                    className={`flex size-10 items-center justify-center rounded-xl transition-colors duration-200 ${
                      active
                        ? 'bg-[rgba(17,17,0,0.09)] text-foreground shadow-xs font-semibold ring-1 ring-default-300/60'
                        : 'bg-[rgba(17,17,0,0.04)] text-default-500 hover:bg-[rgba(17,17,0,0.09)] hover:text-foreground'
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
        {/* Top bar with Semester Switcher */}
        <header className="h-14 border-b border-default-200/60 bg-white/80 backdrop-blur-md px-6 md:px-8 flex items-center justify-between z-10 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-default-500 uppercase tracking-wider flex items-center gap-1.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-4 text-default-400"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                />
              </svg>
              Khóa học:
            </span>

            <div className="w-[200px]">
              <ComboBox
                fullWidth
                aria-label="Chọn khóa học"
                selectedKey={selectedSemesterId}
                onSelectionChange={(key) => setSelectedSemesterId(key ? String(key) : 'all')}
              >
                <ComboBox.InputGroup>
                  <Input />
                  <ComboBox.Trigger />
                </ComboBox.InputGroup>
                <ComboBox.Popover>
                  <ListBox>
                    <ListBox.Item key="all" id="all" textValue="Tất cả khóa học">
                      <span className="text-xs font-semibold">Tất cả khóa học</span>
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                    {semesters.map((s) => (
                      <ListBox.Item
                        key={s.id}
                        id={s.id}
                        textValue={`${s.name} ${s.year ? `(${s.year})` : ''}`}
                      >
                        <div className="flex flex-col text-xs">
                          <span className="font-semibold">{s.name} {s.year ? `(${s.year})` : ''}</span>
                          <span className="text-[10px] text-neutral-500">
                            {s.status === 'active'
                              ? 'Đang hoạt động'
                              : s.status === 'upcoming'
                                ? 'Sắp mở'
                                : s.status === 'continuous'
                                  ? 'Liên tục'
                                  : 'Đã kết thúc'}
                          </span>
                        </div>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </ComboBox.Popover>
              </ComboBox>
            </div>

            {capabilities.canManageAcademicEntities && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-lg h-8 px-2.5 text-xs text-default-600 hover:text-foreground"
                  onPress={() => setShowCreateSemesterModal(true)}
                >
                  + Tạo khóa mới
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-lg h-8 px-2 text-xs text-default-600 hover:text-foreground"
                  onPress={() => setShowManageSemestersModal(true)}
                  title="Quản lý danh sách khóa học"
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
                      d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
                    />
                  </svg>
                  <span>Quản lý</span>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {selectedSemester && (
              <>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-default-100 text-default-700">
                  {selectedSemester.status === 'active'
                    ? 'Đang mở'
                    : selectedSemester.status === 'upcoming'
                      ? 'Sắp diễn ra'
                      : selectedSemester.status === 'continuous'
                        ? 'Tuyển sinh liên tục'
                        : 'Đã đóng'}
                </span>

                {capabilities.canManageAcademicEntities && (
                  selectedSemester.status !== 'completed' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs px-2.5 rounded-full border-success-300 text-success-700 hover:bg-success-50 transition-colors"
                      onPress={() => handleOpenCompleteModal(selectedSemester)}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="size-3.5"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Hoàn thành khóa
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs px-2.5 rounded-full border-default-300 text-default-600 hover:bg-default-100 transition-colors"
                      onPress={() => handleReopenSemester(selectedSemester.id)}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="size-3.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                        />
                      </svg>
                      Kích hoạt lại
                    </Button>
                  )
                )}
              </>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-white p-6 md:p-8">
          <Outlet />
        </main>

        {/* Modal: Create Flexible Semester */}
        {showCreateSemesterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-default-200">
              <h3 className="text-lg font-bold text-foreground">Tạo Khóa Học Linh Hoạt</h3>
              <p className="text-xs text-default-500 mb-4">
                Khóa học có thể độc lập hoặc theo năm, ví dụ: "Khóa 1", "Khóa Hè 2025", "Lớp K01".
              </p>

              <form onSubmit={handleCreateSemester} className="flex flex-col gap-4">
                <TextField isRequired fullWidth name="semesterName">
                  <Label>Tên khóa học</Label>
                  <Input
                    value={newSemesterName}
                    onChange={(e) => setNewSemesterName(e.target.value)}
                    autoFocus
                  />
                </TextField>

                <TextField fullWidth name="semesterYear">
                  <Label>Năm học / Niên khóa (tuỳ chọn)</Label>
                  <Input
                    value={newSemesterYear}
                    onChange={(e) => setNewSemesterYear(e.target.value)}
                  />
                </TextField>

                <div className="flex flex-col gap-1.5">
                  <Label>Trạng thái</Label>
                  <select
                    className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    value={newSemesterStatus}
                    onChange={(e) => setNewSemesterStatus(e.target.value as any)}
                  >
                    <option value="active">Đang mở (Active)</option>
                    <option value="upcoming">Sắp mở (Upcoming)</option>
                    <option value="continuous">Tuyển sinh liên tục (Continuous)</option>
                    <option value="completed">Đã kết thúc (Completed)</option>
                  </select>
                </div>

                {createSemesterError && (
                  <p className="text-xs text-danger-600 font-medium">{createSemesterError}</p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onPress={() => setShowCreateSemesterModal(false)}
                  >
                    Hủy
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    type="submit"
                    className="rounded-full px-5 bg-black text-white hover:bg-neutral-800"
                    isPending={isSubmittingSemester}
                  >
                    Tạo khóa học
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Confirm Complete Semester */}
        {showCompleteConfirmModal && targetCompleteSemester && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-default-200 animate-in fade-in zoom-in duration-150">
              <div className="flex items-center gap-3 text-warning-600 mb-3">
                <div className="size-10 rounded-full bg-warning-50 flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="size-6 text-warning-600"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">Hoàn Thành Khóa Học</h3>
                  <p className="text-xs text-default-500">
                    Xác nhận kết thúc chu kỳ đào tạo của khóa học
                  </p>
                </div>
              </div>

              <div className="bg-default-50 rounded-2xl p-4 border border-default-200/60 mb-4 flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-default-500">Khóa học:</span>
                  <span className="font-semibold text-foreground">
                    {targetCompleteSemester.name}
                  </span>
                </div>
                {targetCompleteSemester.year && (
                  <div className="flex justify-between">
                    <span className="text-default-500">Niên khóa:</span>
                    <span className="text-default-700">{targetCompleteSemester.year}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-default-500">Trạng thái hiện tại:</span>
                  <span className="text-default-700 font-medium">
                    {targetCompleteSemester.status === 'active'
                      ? 'Đang hoạt động'
                      : targetCompleteSemester.status === 'upcoming'
                        ? 'Sắp mở'
                        : targetCompleteSemester.status === 'continuous'
                          ? 'Tuyển sinh liên tục'
                          : 'Đã kết thúc'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-default-600 mb-4 leading-relaxed">
                Khóa học sẽ được đánh dấu là <strong>Đã kết thúc</strong>. Bạn vẫn có thể tra cứu
                lại toàn bộ lịch sử điểm danh, kế hoạch giảng dạy và báo cáo thống kê bất kỳ lúc
                nào.
              </p>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-default-200 bg-white hover:bg-default-50/50 cursor-pointer mb-5">
                <input
                  type="checkbox"
                  checked={cascadeClasses}
                  onChange={(e) => setCascadeClasses(e.target.checked)}
                  className="mt-0.5 rounded border-default-300 text-black focus:ring-black"
                />
                <div className="flex flex-col text-xs">
                  <span className="font-medium text-foreground">
                    Đồng thời hoàn thành các Lớp học thuộc khóa này
                  </span>
                  <span className="text-[11px] text-default-500">
                    Tất cả các lớp học triển khai đang mở trong khóa sẽ được chuyển sang trạng thái
                    "Hoàn thành".
                  </span>
                </div>
              </label>

              <div className="flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowCompleteConfirmModal(false)}
                  isDisabled={isProcessingComplete}
                >
                  Hủy bỏ
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  className="rounded-full px-5 bg-black text-white hover:bg-neutral-800"
                  onPress={handleConfirmCompleteSemester}
                  isPending={isProcessingComplete}
                >
                  Xác nhận hoàn thành
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Manage Semesters List */}
        {showManageSemestersModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl border border-default-200 flex flex-col max-h-[85vh]">
              <div className="flex items-center justify-between pb-3 border-b border-default-100">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Danh Sách Khóa Học</h3>
                  <p className="text-xs text-default-500">
                    Quản lý toàn bộ các khóa học / kỳ đào tạo trong hệ thống
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  className="rounded-full bg-black text-white hover:bg-neutral-800 text-xs"
                  onPress={() => {
                    setShowManageSemestersModal(false)
                    setShowCreateSemesterModal(true)
                  }}
                >
                  + Tạo khóa mới
                </Button>
              </div>

              <div className="overflow-y-auto my-4 flex-1">
                <table className="w-full text-left text-xs">
                  <thead className="bg-default-50/70 border-b border-default-200/70 text-default-500 uppercase tracking-wider font-semibold sticky top-0 bg-white">
                    <tr>
                      <th className="px-4 py-3 w-12">STT</th>
                      <th className="px-4 py-3">Tên khóa học</th>
                      <th className="px-4 py-3">Niên khóa</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-default-100">
                    {semesters.map((sem, idx) => (
                      <tr key={sem.id} className="hover:bg-default-50/60 transition-colors">
                        <td className="px-4 py-3 font-mono text-default-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-foreground text-xs">{sem.name}</span>
                        </td>
                        <td className="px-4 py-3 text-default-600">{sem.year || '—'}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              sem.status === 'active'
                                ? 'bg-success-50 text-success-700'
                                : sem.status === 'upcoming'
                                  ? 'bg-warning-50 text-warning-700'
                                  : sem.status === 'continuous'
                                    ? 'bg-primary-50 text-primary-700'
                                    : 'bg-default-100 text-default-600'
                            }`}
                          >
                            {sem.status === 'active'
                              ? 'Đang mở'
                              : sem.status === 'upcoming'
                                ? 'Sắp mở'
                                : sem.status === 'continuous'
                                  ? 'Liên tục'
                                  : 'Đã đóng'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {sem.status !== 'completed' ? (
                              <button
                                type="button"
                                title="Đánh dấu hoàn thành khóa"
                                onClick={() => handleOpenCompleteModal(sem)}
                                className="px-2 py-1 text-[11px] font-medium rounded-lg text-success-700 bg-success-50 hover:bg-success-100 transition-colors"
                              >
                                Hoàn thành
                              </button>
                            ) : (
                              <button
                                type="button"
                                title="Kích hoạt lại khóa"
                                onClick={() => handleReopenSemester(sem.id)}
                                className="px-2 py-1 text-[11px] font-medium rounded-lg text-default-700 bg-default-100 hover:bg-default-200 transition-colors"
                              >
                                Kích hoạt lại
                              </button>
                            )}
                            <button
                              type="button"
                              title="Xóa khóa học"
                              onClick={() => handleDeleteSemester(sem.id, sem.name)}
                              className="size-7 flex items-center justify-center rounded-lg text-default-400 hover:text-danger-600 hover:bg-danger-50 transition-colors"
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
                                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-3 border-t border-default-100">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full px-5"
                  onPress={() => setShowManageSemestersModal(false)}
                >
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
