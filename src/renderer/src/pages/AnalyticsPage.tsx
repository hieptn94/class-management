import React, { useState, useEffect, useMemo } from 'react'
import { Card, Button, Input, Label, ComboBox, ListBox } from '@heroui/react'
import { useAuth } from '../context/AuthContext'
import { useSemester } from '../context/SemesterContext'
import {
  TeachingWorkloadResult,
  TeachingWorkloadSummary,
  WorkloadTypeDetail,
  SubjectWorkloadItem,
  ClassItem
} from '../../../../preload'

function getMonthRange(): { startDate: string; endDate: string } {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate()
  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${String(lastDay).padStart(2, '0')}`
  }
}

function getWeekRange(): { startDate: string; endDate: string } {
  const now = new Date()
  const day = now.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const format = (d: Date): string => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const dt = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${dt}`
  }

  return {
    startDate: format(monday),
    endDate: format(sunday)
  }
}

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth()
  const { semesters, selectedSemesterId, setSelectedSemesterId } = useSemester()

  // Filters
  const [classesList, setClassesList] = useState<ClassItem[]>([])
  const [selectedClassId, setSelectedClassId] = useState<string>('all')
  const [timeFilter, setTimeFilter] = useState<'all' | 'month' | 'week' | 'custom'>('all')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'scheduled'>('all')
  const [subjectSearch, setSubjectSearch] = useState<string>('')

  // Workload Data State
  const [workloadData, setWorkloadData] = useState<TeachingWorkloadResult | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Fetch classes when semester changes
  useEffect(() => {
    const fetchClasses = async (): Promise<void> => {
      try {
        const semFilter = selectedSemesterId === 'all' ? undefined : selectedSemesterId
        const res = await window.api.classes.list({ semesterId: semFilter })
        if (res.success && res.classes) {
          setClassesList(res.classes)
        }
      } catch (err) {
        console.error('Lỗi tải danh sách lớp học:', err)
      }
    }
    fetchClasses()
  }, [selectedSemesterId])

  // Fetch workload data
  const fetchWorkload = async (): Promise<void> => {
    setIsLoading(true)
    try {
      let startDate: string | undefined
      let endDate: string | undefined

      if (timeFilter === 'month') {
        const range = getMonthRange()
        startDate = range.startDate
        endDate = range.endDate
      } else if (timeFilter === 'week') {
        const range = getWeekRange()
        startDate = range.startDate
        endDate = range.endDate
      } else if (timeFilter === 'custom') {
        startDate = customStartDate || undefined
        endDate = customEndDate || undefined
      }

      const res = await window.api.analytics.getTeachingWorkload({
        teacherId: user?.profileId || user?.id,
        semesterId: selectedSemesterId === 'all' ? undefined : selectedSemesterId,
        classId: selectedClassId === 'all' ? undefined : selectedClassId,
        status: statusFilter,
        startDate,
        endDate
      })

      if (res.success) {
        setWorkloadData(res)
      } else {
        console.error('Lỗi tính toán khối lượng giảng dạy:', res.error)
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu thống kê:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchWorkload()
  }, [
    user?.id,
    user?.profileId,
    selectedSemesterId,
    selectedClassId,
    timeFilter,
    customStartDate,
    customEndDate,
    statusFilter
  ])

  const summary: TeachingWorkloadSummary = workloadData?.summary || {
    totalSessions: 0,
    completedSessions: 0,
    scheduledSessions: 0,
    totalRawMinutes: 0,
    totalRawHours: 0,
    totalPeriods: 0,
    totalConvertedHours: 0,
    totalConvertedPeriods: 0,
    averageMultiplier: 1.0,
    nonStandardCount: 0
  }

  const breakdown: {
    theory: WorkloadTypeDetail
    practice: WorkloadTypeDetail
    exam: WorkloadTypeDetail
  } = workloadData?.breakdown || {
    theory: {
      count: 0,
      rawMinutes: 0,
      rawHours: 0,
      periods: 0,
      convertedHours: 0,
      convertedPeriods: 0,
      dayMinutes: 0,
      nightMinutes: 0,
      dayHours: 0,
      nightHours: 0,
      dayPeriods: 0,
      nightPeriods: 0,
      percentage: 0
    },
    practice: {
      count: 0,
      rawMinutes: 0,
      rawHours: 0,
      periods: 0,
      convertedHours: 0,
      convertedPeriods: 0,
      dayMinutes: 0,
      nightMinutes: 0,
      dayHours: 0,
      nightHours: 0,
      dayPeriods: 0,
      nightPeriods: 0,
      percentage: 0
    },
    exam: {
      count: 0,
      rawMinutes: 0,
      rawHours: 0,
      periods: 0,
      convertedHours: 0,
      convertedPeriods: 0,
      dayMinutes: 0,
      nightMinutes: 0,
      dayHours: 0,
      nightHours: 0,
      dayPeriods: 0,
      nightPeriods: 0,
      percentage: 0
    }
  }

  const filteredSubjects = useMemo((): SubjectWorkloadItem[] => {
    if (!workloadData?.subjects) return []
    if (!subjectSearch.trim()) return workloadData.subjects
    const q = subjectSearch.toLowerCase().trim()
    return workloadData.subjects.filter(
      (s) => s.subjectName.toLowerCase().includes(q) || s.subjectCode.toLowerCase().includes(q)
    )
  }, [workloadData?.subjects, subjectSearch])

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shadow-xs">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M3 3v18h18" />
                <path d="M18 17V9" />
                <path d="M13 17V5" />
                <path d="M8 17v-3" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Thống kê Giảng dạy
              </h1>
              <p className="text-xs text-default-500 mt-0.5">
                Tổng hợp số giờ, số tiết quy chuẩn (45 phút/tiết) và khối lượng công việc giảng dạy
              </p>
            </div>
          </div>
        </div>

        {/* Current Account Scope Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl border border-default-200/80 bg-default-50/60 shadow-xs backdrop-blur-xs">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-blue-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'GV'}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-foreground">
                  {user?.fullName || 'Giảng viên Hiện tại'}
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                  Tài khoản hiện tại
                </span>
              </div>
              <span className="text-[11px] text-default-400 font-mono">
                {user?.phone ? user.phone : 'ID: ' + (user?.id?.slice(0, 8) || 'N/A')}
              </span>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            className="rounded-xl border-default-200 h-9"
            onPress={fetchWorkload}
            isDisabled={isLoading}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`w-4 h-4 mr-1 ${isLoading ? 'animate-spin' : ''}`}
            >
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 21h5v-5" />
            </svg>
            Làm mới
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-4 rounded-3xl border border-default-200/70 bg-white dark:bg-default-100/40 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {/* Semester Selector */}
          <ComboBox
            fullWidth
            selectedKey={selectedSemesterId}
            onSelectionChange={(key) => setSelectedSemesterId(key ? String(key) : 'all')}
          >
            <Label className="text-xs font-semibold text-default-600 mb-1.5">Khóa học</Label>
            <ComboBox.InputGroup className="rounded-xl border-default-200 h-10">
              <Input aria-label="Chọn khóa học" />
              <ComboBox.Trigger />
            </ComboBox.InputGroup>
            <ComboBox.Popover>
              <ListBox>
                <ListBox.Item id="all" textValue="Tất cả khóa học">
                  <span className="text-xs font-semibold">Tất cả khóa học</span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
                {semesters.map((s) => (
                  <ListBox.Item
                    key={s.id}
                    id={s.id}
                    textValue={`${s.name} ${s.year ? `(${s.year})` : ''}`}
                  >
                    <span className="text-xs font-medium">
                      {s.name} {s.year ? `(${s.year})` : ''}
                    </span>
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </ComboBox.Popover>
          </ComboBox>

          {/* Class Selector */}
          <ComboBox
            fullWidth
            selectedKey={selectedClassId}
            onSelectionChange={(key) => setSelectedClassId(key ? String(key) : 'all')}
          >
            <Label className="text-xs font-semibold text-default-600 mb-1.5">Lớp học</Label>
            <ComboBox.InputGroup className="rounded-xl border-default-200 h-10">
              <Input aria-label="Chọn lớp học" />
              <ComboBox.Trigger />
            </ComboBox.InputGroup>
            <ComboBox.Popover>
              <ListBox>
                <ListBox.Item id="all" textValue="Tất cả các lớp">
                  <span className="text-xs font-semibold">Tất cả các lớp</span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
                {classesList.map((c) => (
                  <ListBox.Item key={c.id} id={c.id} textValue={`${c.code} - ${c.name}`}>
                    <span className="text-xs font-medium">
                      {c.code} - {c.name}
                    </span>
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </ComboBox.Popover>
          </ComboBox>

          {/* Time Range Filter (Segmented Control) */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-default-600">Khoảng thời gian</label>
            <div className="flex p-1 rounded-xl bg-default-100 border border-default-200/60 h-10 items-center">
              <button
                type="button"
                onClick={() => setTimeFilter('all')}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  timeFilter === 'all'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setTimeFilter('month')}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  timeFilter === 'month'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Tháng này
              </button>
              <button
                type="button"
                onClick={() => setTimeFilter('week')}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  timeFilter === 'week'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Tuần này
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeFilter('custom')
                  if (!customStartDate && !customEndDate) {
                    const range = getMonthRange()
                    setCustomStartDate(range.startDate)
                    setCustomEndDate(range.endDate)
                  }
                }}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  timeFilter === 'custom'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Tùy chọn
              </button>
            </div>
          </div>

          {/* Status Filter (Segmented Control) */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-default-600">Trạng thái ca dạy</label>
            <div className="flex p-1 rounded-xl bg-default-100 border border-default-200/60 h-10 items-center">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === 'all'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('completed')}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === 'completed'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Đã dạy
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('scheduled')}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === 'scheduled'
                    ? 'bg-primary text-white font-bold shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
              >
                Dự kiến
              </button>
            </div>
          </div>
        </div>

        {/* Custom Date Range Picker Row */}
        {timeFilter === 'custom' && (
          <div className="mt-4 pt-3.5 border-t border-default-100 flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-default-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4 text-primary"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>Khoảng thời gian tùy chọn:</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-default-200 bg-default-50/70 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                  <span className="text-[11px] font-medium text-default-500">Từ:</span>
                  <input
                    type="date"
                    aria-label="Từ ngày"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="text-xs font-semibold text-foreground bg-transparent outline-none cursor-pointer"
                  />
                </div>

                <span className="text-default-400 text-xs">→</span>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-default-200 bg-default-50/70 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                  <span className="text-[11px] font-medium text-default-500">Đến:</span>
                  <input
                    type="date"
                    aria-label="Đến ngày"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="text-xs font-semibold text-foreground bg-transparent outline-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setCustomStartDate('')
                  setCustomEndDate('')
                }}
                className="text-[11px] font-semibold text-default-500 hover:text-danger flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-default-100 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                Xóa khoảng ngày
              </button>
            )}
          </div>
        )}
      </Card>

      {/* Non-standard Session Notice if any */}
      {summary.nonStandardCount > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 flex-shrink-0"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>
              Phát hiện <strong>{summary.nonStandardCount} ca học</strong> có thời lượng không chia
              hết cho 45 phút chuẩn (1 tiết = 45m). Hệ thống vẫn quy đổi tương ứng theo tỷ lệ thực
              tế.
            </span>
          </div>
        </div>
      )}

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Converted Hours & Periods */}
        <Card className="p-5 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-50/50 via-white to-white dark:from-emerald-950/20 dark:to-default-100/40 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Tổng giờ quy đổi
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground tracking-tight">
              {summary.totalConvertedHours}
            </span>
            <span className="text-sm font-semibold text-default-500">giờ</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between pt-2.5 border-t border-emerald-500/15">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {summary.totalConvertedPeriods} tiết quy chuẩn
            </span>
            <span className="text-[11px] text-default-400">1 tiết = 45 phút</span>
          </div>
        </Card>

        {/* Card 2: Actual Raw Hours & Periods */}
        <Card className="p-5 rounded-3xl border border-blue-500/30 bg-gradient-to-br from-blue-50/50 via-white to-white dark:from-blue-950/20 dark:to-default-100/40 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Giờ dạy thực tế
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <path d="M12 2v20" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground tracking-tight">
              {summary.totalRawHours}
            </span>
            <span className="text-sm font-semibold text-default-500">giờ</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between pt-2.5 border-t border-blue-500/15">
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              {summary.totalPeriods} tiết thực dạy
            </span>
            <span className="text-[11px] text-default-400">{summary.totalRawMinutes} phút</span>
          </div>
        </Card>

        {/* Card 3: Total Sessions */}
        <Card className="p-5 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-50/50 via-white to-white dark:from-indigo-950/20 dark:to-default-100/40 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              Tổng số ca dạy
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground tracking-tight">
              {summary.totalSessions}
            </span>
            <span className="text-sm font-semibold text-default-500">ca học</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between pt-2.5 border-t border-indigo-500/15">
            <span className="text-xs font-medium text-emerald-600">
              {summary.completedSessions} đã hoàn thành
            </span>
            <span className="text-xs font-medium text-default-400">
              {summary.scheduledSessions} dự kiến
            </span>
          </div>
        </Card>

        {/* Card 4: Average Multiplier */}
        <Card className="p-5 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-50/50 via-white to-white dark:from-amber-950/20 dark:to-default-100/40 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Hệ số quy đổi TB
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <path d="M12 2v4" />
                <path d="m4.93 4.93 2.83 2.83" />
                <path d="M2 12h4" />
                <path d="m4.93 19.07 2.83-2.83" />
                <path d="M12 18v4" />
                <path d="m19.07 19.07-2.83-2.83" />
                <path d="M18 12h4" />
                <path d="m19.07 4.93-2.83 2.83" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground tracking-tight">
              {summary.averageMultiplier}x
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400">
              {summary.averageMultiplier >= 1.2
                ? 'Nhiều thực hành/đêm'
                : summary.averageMultiplier >= 1.0
                  ? 'Cân bằng chuẩn'
                  : 'Nhiều kiểm tra'}
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between pt-2.5 border-t border-amber-500/15">
            <span className="text-xs text-default-500">Giờ quy đổi / Giờ thực</span>
            <span className="text-[11px] font-semibold text-amber-600">
              {summary.totalRawHours > 0
                ? `${Math.round((summary.totalConvertedHours / summary.totalRawHours) * 100)}%`
                : '100%'}
            </span>
          </div>
        </Card>
      </div>

      {/* Stacked Distribution Ratio Bar */}
      <Card className="p-5 rounded-3xl border border-default-200/70 bg-white dark:bg-default-100/40 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Cơ cấu Khối lượng theo Hình thức Đào tạo
            </h3>
            <p className="text-xs text-default-500">
              Tỷ trọng giờ quy đổi giữa Lý thuyết (Concept), Thực hành (Practice), Kiểm tra (Exam)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span>Lý thuyết ({breakdown.theory.percentage}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Thực hành ({breakdown.practice.percentage}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Kiểm tra ({breakdown.exam.percentage}%)</span>
            </div>
          </div>
        </div>

        {/* Multi-segment Progress Bar */}
        <div className="w-full h-4 rounded-full bg-default-100 overflow-hidden flex p-0.5 gap-0.5 border border-default-200/50">
          <div
            style={{ width: `${breakdown.theory.percentage}%` }}
            className="h-full bg-blue-500 rounded-l-full transition-all duration-500"
            title={`Lý thuyết: ${breakdown.theory.convertedHours}h (${breakdown.theory.percentage}%)`}
          />
          <div
            style={{ width: `${breakdown.practice.percentage}%` }}
            className="h-full bg-emerald-500 transition-all duration-500"
            title={`Thực hành: ${breakdown.practice.convertedHours}h (${breakdown.practice.percentage}%)`}
          />
          <div
            style={{ width: `${breakdown.exam.percentage}%` }}
            className="h-full bg-amber-500 rounded-r-full transition-all duration-500"
            title={`Kiểm tra: ${breakdown.exam.convertedHours}h (${breakdown.exam.percentage}%)`}
          />
        </div>
      </Card>

      {/* 3 Type Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Theory Card */}
        <Card className="p-5 rounded-3xl border border-blue-200/80 dark:border-blue-900/40 bg-white dark:bg-default-100/40 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold text-xs">
                  📘
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">Lý thuyết</h4>
                  <span className="text-[11px] text-default-400">Concept</span>
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600">
                {breakdown.theory.count} ca
              </span>
            </div>

            {/* Formula badge */}
            <div className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 mb-4 text-[11px] text-blue-700 dark:text-blue-300 flex items-center justify-between">
              <span>Hệ số áp dụng:</span>
              <span className="font-semibold">Ngày 1.0x • Đêm 1.2x</span>
            </div>

            {/* Day / Night Breakdown */}
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500 flex items-center gap-1.5">
                  <span>☀️ Ban ngày</span>
                  <span className="text-[10px] text-default-400">(x1.0)</span>
                </span>
                <span className="font-semibold text-foreground">
                  {breakdown.theory.dayHours}h{' '}
                  <span className="text-default-400">({breakdown.theory.dayPeriods} tiết)</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500 flex items-center gap-1.5">
                  <span>🌙 Ban đêm (≥18h)</span>
                  <span className="text-[10px] text-default-400">(x1.2)</span>
                </span>
                <span className="font-semibold text-foreground">
                  {breakdown.theory.nightHours}h{' '}
                  <span className="text-default-400">({breakdown.theory.nightPeriods} tiết)</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500">Tổng giờ thực dạy</span>
                <span className="font-semibold text-foreground">
                  {breakdown.theory.rawHours}h{' '}
                  <span className="text-default-400">({breakdown.theory.periods} tiết)</span>
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-default-200/60 flex items-center justify-between">
            <span className="text-xs font-bold text-default-600">Tổng quy đổi:</span>
            <div className="text-right">
              <span className="text-lg font-extrabold text-blue-600">
                {breakdown.theory.convertedHours}h
              </span>
              <span className="text-xs font-medium text-default-400 ml-1">
                ({breakdown.theory.convertedPeriods} tiết)
              </span>
            </div>
          </div>
        </Card>

        {/* Practice Card */}
        <Card className="p-5 rounded-3xl border border-emerald-200/80 dark:border-emerald-900/40 bg-white dark:bg-default-100/40 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-xs">
                  🛠
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">Thực hành</h4>
                  <span className="text-[11px] text-default-400">Practice</span>
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                {breakdown.practice.count} ca
              </span>
            </div>

            {/* Formula badge */}
            <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 mb-4 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
              <span>Hệ số áp dụng:</span>
              <span className="font-semibold">Ngày 1.2x • Đêm 1.5x</span>
            </div>

            {/* Day / Night Breakdown */}
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500 flex items-center gap-1.5">
                  <span>☀️ Ban ngày</span>
                  <span className="text-[10px] text-default-400">(x1.2)</span>
                </span>
                <span className="font-semibold text-foreground">
                  {breakdown.practice.dayHours}h{' '}
                  <span className="text-default-400">({breakdown.practice.dayPeriods} tiết)</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500 flex items-center gap-1.5">
                  <span>🌙 Ban đêm (≥18h)</span>
                  <span className="text-[10px] text-default-400">(x1.5)</span>
                </span>
                <span className="font-semibold text-foreground">
                  {breakdown.practice.nightHours}h{' '}
                  <span className="text-default-400">({breakdown.practice.nightPeriods} tiết)</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500">Tổng giờ thực dạy</span>
                <span className="font-semibold text-foreground">
                  {breakdown.practice.rawHours}h{' '}
                  <span className="text-default-400">({breakdown.practice.periods} tiết)</span>
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-default-200/60 flex items-center justify-between">
            <span className="text-xs font-bold text-default-600">Tổng quy đổi:</span>
            <div className="text-right">
              <span className="text-lg font-extrabold text-emerald-600">
                {breakdown.practice.convertedHours}h
              </span>
              <span className="text-xs font-medium text-default-400 ml-1">
                ({breakdown.practice.convertedPeriods} tiết)
              </span>
            </div>
          </div>
        </Card>

        {/* Exam Card */}
        <Card className="p-5 rounded-3xl border border-amber-200/80 dark:border-amber-900/40 bg-white dark:bg-default-100/40 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-xs">
                  📝
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">Kiểm tra</h4>
                  <span className="text-[11px] text-default-400">Exam / Example</span>
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600">
                {breakdown.exam.count} ca
              </span>
            </div>

            {/* Formula badge */}
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 mb-4 text-[11px] text-amber-700 dark:text-amber-300 flex items-center justify-between">
              <span>Hệ số áp dụng:</span>
              <span className="font-semibold">Định mức 0.3x</span>
            </div>

            {/* Day / Night Breakdown */}
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500">Tổng ca kiểm tra</span>
                <span className="font-semibold text-foreground">{breakdown.exam.count} ca</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500">Thời gian thực tế</span>
                <span className="font-semibold text-foreground">
                  {breakdown.exam.rawHours}h{' '}
                  <span className="text-default-400">({breakdown.exam.periods} tiết)</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-default-100">
                <span className="text-default-500">Đơn giá quy đổi</span>
                <span className="font-semibold text-foreground">0.3 x Số giờ</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-default-200/60 flex items-center justify-between">
            <span className="text-xs font-bold text-default-600">Tổng quy đổi:</span>
            <div className="text-right">
              <span className="text-lg font-extrabold text-amber-600">
                {breakdown.exam.convertedHours}h
              </span>
              <span className="text-xs font-medium text-default-400 ml-1">
                ({breakdown.exam.convertedPeriods} tiết)
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Detailed Subject Workload Table */}
      <Card className="rounded-3xl border border-default-200/70 bg-white dark:bg-default-100/40 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-default-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-foreground">Chi tiết Khối lượng theo Học phần</h3>
            <p className="text-xs text-default-500">
              Bảng kê số giờ dạy thực tế, số tiết và giờ quy chuẩn tương ứng từng học phần
            </p>
          </div>

          {/* Search box */}
          <div className="w-full sm:w-64">
            <Input
              aria-label="Tìm học phần"
              className="rounded-xl border-default-200 h-9 text-xs"
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-default-100 bg-default-50/60 text-default-500 font-semibold">
                <th className="py-3 px-4">Học phần & Đối tượng</th>
                <th className="py-3 px-4 text-center">Số ca</th>
                <th className="py-3 px-4 text-right">Giờ thực tế</th>
                <th className="py-3 px-4 text-right">Số tiết thực</th>
                <th className="py-3 px-4 text-right text-blue-600">QĐ Lý thuyết</th>
                <th className="py-3 px-4 text-right text-emerald-600">QĐ Thực hành</th>
                <th className="py-3 px-4 text-right text-amber-600">QĐ Kiểm tra</th>
                <th className="py-3 px-4 text-right font-bold text-foreground">Tổng giờ quy đổi</th>
                <th className="py-3 px-4 text-right font-bold text-foreground">Tiết quy chuẩn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-default-100">
              {filteredSubjects.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-default-400">
                    Không tìm thấy dữ liệu ca dạy nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredSubjects.map((s) => (
                  <tr key={s.subjectId} className="hover:bg-default-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: s.subjectColor }}
                        />
                        <div>
                          <div className="font-bold text-foreground">{s.subjectName}</div>
                          <div className="text-[11px] font-mono text-default-400">
                            {s.subjectCode}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-lg bg-default-100 text-default-700 font-medium text-[11px]">
                        {s.sessionCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-foreground">
                      {s.rawHours}h
                    </td>
                    <td className="py-3.5 px-4 text-right text-default-500">{s.periods}</td>
                    <td className="py-3.5 px-4 text-right font-medium text-blue-600">
                      {s.theoryConvertedHours > 0 ? `${s.theoryConvertedHours}h` : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-emerald-600">
                      {s.practiceConvertedHours > 0 ? `${s.practiceConvertedHours}h` : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-amber-600">
                      {s.examConvertedHours > 0 ? `${s.examConvertedHours}h` : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-foreground text-sm">
                      {s.convertedHours}h
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                      {s.convertedPeriods}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredSubjects.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-default-200 bg-default-50/80 font-bold text-foreground">
                  <td className="py-3.5 px-4">Tổng cộng ({filteredSubjects.length} môn)</td>
                  <td className="py-3.5 px-4 text-center">
                    {filteredSubjects.reduce((acc, s) => acc + s.sessionCount, 0)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {Math.round(filteredSubjects.reduce((acc, s) => acc + s.rawHours, 0) * 10) / 10}
                    h
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {Math.round(filteredSubjects.reduce((acc, s) => acc + s.periods, 0) * 10) / 10}
                  </td>
                  <td className="py-3.5 px-4 text-right text-blue-600">
                    {Math.round(
                      filteredSubjects.reduce((acc, s) => acc + s.theoryConvertedHours, 0) * 10
                    ) / 10}
                    h
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-600">
                    {Math.round(
                      filteredSubjects.reduce((acc, s) => acc + s.practiceConvertedHours, 0) * 10
                    ) / 10}
                    h
                  </td>
                  <td className="py-3.5 px-4 text-right text-amber-600">
                    {Math.round(
                      filteredSubjects.reduce((acc, s) => acc + s.examConvertedHours, 0) * 10
                    ) / 10}
                    h
                  </td>
                  <td className="py-3.5 px-4 text-right text-sm">
                    {Math.round(
                      filteredSubjects.reduce((acc, s) => acc + s.convertedHours, 0) * 10
                    ) / 10}
                    h
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-600">
                    {Math.round(
                      filteredSubjects.reduce((acc, s) => acc + s.convertedPeriods, 0) * 10
                    ) / 10}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>

      {/* Standard Period & Formula Reference Card */}
      <Card className="p-5 rounded-3xl border border-default-200/70 bg-default-50/60 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-default-200 text-default-700 flex items-center justify-center flex-shrink-0 mt-0.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </div>
          <div className="space-y-1.5 text-xs text-default-600">
            <div className="font-bold text-foreground text-sm">
              Quy chuẩn Tính toán Giờ & Tiết Giảng dạy
            </div>
            <ul className="list-disc list-inside space-y-1 text-default-500">
              <li>
                <strong>Đơn vị cơ sở:</strong> 1 tiết học tiêu chuẩn = <strong>45 phút</strong> =
                0.75 giờ. Số tiết = Thời lượng (phút) / 45.
              </li>
              <li>
                <strong>Khung giờ ban đêm:</strong> Các ca học bắt đầu từ <strong>18:00</strong> trở
                đi được tính theo biểu hệ số ban đêm.
              </li>
              <li>
                <strong>Hệ số quy đổi hiện hành:</strong>
                <span className="inline-block ml-1">
                  Lý thuyết ngày <strong>1.0x</strong>, đêm <strong>1.2x</strong>; Thực hành ngày{' '}
                  <strong>1.2x</strong>, đêm <strong>1.5x</strong>; Kiểm tra / Đánh giá{' '}
                  <strong>0.3x</strong>.
                </span>
              </li>
              <li>
                Hệ số có thể mở rộng và cấu hình thêm các hình thức đào tạo khác trong các phiên bản
                kế tiếp.
              </li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}
