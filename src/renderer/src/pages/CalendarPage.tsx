import React, { useState, useEffect, useMemo } from 'react'
import { Button, Input, TextField, Label, ComboBox, ListBox } from '@heroui/react'
import { useNavigate } from '@tanstack/react-router'
import {
  SessionScheduleItem,
  ClassItem,
  LessonItem
} from '../../../../preload'
import { useSemester } from '../context/SemesterContext'
import { useAuth } from '../context/AuthContext'
import {
  SCHOOL_PERIODS,
  getMaxPeriodsAvailable,
  calculatePeriodTime,
  formatPeriodDisplay
} from '../utils/periods'

type ViewMode = 'day' | 'week' | 'month'

export const CalendarPage: React.FC = () => {
  const { user } = useAuth()
  const { selectedSemesterId, selectedSemester, semesters } = useSemester()
  const navigate = useNavigate()

  // View & Date state
  const [viewMode, setViewMode] = useState<ViewMode>('month')
  const [activeDate, setActiveDate] = useState<Date>(new Date())
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  // Data state
  const [schedulesList, setSchedulesList] = useState<SessionScheduleItem[]>([])
  const [classesList, setClassesList] = useState<ClassItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filter state for class checkboxes in sidebar
  const [selectedClassIds, setSelectedClassIds] = useState<Set<string>>(new Set())

  // Event detail popover state
  const [selectedScheduleDetail, setSelectedScheduleDetail] = useState<SessionScheduleItem | null>(null)

  // Schedule Deletion Confirmation Modal State
  const [scheduleToDelete, setScheduleToDelete] = useState<{ id: string; title: string } | null>(null)
  const [isDeletingSchedule, setIsDeletingSchedule] = useState(false)

  // Modal State for Adding Schedule to Calendar
  const [showAddSessionModal, setShowAddSessionModal] = useState(false)
  const [formSemesterId, setFormSemesterId] = useState<string>('')
  const [formClassId, setFormClassId] = useState<string>('')

  // Available lessons for selected class
  const [availableLessons, setAvailableLessons] = useState<LessonItem[]>([])
  const [formLessonId, setFormLessonId] = useState<string>('')
  const [formSessionIndex, setFormSessionIndex] = useState<number>(1)
  const [isLoadingLessons, setIsLoadingLessons] = useState(false)

  const [sessionDate, setSessionDate] = useState<string>('')
  const [formStartPeriod, setFormStartPeriod] = useState<number>(1) // Tiết 1 to Tiết 11
  const [formPeriodCount, setFormPeriodCount] = useState<number>(1) // 1 to max in session
  const [sessionRoom, setSessionRoom] = useState<string>('')
  const [sessionNotes, setSessionNotes] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Current time tracker for red indicator in Week & Day views
  const [currentTime, setCurrentTime] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  // Helper date formatters
  const formatDateToIso = (d: Date): string => {
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }

  const isSameDay = (d1: Date, d2: Date): boolean => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    )
  }

  const isToday = (d: Date): boolean => {
    return isSameDay(d, new Date())
  }

  const loadData = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const semesterFilter = selectedSemesterId !== 'all' ? selectedSemesterId : undefined

      const [schedRes, classRes] = await Promise.all([
        window.api.schedules.list({ semesterId: semesterFilter }),
        window.api.classes.list({ semesterId: semesterFilter })
      ])

      if (schedRes.success) {
        setSchedulesList(schedRes.schedules)
      }
      if (classRes.success) {
        setClassesList(classRes.classes)
        // By default, select all classes
        setSelectedClassIds(new Set(classRes.classes.map((c) => c.id)))
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu lịch học:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [selectedSemesterId])

  // Toggle class visibility
  const toggleClassVisibility = (classId: string) => {
    setSelectedClassIds((prev) => {
      const next = new Set(prev)
      if (next.has(classId)) {
        next.delete(classId)
      } else {
        next.add(classId)
      }
      return next
    })
  }

  const toggleAllClasses = () => {
    if (selectedClassIds.size === classesList.length) {
      setSelectedClassIds(new Set())
    } else {
      setSelectedClassIds(new Set(classesList.map((c) => c.id)))
    }
  }

  // Filter schedules by visible classes
  const filteredSchedules = useMemo(() => {
    return schedulesList.filter((s) => selectedClassIds.has(s.classId))
  }, [schedulesList, selectedClassIds])

  // Map dates with schedules
  const schedulesByDate = useMemo(() => {
    return filteredSchedules.reduce<Record<string, SessionScheduleItem[]>>((acc, s) => {
      if (!acc[s.date]) acc[s.date] = []
      acc[s.date].push(s)
      return acc
    }, {})
  }, [filteredSchedules])

  // Navigation handlers
  const handlePrev = () => {
    if (viewMode === 'month') {
      setActiveDate(new Date(activeDate.getFullYear(), activeDate.getMonth() - 1, 1))
    } else if (viewMode === 'week') {
      const d = new Date(activeDate)
      d.setDate(d.getDate() - 7)
      setActiveDate(d)
    } else {
      const d = new Date(activeDate)
      d.setDate(d.getDate() - 1)
      setActiveDate(d)
    }
  }

  const handleNext = () => {
    if (viewMode === 'month') {
      setActiveDate(new Date(activeDate.getFullYear(), activeDate.getMonth() + 1, 1))
    } else if (viewMode === 'week') {
      const d = new Date(activeDate)
      d.setDate(d.getDate() + 7)
      setActiveDate(d)
    } else {
      const d = new Date(activeDate)
      d.setDate(d.getDate() + 1)
      setActiveDate(d)
    }
  }

  const handleToday = () => {
    setActiveDate(new Date())
  }

  // Format header title based on view mode
  const headerTitle = useMemo(() => {
    const yyyy = activeDate.getFullYear()
    const monthNames = [
      'Tháng 1',
      'Tháng 2',
      'Tháng 3',
      'Tháng 4',
      'Tháng 5',
      'Tháng 6',
      'Tháng 7',
      'Tháng 8',
      'Tháng 9',
      'Tháng 10',
      'Tháng 11',
      'Tháng 12'
    ]

    if (viewMode === 'month') {
      return `${monthNames[activeDate.getMonth()]} năm ${yyyy}`
    } else if (viewMode === 'week') {
      // Calculate start and end of week (Monday to Sunday)
      const dayOfWeek = (activeDate.getDay() + 6) % 7 // Monday = 0
      const start = new Date(activeDate)
      start.setDate(activeDate.getDate() - dayOfWeek)
      const end = new Date(start)
      end.setDate(start.getDate() + 6)

      const startMonth = start.getMonth() + 1
      const endMonth = end.getMonth() + 1
      if (startMonth === endMonth) {
        return `${start.getDate()} - ${end.getDate()} ${monthNames[start.getMonth()]}, ${yyyy}`
      }
      return `${start.getDate()}/${startMonth} - ${end.getDate()}/${endMonth}, ${yyyy}`
    } else {
      const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
      return `${days[activeDate.getDay()]}, ${activeDate.getDate()} ${monthNames[activeDate.getMonth()]} năm ${yyyy}`
    }
  }, [activeDate, viewMode])

  // Classes filtered by the semester chosen in the modal
  const availableClassesInForm = classesList.filter(
    (c) => !formSemesterId || c.semesterId === formSemesterId
  )

  // Load syllabus lessons for selected class's subject
  const loadClassLessons = async (subjectId: string): Promise<void> => {
    if (!subjectId) {
      setAvailableLessons([])
      setFormLessonId('')
      setFormSessionIndex(1)
      return
    }
    try {
      setIsLoadingLessons(true)
      const res = await window.api.lessons.list({ subjectId })
      if (res.success && res.lessons.length > 0) {
        setAvailableLessons(res.lessons)
        setFormLessonId(res.lessons[0].id)
        setFormSessionIndex(1)
      } else {
        setAvailableLessons([])
        setFormLessonId('')
        setFormSessionIndex(1)
      }
    } catch (err) {
      console.error('Lỗi khi tải danh mục bài học:', err)
      setAvailableLessons([])
      setFormLessonId('')
      setFormSessionIndex(1)
    } finally {
      setIsLoadingLessons(false)
    }
  }

  // Format schedule display title: "Tên bài học (Buổi 1/2)"
  const formatScheduleTitle = (s: SessionScheduleItem): string => {
    const periodLabel = formatPeriodDisplay(s.startTime, s.endTime)
    const baseTitle =
      s.lessonSessionCount > 1
        ? `${s.lessonTitle} (${s.sessionIndex}/${s.lessonSessionCount})`
        : s.lessonTitle
    return periodLabel ? `[${periodLabel}] ${baseTitle}` : baseTitle
  }

  const openAddModal = async (dateToUse?: Date, defaultPeriod = 1): Promise<void> => {
    const d = dateToUse || activeDate
    setSessionDate(formatDateToIso(d))
    setFormStartPeriod(defaultPeriod)
    setFormPeriodCount(1)

    const semId = selectedSemesterId !== 'all' ? selectedSemesterId : semesters[0]?.id || ''
    setFormSemesterId(semId)

    const classesInSem = classesList.filter((c) => !semId || c.semesterId === semId)
    const initialClass = classesInSem[0] || classesList[0]

    if (initialClass) {
      setFormClassId(initialClass.id)
      setSessionRoom(initialClass.room || '')
      if (initialClass.subjectId) {
        await loadClassLessons(initialClass.subjectId)
      } else {
        setAvailableLessons([])
        setFormLessonId('')
        setFormSessionIndex(1)
      }
    } else {
      setFormClassId('')
      setAvailableLessons([])
      setFormLessonId('')
      setFormSessionIndex(1)
    }

    setFormError(null)
    setShowAddSessionModal(true)
  }

  const handleFormSemesterChange = async (semesterId: string): Promise<void> => {
    setFormSemesterId(semesterId)
    const filtered = classesList.filter((c) => c.semesterId === semesterId)
    if (filtered.length > 0) {
      await handleFormClassChange(filtered[0].id, filtered)
    } else {
      setFormClassId('')
      setAvailableLessons([])
      setFormLessonId('')
      setFormSessionIndex(1)
    }
  }

  const handleFormClassChange = async (classId: string, customList?: ClassItem[]): Promise<void> => {
    setFormClassId(classId)
    const list = customList || classesList
    const found = list.find((c) => c.id === classId)
    if (found?.room) {
      setSessionRoom(found.room)
    }
    if (found?.subjectId) {
      await loadClassLessons(found.subjectId)
    } else {
      setAvailableLessons([])
      setFormLessonId('')
      setFormSessionIndex(1)
    }
  }

  const handleCreateSchedule = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setFormError(null)

    if (!formSemesterId) {
      setFormError('Vui lòng chọn khóa học.')
      return
    }
    if (!formClassId) {
      setFormError('Vui lòng chọn lớp học.')
      return
    }
    if (!formLessonId) {
      setFormError('Vui lòng chọn bài học và buổi học để xếp lịch.')
      return
    }
    if (!sessionDate) {
      setFormError('Vui lòng chọn ngày học.')
      return
    }

    const selectedClass = classesList.find((c) => c.id === formClassId)

    // Calculate start & end time from chosen period & count
    const timeCalculated = calculatePeriodTime(formStartPeriod, formPeriodCount)

    setIsSubmitting(true)
    try {
      const res = await window.api.schedules.create({
        classId: formClassId,
        lessonId: formLessonId,
        sessionIndex: formSessionIndex,
        semesterId: formSemesterId,
        subjectId: selectedClass?.subjectId || '',
        curriculumId: selectedClass?.curriculumId || undefined,
        date: sessionDate,
        startTime: timeCalculated.startTime,
        endTime: timeCalculated.endTime,
        room: sessionRoom.trim() || undefined,
        notes: sessionNotes.trim() || undefined,
        status: 'scheduled',
        teacherId: user?.profileId || user?.id,
        teacherName: user?.fullName
      })

      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: `Đã xếp lịch bài học lên lịch thành công!`
        })
        setShowAddSessionModal(false)
        setSessionNotes('')
        await loadData()
      } else {
        setFormError(res.error || 'Có lỗi xảy ra khi xếp lịch bài học.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateStatus = async (
    scheduleId: string,
    status: 'scheduled' | 'completed' | 'cancelled'
  ): Promise<void> => {
    const res = await window.api.schedules.update({ id: scheduleId, status })
    if (res.success) {
      setStatusMessage({ type: 'success', text: 'Đã cập nhật trạng thái buổi học.' })
      await loadData()
      if (selectedScheduleDetail && selectedScheduleDetail.id === scheduleId) {
        setSelectedScheduleDetail({ ...selectedScheduleDetail, status })
      }
    }
  }

  // Helper check: A schedule can only be deleted if it is NOT completed and its time has NOT passed
  const isScheduleDeletable = (schedule: SessionScheduleItem): boolean => {
    if (schedule.status === 'completed') return false
    const endTimeStr = schedule.endTime || schedule.startTime || '23:59'
    const scheduleEndDateTime = new Date(`${schedule.date}T${endTimeStr}:00`)
    return scheduleEndDateTime >= new Date()
  }

  const openDeleteConfirm = (scheduleId: string, title: string): void => {
    setScheduleToDelete({ id: scheduleId, title })
  }

  const confirmDeleteSchedule = async (): Promise<void> => {
    if (!scheduleToDelete) return
    setIsDeletingSchedule(true)
    try {
      const res = await window.api.schedules.delete({ id: scheduleToDelete.id })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã xóa ca học "${scheduleToDelete.title}" khỏi lịch.` })
        if (selectedScheduleDetail && selectedScheduleDetail.id === scheduleToDelete.id) {
          setSelectedScheduleDetail(null)
        }
        setScheduleToDelete(null)
        await loadData()
      } else {
        setStatusMessage({ type: 'error', text: res.error || 'Có lỗi khi xóa ca học.' })
      }
    } catch (err) {
      console.error('Lỗi khi xóa ca học:', err)
      setStatusMessage({ type: 'error', text: 'Không thể xóa ca học. Vui lòng thử lại.' })
    } finally {
      setIsDeletingSchedule(false)
    }
  }

  const handleDeleteSchedule = async (scheduleId: string, title: string): Promise<void> => {
    openDeleteConfirm(scheduleId, title)
  }

  const getLessonTypeBadge = (type: 'theory' | 'practice' | 'exam') => {
    switch (type) {
      case 'theory':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            📘 Lý thuyết
          </span>
        )
      case 'practice':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            💻 Thực hành
          </span>
        )
      case 'exam':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            📝 Kiểm tra
          </span>
        )
    }
  }

  // Class color palette mapping for macOS dots and chips
  const getClassColor = (colorName?: string | null) => {
    switch (colorName) {
      case 'emerald':
        return {
          bg: 'bg-emerald-50',
          border: 'border-emerald-500',
          dot: 'bg-emerald-500',
          text: 'text-emerald-950',
          chip: 'bg-emerald-100/90 text-emerald-900 border-emerald-300'
        }
      case 'purple':
        return {
          bg: 'bg-purple-50',
          border: 'border-purple-500',
          dot: 'bg-purple-500',
          text: 'text-purple-950',
          chip: 'bg-purple-100/90 text-purple-900 border-purple-300'
        }
      case 'amber':
        return {
          bg: 'bg-amber-50',
          border: 'border-amber-500',
          dot: 'bg-amber-500',
          text: 'text-amber-950',
          chip: 'bg-amber-100/90 text-amber-900 border-amber-300'
        }
      case 'rose':
        return {
          bg: 'bg-rose-50',
          border: 'border-rose-500',
          dot: 'bg-rose-500',
          text: 'text-rose-950',
          chip: 'bg-rose-100/90 text-rose-900 border-rose-300'
        }
      default:
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-500',
          dot: 'bg-blue-500',
          text: 'text-blue-950',
          chip: 'bg-blue-100/90 text-blue-900 border-blue-300'
        }
    }
  }

  // ==========================================
  // VIEW RENDERERS (MONTH, WEEK, DAY)
  // ==========================================

  // 1. Month View Matrix Generator
  const monthMatrix = useMemo(() => {
    const year = activeDate.getFullYear()
    const month = activeDate.getMonth()

    const firstDayOfMonth = new Date(year, month, 1)
    const lastDayOfMonth = new Date(year, month + 1, 0)

    // Monday is index 0
    const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
    const daysInMonth = lastDayOfMonth.getDate()

    const days: { date: Date; isCurrentMonth: boolean; iso: string }[] = []

    // Previous month padding days
    const prevMonthLastDay = new Date(year, month, 0).getDate()
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i)
      days.push({ date: d, isCurrentMonth: false, iso: formatDateToIso(d) })
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i)
      days.push({ date: d, isCurrentMonth: true, iso: formatDateToIso(d) })
    }

    // Next month padding days to complete 5 or 6 weeks (multiple of 7)
    const remainingDays = (7 - (days.length % 7)) % 7
    for (let i = 1; i <= remainingDays; i++) {
      const d = new Date(year, month + 1, i)
      days.push({ date: d, isCurrentMonth: false, iso: formatDateToIso(d) })
    }

    // Group into weeks
    const weeks: { date: Date; isCurrentMonth: boolean; iso: string }[][] = []
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7))
    }
    return weeks
  }, [activeDate])

  // 2. Week View Days Generator (Monday to Sunday)
  const weekDays = useMemo(() => {
    const dayOfWeek = (activeDate.getDay() + 6) % 7 // Monday = 0
    const monday = new Date(activeDate)
    monday.setDate(activeDate.getDate() - dayOfWeek)

    const days: Date[] = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      days.push(d)
    }
    return days
  }, [activeDate])

  // Hours array from 07:00 to 22:00
  const hoursList = useMemo(() => {
    const hours: number[] = []
    for (let h = 7; h <= 22; h++) {
      hours.push(h)
    }
    return hours
  }, [])

  // Mini Calendar Month Generator for Left Sidebar
  const miniCalendarDays = useMemo(() => {
    const year = activeDate.getFullYear()
    const month = activeDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const startDay = (firstDay.getDay() + 6) % 7

    const cells: { date: Date; currentMonth: boolean }[] = []
    const prevMonthDays = new Date(year, month, 0).getDate()

    for (let i = startDay - 1; i >= 0; i--) {
      cells.push({ date: new Date(year, month - 1, prevMonthDays - i), currentMonth: false })
    }
    for (let i = 1; i <= daysInMonth; i++) {
      cells.push({ date: new Date(year, month, i), currentMonth: true })
    }
    const remaining = (7 - (cells.length % 7)) % 7
    for (let i = 1; i <= remaining; i++) {
      cells.push({ date: new Date(year, month + 1, i), currentMonth: false })
    }
    return cells
  }, [activeDate])


  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-w-full overflow-hidden bg-white text-neutral-900 select-none">
      {/* ========================================================
          macOS TOP TOOLBAR
          Contains: Sidebar toggle, Prev/Next, Today, Range title,
          Segmented control (Day/Week/Month), Semester filter, + New Session
          NO SEARCH, NO INBOX!
         ======================================================== */}
      <header className="flex items-center justify-between px-4 py-2.5 border-b border-neutral-200/80 bg-neutral-50/80 shrink-0 gap-3">
        {/* Left: Sidebar toggle + Navigation controls */}
        <div className="flex items-center gap-3">
          {/* Sidebar Toggle (macOS style window icon) */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`flex size-8 items-center justify-center rounded-lg border transition-colors ${
              isSidebarOpen
                ? 'bg-neutral-200/80 text-neutral-900 border-neutral-300'
                : 'bg-white text-neutral-600 hover:bg-neutral-100 border-neutral-200'
            }`}
            title="Bật/Tắt thanh bên"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M9 3v18" />
            </svg>
          </button>

          {/* Navigation < > buttons & Today */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              className="flex size-7 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 transition-colors"
              title="Trước"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3.5"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="flex size-7 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 transition-colors"
              title="Sau"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3.5"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={handleToday}
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-neutral-200/90 bg-white text-neutral-800 hover:bg-neutral-100 transition-colors shadow-2xs ml-1"
            >
              Hôm nay
            </button>
          </div>

          {/* Dynamic Range Title */}
          <h2 className="text-base font-bold text-neutral-900 tracking-tight ml-2">
            {headerTitle}
          </h2>
        </div>

        {/* Center: Segmented Control [ Ngày | Tuần | Tháng ] */}
        <div className="flex items-center rounded-lg bg-neutral-200/70 p-0.5 text-xs font-semibold border border-neutral-200">
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`px-3 py-1 rounded-md transition-all ${
              viewMode === 'day'
                ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Ngày
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`px-3 py-1 rounded-md transition-all ${
              viewMode === 'week'
                ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Tuần
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`px-3 py-1 rounded-md transition-all ${
              viewMode === 'month'
                ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Tháng
          </button>
        </div>

        {/* Right: Semester Badge & + New Session */}
        <div className="flex items-center gap-2">
          {selectedSemester && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-neutral-200/80 text-neutral-700">
              {selectedSemester.name}
            </span>
          )}

          <Button
            size="sm"
            variant="primary"
            className="rounded-lg px-3 font-semibold text-xs h-8 bg-black text-white hover:bg-neutral-800 flex items-center gap-1.5"
            onPress={() => openAddModal()}
          >
            <span className="text-sm font-bold leading-none">+</span>
            <span>Xếp lịch bài học</span>
          </Button>
        </div>
      </header>

      {/* Status notification toast */}
      {statusMessage && (
        <div
          className={`px-4 py-2 text-xs font-medium flex items-center justify-between border-b ${
            statusMessage.type === 'success'
              ? 'bg-success-50 text-success-800 border-success-200'
              : 'bg-danger-50 text-danger-800 border-danger-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-neutral-400 hover:text-neutral-800 text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* ========================================================
          MAIN BODY LAYOUT
          Left: Collapsible macOS Sidebar (Mini Calendar + Classes List)
          Right: Main Calendar Canvas (Month / Week / Day)
         ======================================================== */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* LEFT SIDEBAR (macOS Inspector) */}
        {isSidebarOpen && (
          <aside className="w-60 border-r border-neutral-200/80 bg-neutral-50/50 flex flex-col shrink-0 overflow-y-auto p-3 gap-5">
            {/* 1. Mini Month Calendar Picker */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-neutral-900">
                  {activeDate.toLocaleString('vi-VN', { month: 'long', year: 'numeric' })}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveDate(new Date(activeDate.getFullYear(), activeDate.getMonth() - 1, 1))
                    }
                    className="size-5 flex items-center justify-center rounded hover:bg-neutral-200 text-neutral-600"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveDate(new Date(activeDate.getFullYear(), activeDate.getMonth() + 1, 1))
                    }
                    className="size-5 flex items-center justify-center rounded hover:bg-neutral-200 text-neutral-600"
                  >
                    ›
                  </button>
                </div>
              </div>

              {/* Mini Calendar Grid */}
              <div className="grid grid-cols-7 gap-y-1 text-center text-[10px]">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                  <span key={d} className="font-semibold text-neutral-400 py-0.5">
                    {d}
                  </span>
                ))}
                {miniCalendarDays.map((cell, idx) => {
                  const today = isToday(cell.date)
                  const selected = isSameDay(cell.date, activeDate)

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveDate(cell.date)}
                      className={`size-6 mx-auto flex items-center justify-center rounded-full text-[11px] font-medium transition-all ${
                        today
                          ? 'bg-[#ff3b30] text-white font-bold'
                          : selected
                            ? 'bg-neutral-900 text-white font-bold'
                            : cell.currentMonth
                              ? 'text-neutral-800 hover:bg-neutral-200/70'
                              : 'text-neutral-300'
                      }`}
                    >
                      {cell.date.getDate()}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 2. Calendars List (Classes as Calendars) */}
            <div className="flex flex-col gap-2 border-t border-neutral-200/80 pt-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
                  Lớp học ({classesList.length})
                </span>
                <button
                  type="button"
                  onClick={toggleAllClasses}
                  className="text-[10px] font-semibold text-neutral-500 hover:text-neutral-900"
                >
                  {selectedClassIds.size === classesList.length ? 'Bỏ chọn' : 'Chọn hết'}
                </button>
              </div>

              <div className="flex flex-col gap-1">
                {classesList.map((cls) => {
                  const isChecked = selectedClassIds.has(cls.id)
                  const color = getClassColor(cls.color)
                  const count = schedulesList.filter((s) => s.classId === cls.id).length

                  return (
                    <label
                      key={cls.id}
                      className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-neutral-200/50 cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleClassVisibility(cls.id)}
                          className="size-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-0 cursor-pointer"
                        />
                        <span className={`size-2.5 rounded-full ${color.dot} shrink-0`} />
                        <span className="truncate font-medium text-neutral-800">{cls.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                        {count}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          </aside>
        )}

        {/* MAIN CALENDAR CANVAS */}
        <main className="flex-1 flex flex-col overflow-hidden bg-white">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center text-neutral-400 text-sm animate-pulse">
              Đang tải dữ liệu lịch học...
            </div>
          ) : viewMode === 'month' ? (
            /* ========================================================
               1. MONTH VIEW (Apple macOS Month Matrix)
               Full grid with red circular badge for Today
               ======================================================== */
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Day-of-week header bar */}
              <div className="grid grid-cols-7 border-b border-neutral-200 text-center text-xs font-semibold text-neutral-500 py-1.5 bg-neutral-50/50 shrink-0">
                <span>Thứ 2</span>
                <span>Thứ 3</span>
                <span>Thứ 4</span>
                <span>Thứ 5</span>
                <span>Thứ 6</span>
                <span>Thứ 7</span>
                <span>Chủ Nhật</span>
              </div>

              {/* Month Grid */}
              <div className="flex-1 grid grid-cols-7 grid-rows-5 sm:grid-rows-6 divide-x divide-y divide-neutral-200/80 overflow-y-auto">
                {monthMatrix.flat().map((cell, idx) => {
                  const today = isToday(cell.date)
                  const isSelected = isSameDay(cell.date, activeDate)
                  const daySchedules = schedulesByDate[cell.iso] || []

                  return (
                    <div
                      key={idx}
                      onClick={() => setActiveDate(cell.date)}
                      className={`min-h-[90px] p-1.5 flex flex-col gap-1 transition-colors cursor-pointer group ${
                        cell.isCurrentMonth ? 'bg-white' : 'bg-neutral-50/40 text-neutral-400'
                      } ${isSelected ? 'ring-1 ring-neutral-400/50' : 'hover:bg-neutral-50/60'}`}
                    >
                      {/* Day number cell top */}
                      <div className="flex items-center justify-between">
                        {today ? (
                          <span className="size-6 rounded-full bg-[#ff3b30] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                            {cell.date.getDate()}
                          </span>
                        ) : (
                          <span
                            className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
                              cell.isCurrentMonth ? 'text-neutral-700' : 'text-neutral-400'
                            }`}
                          >
                            {cell.date.getDate()}
                          </span>
                        )}

                        {daySchedules.length > 0 && (
                          <span className="text-[10px] font-mono text-neutral-400 font-semibold pr-1">
                            {daySchedules.length}
                          </span>
                        )}
                      </div>

                      {/* Event Chips List */}
                      <div className="flex-1 flex flex-col gap-1 overflow-y-auto max-h-[100px] pr-0.5">
                        {daySchedules.slice(0, 3).map((schedule) => {
                          const color = getClassColor(schedule.classColor)
                          const canDelete = isScheduleDeletable(schedule)
                          return (
                            <div
                              key={schedule.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedScheduleDetail(schedule)
                              }}
                              className={`group/chip w-full text-left px-1.5 py-0.5 rounded-md text-[11px] font-medium border truncate transition-all hover:opacity-95 flex items-center justify-between cursor-pointer ${color.chip}`}
                              title={`${schedule.startTime} - ${formatScheduleTitle(schedule)} (Nhấp để xem chi tiết${canDelete ? ' hoặc xóa' : ''})`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <span className={`size-1.5 rounded-full ${color.dot} shrink-0`} />
                                <span className="font-mono text-[10px] font-bold shrink-0">
                                  {schedule.startTime}
                                </span>
                                <span className="truncate">{formatScheduleTitle(schedule)}</span>
                              </div>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteSchedule(schedule.id, formatScheduleTitle(schedule))
                                  }}
                                  className="opacity-0 group-hover/chip:opacity-100 hover:bg-black/10 rounded size-4 flex items-center justify-center text-danger-600 transition-opacity shrink-0 ml-1"
                                  title="Xóa ca học khỏi lịch"
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          )
                        })}

                        {daySchedules.length > 3 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setActiveDate(cell.date)
                              setViewMode('day')
                            }}
                            className="text-[10px] font-semibold text-neutral-500 hover:text-neutral-900 text-left px-1"
                          >
                            + {daySchedules.length - 3} ca khác...
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : viewMode === 'week' ? (
            /* ========================================================
               2. WEEK VIEW (Apple macOS 7-Day Timeline)
               Hourly grid 07:00 - 22:00 with red Current Time Line
               ======================================================== */
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Week header: 7 columns with Day names and date badges */}
              <div className="flex border-b border-neutral-200 bg-neutral-50/70 shrink-0">
                {/* Time gutter spacer */}
                <div className="w-16 shrink-0 border-r border-neutral-200" />

                {/* 7 Day columns */}
                <div className="flex-1 grid grid-cols-7 divide-x divide-neutral-200">
                  {weekDays.map((d, idx) => {
                    const today = isToday(d)
                    const isSelected = isSameDay(d, activeDate)
                    const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

                    return (
                      <div
                        key={idx}
                        onClick={() => setActiveDate(d)}
                        className={`py-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                          isSelected ? 'bg-neutral-100/70' : 'hover:bg-neutral-100/40'
                        }`}
                      >
                        <span className="text-[11px] font-semibold text-neutral-500">
                          {dayNames[idx]}
                        </span>
                        {today ? (
                          <span className="size-7 rounded-full bg-[#ff3b30] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                            {d.getDate()}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-neutral-800">{d.getDate()}</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Week Timeline Canvas */}
              <div className="flex-1 flex overflow-y-auto relative">
                {/* Time Axis Left */}
                <div className="w-16 shrink-0 border-r border-neutral-200 flex flex-col select-none text-[10px] font-mono text-neutral-400">
                  {hoursList.map((hour) => (
                    <div key={hour} className="h-16 border-b border-neutral-100 px-2 pt-1 text-right">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>

                {/* 7 Columns for Events */}
                <div className="flex-1 grid grid-cols-7 divide-x divide-neutral-200 relative">
                  {weekDays.map((dayDate, dayIdx) => {
                    const iso = formatDateToIso(dayDate)
                    const daySchedules = schedulesByDate[iso] || []
                    const isDayToday = isToday(dayDate)

                    return (
                      <div
                        key={dayIdx}
                        onClick={() => openAddModal(dayDate)}
                        className="relative h-[1024px] cursor-pointer hover:bg-neutral-50/20"
                      >
                        {/* Hour horizontal divider lines */}
                        {hoursList.map((hour) => (
                          <div
                            key={hour}
                            className="h-16 border-b border-neutral-100 pointer-events-none"
                          />
                        ))}

                        {/* Red Current Time Line Indicator */}
                        {isDayToday && (
                          <div
                            className="absolute left-0 right-0 z-20 flex items-center pointer-events-none"
                            style={{
                              top: `${
                                ((currentTime.getHours() - 7) * 60 + currentTime.getMinutes()) *
                                (64 / 60)
                              }px`
                            }}
                          >
                            <span className="size-2 rounded-full bg-[#ff3b30] -ml-1" />
                            <div className="flex-1 h-[2px] bg-[#ff3b30]" />
                          </div>
                        )}

                        {/* Event blocks */}
                        {daySchedules.map((schedule) => {
                          const [sh, sm] = schedule.startTime.split(':').map(Number)
                          const [eh, em] = schedule.endTime.split(':').map(Number)

                          const startMinutes = (sh - 7) * 60 + (sm || 0)
                          const durationMinutes = (eh - sh) * 60 + ((em || 0) - (sm || 0))

                          const topPx = Math.max(0, startMinutes * (64 / 60))
                          const heightPx = Math.max(36, durationMinutes * (64 / 60))
                          const color = getClassColor(schedule.classColor)
                          const canDelete = isScheduleDeletable(schedule)

                          return (
                            <div
                              key={schedule.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedScheduleDetail(schedule)
                              }}
                              style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                              className={`group/weekpill absolute inset-x-1 z-10 p-2 rounded-lg border-l-4 shadow-2xs cursor-pointer transition-all hover:shadow-md overflow-hidden ${color.bg} ${color.border}`}
                              title={`${schedule.startTime} - ${formatScheduleTitle(schedule)} (Nhấp để xem chi tiết${canDelete ? ' hoặc xóa' : ''})`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[10px] font-bold text-neutral-800">
                                  {schedule.startTime} - {schedule.endTime}
                                </span>
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] font-bold px-1 rounded bg-white/80 text-neutral-700">
                                    {schedule.subjectCode}
                                  </span>
                                  {canDelete && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleDeleteSchedule(schedule.id, formatScheduleTitle(schedule))
                                      }}
                                      className="opacity-0 group-hover/weekpill:opacity-100 hover:bg-black/10 rounded size-4 flex items-center justify-center text-danger-600 transition-opacity"
                                      title="Xóa ca học khỏi lịch"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                              </div>
                              <h5 className="font-bold text-xs text-neutral-900 truncate mt-0.5">
                                {formatScheduleTitle(schedule)}
                              </h5>
                              <p className="text-[10px] text-neutral-600 truncate">
                                {schedule.className} {schedule.room ? `• ${schedule.room}` : ''}
                              </p>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* ========================================================
               3. DAY VIEW (Apple macOS Single Day Timeline)
               Hourly grid 07:00 - 22:00 for the selected date
               ======================================================== */
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Day header banner */}
              <div className="flex items-center justify-between px-6 py-3 border-b border-neutral-200 bg-neutral-50/70 shrink-0">
                <div className="flex items-center gap-3">
                  {isToday(activeDate) ? (
                    <span className="size-9 rounded-full bg-[#ff3b30] text-white flex items-center justify-center font-bold text-base shadow-2xs">
                      {activeDate.getDate()}
                    </span>
                  ) : (
                    <span className="size-9 rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold text-base">
                      {activeDate.getDate()}
                    </span>
                  )}
                  <div>
                    <h3 className="font-bold text-base text-neutral-900">
                      {activeDate.toLocaleString('vi-VN', { weekday: 'long' })}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      {schedulesByDate[formatDateToIso(activeDate)]?.length || 0} ca học được xếp lịch
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs h-7"
                  onPress={() => openAddModal(activeDate)}
                >
                  + Thêm ca học ngày này
                </Button>
              </div>

              {/* Day Timeline */}
              <div className="flex-1 flex overflow-y-auto relative">
                {/* Time Axis Left */}
                <div className="w-20 shrink-0 border-r border-neutral-200 flex flex-col select-none text-xs font-mono text-neutral-400">
                  {hoursList.map((hour) => (
                    <div key={hour} className="h-20 border-b border-neutral-100 px-3 pt-1 text-right">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>

                {/* Day Canvas */}
                <div
                  onClick={() => openAddModal(activeDate)}
                  className="flex-1 relative h-[1280px] cursor-pointer hover:bg-neutral-50/20"
                >
                  {/* Hour horizontal divider lines */}
                  {hoursList.map((hour) => (
                    <div
                      key={hour}
                      className="h-20 border-b border-neutral-100 pointer-events-none"
                    />
                  ))}

                  {/* Red Current Time Line Indicator */}
                  {isToday(activeDate) && (
                    <div
                      className="absolute left-0 right-0 z-20 flex items-center pointer-events-none"
                      style={{
                        top: `${
                          ((currentTime.getHours() - 7) * 60 + currentTime.getMinutes()) *
                          (80 / 60)
                        }px`
                      }}
                    >
                      <span className="size-2.5 rounded-full bg-[#ff3b30] -ml-1" />
                      <div className="flex-1 h-[2px] bg-[#ff3b30]" />
                    </div>
                  )}

                  {/* Event Cards */}
                  {(schedulesByDate[formatDateToIso(activeDate)] || []).map((schedule) => {
                    const [sh, sm] = schedule.startTime.split(':').map(Number)
                    const [eh, em] = schedule.endTime.split(':').map(Number)

                    const startMinutes = (sh - 7) * 60 + (sm || 0)
                    const durationMinutes = (eh - sh) * 60 + ((em || 0) - (sm || 0))

                    const topPx = Math.max(0, startMinutes * (80 / 60))
                    const heightPx = Math.max(50, durationMinutes * (80 / 60))
                    const color = getClassColor(schedule.classColor)
                    const canDelete = isScheduleDeletable(schedule)

                    return (
                      <div
                        key={schedule.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedScheduleDetail(schedule)
                        }}
                        style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                        className={`group/daypill absolute left-4 right-8 z-10 p-3 rounded-xl border-l-4 shadow-sm cursor-pointer transition-all hover:shadow-md flex flex-col justify-between ${color.bg} ${color.border}`}
                        title={`${schedule.startTime} - ${formatScheduleTitle(schedule)} (Nhấp để xem chi tiết${canDelete ? ' hoặc xóa' : ''})`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white shadow-2xs text-neutral-900">
                              {schedule.startTime} - {schedule.endTime}
                            </span>
                            {getLessonTypeBadge(schedule.lessonType)}
                            <span className="font-bold text-xs text-neutral-600">
                              [{schedule.subjectCode}] {schedule.subjectName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/80 text-neutral-700">
                              {schedule.className}
                            </span>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteSchedule(schedule.id, formatScheduleTitle(schedule))
                                }}
                                className="opacity-0 group-hover/daypill:opacity-100 hover:bg-black/10 rounded size-5 flex items-center justify-center text-danger-600 transition-opacity"
                                title="Xóa ca học khỏi lịch"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-extrabold text-sm text-neutral-900">
                            {formatScheduleTitle(schedule)}
                          </h4>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            Bài {schedule.lessonOrder}: {schedule.lessonTitle} • Phòng:{' '}
                            {schedule.room || 'Chưa xếp phòng'}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ========================================================
          macOS EVENT DETAIL POPOVER / MODAL
          Opens when user clicks on any session pill/block
         ======================================================== */}
      {selectedScheduleDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-neutral-200 flex flex-col gap-4">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-neutral-900 text-white">
                  {selectedScheduleDetail.subjectCode}
                </span>
                {getLessonTypeBadge(selectedScheduleDetail.lessonType)}
              </div>

              <button
                type="button"
                onClick={() => setSelectedScheduleDetail(null)}
                className="size-7 rounded-full flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Title & Subject */}
            <div>
              <h3 className="font-extrabold text-base text-neutral-900">
                {selectedScheduleDetail.lessonTitle}{' '}
                {selectedScheduleDetail.lessonSessionCount > 1 && (
                  <span className="text-sm font-semibold text-neutral-500">
                    (Buổi {selectedScheduleDetail.sessionIndex}/{selectedScheduleDetail.lessonSessionCount})
                  </span>
                )}
              </h3>
              <p className="text-xs text-neutral-500 font-medium mt-0.5">
                Học phần: {selectedScheduleDetail.subjectName}
              </p>
              <p className="text-xs text-neutral-500">
                Bài {selectedScheduleDetail.lessonOrder}: {selectedScheduleDetail.lessonTitle}
              </p>
            </div>

            {/* Details Grid */}
            <div className="flex flex-col gap-2 p-3 rounded-2xl bg-neutral-50 border border-neutral-200/80 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Lớp học:</span>
                <span className="font-bold text-neutral-900">
                  {selectedScheduleDetail.className} ({selectedScheduleDetail.classCode})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Thời gian:</span>
                <div className="flex items-center gap-1.5">
                  {formatPeriodDisplay(selectedScheduleDetail.startTime, selectedScheduleDetail.endTime) && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-neutral-200 text-neutral-800">
                      {formatPeriodDisplay(selectedScheduleDetail.startTime, selectedScheduleDetail.endTime)}
                    </span>
                  )}
                  <span className="font-mono font-bold text-neutral-900">
                    {selectedScheduleDetail.startTime} - {selectedScheduleDetail.endTime} (
                    {selectedScheduleDetail.date})
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Phòng học:</span>
                <span className="font-semibold text-neutral-900">
                  {selectedScheduleDetail.room || 'Chưa xếp phòng'}
                </span>
              </div>
              {selectedScheduleDetail.curriculumName && (
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500">Chương trình:</span>
                  <span className="text-neutral-700 truncate">
                    {selectedScheduleDetail.curriculumName}
                  </span>
                </div>
              )}
              {selectedScheduleDetail.notes && (
                <div className="pt-1 border-t border-neutral-200/60 text-neutral-600">
                  Ghi chú: {selectedScheduleDetail.notes}
                </div>
              )}
            </div>

            {/* Status Selector */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="font-semibold text-neutral-700">Trạng thái ca học:</span>
              <select
                aria-label="Trạng thái"
                className="h-8 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-semibold focus:outline-none"
                value={selectedScheduleDetail.status}
                onChange={(e) =>
                  handleUpdateStatus(
                    selectedScheduleDetail.id,
                    e.target.value as 'scheduled' | 'completed' | 'cancelled'
                  )
                }
              >
                <option value="scheduled">Đã lên lịch</option>
                <option value="completed">Đã hoàn thành</option>
                <option value="cancelled">Đã hoãn/hủy</option>
              </select>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-neutral-100 text-xs">
              {isScheduleDeletable(selectedScheduleDetail) ? (
                <button
                  type="button"
                  onClick={() =>
                    handleDeleteSchedule(
                      selectedScheduleDetail.id,
                      selectedScheduleDetail.lessonTitle
                    )
                  }
                  className="text-danger-600 hover:underline font-semibold"
                >
                  Xóa ca học khỏi lịch
                </button>
              ) : (
                <span className="text-neutral-400 italic text-[11px]">
                  {selectedScheduleDetail.status === 'completed'
                    ? 'Ca học đã hoàn thành'
                    : 'Ca học đã diễn ra (quá hạn xóa)'}
                </span>
              )}

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setSelectedScheduleDetail(null)}
                >
                  Đóng
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  className="rounded-full px-4 bg-black text-white hover:bg-neutral-800"
                  onPress={() =>
                    navigate({
                      to: '/attendance',
                      search: { scheduleId: selectedScheduleDetail.id }
                    })
                  }
                >
                  Điểm danh
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: ADD SESSION TO CALENDAR (Multi-tier Syllabus Hierarchy)
         ======================================================== */}
      {showAddSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl border border-neutral-200">
            <h3 className="text-lg font-bold text-neutral-900">Xếp Lịch Bài Học Lên Lịch</h3>
            <p className="text-xs text-neutral-500 mb-4">
              Xếp buổi học thực tế dựa trên danh mục bài học trong giáo trình.
            </p>

            <form onSubmit={handleCreateSchedule} className="flex flex-col gap-4">
              {/* Step 1: Semester Selection (ComboBox) */}
              <ComboBox
                fullWidth
                selectedKey={formSemesterId || null}
                onSelectionChange={(key) => handleFormSemesterChange(key ? String(key) : '')}
              >
                <Label>1. Khóa học áp dụng</Label>
                <ComboBox.InputGroup>
                  <Input />
                  <ComboBox.Trigger />
                </ComboBox.InputGroup>
                <ComboBox.Popover>
                  <ListBox>
                    {semesters.map((s) => (
                      <ListBox.Item key={s.id} id={s.id} textValue={`${s.name} ${s.year ? `(${s.year})` : ''}`}>
                        <span className="text-xs font-medium">
                          {s.name} {s.year ? `(${s.year})` : ''}
                        </span>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </ComboBox.Popover>
              </ComboBox>

              {/* Step 2: Class Selection (ComboBox) */}
              {availableClassesInForm.length === 0 ? (
                <div className="flex flex-col gap-1.5">
                  <Label>2. Lớp học thực tế</Label>
                  <p className="text-xs text-danger-500">
                    Chưa có lớp học nào trong khóa học này. Vui lòng vào trang "Lớp học" để tạo lớp trước!
                  </p>
                </div>
              ) : (
                <ComboBox
                  fullWidth
                  selectedKey={formClassId || null}
                  onSelectionChange={(key) => handleFormClassChange(key ? String(key) : '')}
                >
                  <Label>2. Lớp học thực tế</Label>
                  <ComboBox.InputGroup>
                    <Input />
                    <ComboBox.Trigger />
                  </ComboBox.InputGroup>
                  <ComboBox.Popover>
                    <ListBox>
                      {availableClassesInForm.map((c) => (
                        <ListBox.Item key={c.id} id={c.id} textValue={`[${c.code}] ${c.name} ${c.room || ''}`}>
                          <div className="flex flex-col text-xs">
                            <span className="font-semibold">[{c.code}] {c.name}</span>
                            {c.room && <span className="text-[11px] text-neutral-500">Phòng: {c.room}</span>}
                          </div>
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </ComboBox.Popover>
                </ComboBox>
              )}

              {/* Step 3: Class's Subject Info Banner */}
              {classesList.find((c) => c.id === formClassId) && (() => {
                const sel = classesList.find((c) => c.id === formClassId)!
                return (
                  <div className="flex flex-col gap-1 p-3 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500">Học phần triển khai:</span>
                      <span className="font-bold text-neutral-900">
                        [{sel.subjectCode || 'HỌC PHẦN'}] {sel.subjectName || 'Chưa gán học phần'}
                      </span>
                    </div>
                    {sel.curriculumName && (
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-500">Đối tượng đào tạo:</span>
                        <span className="font-medium text-neutral-700">
                          {sel.curriculumName}
                        </span>
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* Step 4: Select Lesson & Session to Schedule (ComboBox) */}
              <div className="flex flex-col gap-1.5">
                {isLoadingLessons ? (
                  <p className="text-xs text-neutral-400 animate-pulse">
                    Đang tải danh mục bài học...
                  </p>
                ) : availableLessons.length === 0 ? (
                  <>
                    <Label>3. Bài học trong giáo trình</Label>
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                      Học phần này chưa có bài học nào trong giáo trình. Vui lòng vào trang{' '}
                      <strong>Học phần</strong> để thêm bài học (Lý thuyết / Thực hành / Kiểm tra)
                      trước khi xếp lịch!
                    </div>
                  </>
                ) : (
                  <ComboBox
                    fullWidth
                    selectedKey={formLessonId ? `${formLessonId}__${formSessionIndex}` : null}
                    onSelectionChange={(key) => {
                      if (key) {
                        const [lId, sIdx] = String(key).split('__')
                        setFormLessonId(lId)
                        setFormSessionIndex(Number(sIdx))
                      }
                    }}
                  >
                    <Label>3. Bài học trong giáo trình</Label>
                    <ComboBox.InputGroup>
                      <Input />
                      <ComboBox.Trigger />
                    </ComboBox.InputGroup>
                    <ComboBox.Popover>
                      <ListBox>
                        {availableLessons.flatMap((l) =>
                          Array.from({ length: l.sessionCount }, (_, i) => {
                            const key = `${l.id}__${i + 1}`
                            const typeLabel =
                              l.type === 'theory'
                                ? '📘 Lý thuyết'
                                : l.type === 'practice'
                                  ? '💻 Thực hành'
                                  : '📝 Kiểm tra'
                            const textVal = `[${typeLabel}] Bài ${l.order}: ${l.title} ${l.sessionCount > 1 ? `(Buổi ${i + 1}/${l.sessionCount})` : ''}`

                            return (
                              <ListBox.Item key={key} id={key} textValue={textVal}>
                                <span className="text-xs">{textVal}</span>
                                <ListBox.ItemIndicator />
                              </ListBox.Item>
                            )
                          })
                        )}
                      </ListBox>
                    </ComboBox.Popover>
                  </ComboBox>
                )}
              </div>

              {/* Date & Room Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField isRequired fullWidth name="sessionDate">
                  <Label>Ngày học</Label>
                  <Input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                  />
                </TextField>

                <TextField fullWidth name="sessionRoom">
                  <Label>Phòng học / Địa điểm</Label>
                  <Input
                    value={sessionRoom}
                    onChange={(e) => setSessionRoom(e.target.value)}
                  />
                </TextField>
              </div>

              {/* Period Selection: Start Period & Period Count */}
              <div className="flex flex-col gap-2 p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold text-neutral-800">1. Chọn Tiết bắt đầu</Label>
                    <select
                      className="h-9 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      value={formStartPeriod}
                      onChange={(e) => {
                        const newStart = Number(e.target.value)
                        setFormStartPeriod(newStart)
                        const maxAvail = getMaxPeriodsAvailable(newStart)
                        if (formPeriodCount > maxAvail) {
                          setFormPeriodCount(maxAvail)
                        }
                      }}
                    >
                      <optgroup label="🌅 Buổi Sáng (07:00 - 11:05)">
                        {SCHOOL_PERIODS.filter((p) => p.session === 'morning').map((p) => (
                          <option key={p.period} value={p.period}>
                            {p.name} ({p.startTime} - {p.endTime})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="☀️ Buổi Chiều (13:30 - 15:55)">
                        {SCHOOL_PERIODS.filter((p) => p.session === 'afternoon').map((p) => (
                          <option key={p.period} value={p.period}>
                            {p.name} ({p.startTime} - {p.endTime})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🌙 Buổi Tối (18:15 - 20:40)">
                        {SCHOOL_PERIODS.filter((p) => p.session === 'night').map((p) => (
                          <option key={p.period} value={p.period}>
                            {p.name} ({p.startTime} - {p.endTime})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold text-neutral-800">2. Số tiết học</Label>
                    <select
                      className="h-9 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      value={formPeriodCount}
                      onChange={(e) => setFormPeriodCount(Number(e.target.value))}
                    >
                      {Array.from(
                        { length: getMaxPeriodsAvailable(formStartPeriod) },
                        (_, idx) => idx + 1
                      ).map((count) => (
                        <option key={count} value={count}>
                          {count} tiết ({count * 45} phút)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Preview Calculated Time */}
                {(() => {
                  const calculated = calculatePeriodTime(formStartPeriod, formPeriodCount)
                  return (
                    <div className="flex items-center gap-2 pt-2 border-t border-neutral-200/70 text-xs">
                      <span className="text-neutral-500 font-medium">Khung giờ tính toán:</span>
                      <span className="font-mono font-bold text-neutral-900 px-2 py-0.5 rounded-md bg-white border border-neutral-200 shadow-2xs">
                        {calculated.startTime} - {calculated.endTime}
                      </span>
                      <span className="text-neutral-600 font-medium">
                        ({calculated.label})
                      </span>
                    </div>
                  )
                })()}
              </div>

              {/* Notes */}
              <TextField fullWidth name="notes">
                <Label>Ghi chú (tuỳ chọn)</Label>
                <Input
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                />
              </TextField>

              {formError && <p className="text-xs text-danger-600 font-medium">{formError}</p>}

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowAddSessionModal(false)}
                >
                  Hủy
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  type="submit"
                  className="rounded-full px-5 bg-black text-white hover:bg-neutral-800"
                  isPending={isSubmitting}
                  isDisabled={
                    availableClassesInForm.length === 0 ||
                    availableLessons.length === 0 ||
                    !formLessonId
                  }
                >
                  Lưu buổi học
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          DELETE SCHEDULE CONFIRMATION MODAL
         ======================================================== */}
      {scheduleToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-neutral-200 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-danger-50 text-danger-600 flex items-center justify-center font-bold text-lg shrink-0">
                ⚠️
              </div>
              <div>
                <h3 className="font-extrabold text-base text-neutral-900">Xóa ca học khỏi lịch?</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Thao tác này sẽ gỡ bỏ ca học khỏi thời khóa biểu.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs">
              <span className="text-neutral-500">Ca học:</span>{' '}
              <strong className="text-neutral-900">{scheduleToDelete.title}</strong>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full text-xs"
                isDisabled={isDeletingSchedule}
                onPress={() => setScheduleToDelete(null)}
              >
                Hủy bỏ
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="rounded-full px-4 bg-danger-600 text-white hover:bg-danger-700 text-xs font-semibold"
                isPending={isDeletingSchedule}
                onPress={confirmDeleteSchedule}
              >
                Xác nhận xóa
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
