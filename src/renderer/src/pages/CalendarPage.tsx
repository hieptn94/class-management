import React, { useState, useEffect } from 'react'
import Calendar from 'react-calendar'
import { Card, Button, Input, TextField, Label } from '@heroui/react'
import { useNavigate } from '@tanstack/react-router'
import {
  SessionScheduleItem,
  ClassItem,
  Curriculum,
  AssignedSubject,
  Subject,
  TemplateSessionItem
} from '../../../../preload'
import { useSemester } from '../context/SemesterContext'

type ValuePiece = Date | null
type Value = ValuePiece | [ValuePiece, ValuePiece]

export const CalendarPage: React.FC = () => {
  const { selectedSemesterId, selectedSemester, semesters } = useSemester()
  const navigate = useNavigate()

  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [schedulesList, setSchedulesList] = useState<SessionScheduleItem[]>([])
  const [classesList, setClassesList] = useState<ClassItem[]>([])
  const [curriculaList, setCurriculaList] = useState<Curriculum[]>([])
  const [allSubjectsList, setAllSubjectsList] = useState<Subject[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Modal State for Adding Schedule to Calendar
  const [showAddSessionModal, setShowAddSessionModal] = useState(false)
  const [formSemesterId, setFormSemesterId] = useState<string>('')
  const [formClassId, setFormClassId] = useState<string>('')
  const [formCurriculumId, setFormCurriculumId] = useState<string>('')
  const [formCurriculumSubjects, setFormCurriculumSubjects] = useState<AssignedSubject[]>([])
  const [formSubjectId, setFormSubjectId] = useState<string>('')

  // Template sessions for selected subject
  const [availableTemplateSessions, setAvailableTemplateSessions] = useState<TemplateSessionItem[]>([])
  const [formSessionId, setFormSessionId] = useState<string>('')
  const [isLoadingTemplateSessions, setIsLoadingTemplateSessions] = useState(false)

  const [sessionDate, setSessionDate] = useState<string>('')
  const [sessionStartTime, setSessionStartTime] = useState<string>('18:00')
  const [sessionEndTime, setSessionEndTime] = useState<string>('20:00')
  const [sessionRoom, setSessionRoom] = useState<string>('')
  const [sessionNotes, setSessionNotes] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Helper date formatter
  const formatDateToIso = (d: Date): string => {
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }

  const loadData = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const semesterFilter = selectedSemesterId !== 'all' ? selectedSemesterId : undefined

      const [schedRes, classRes, currRes, subRes] = await Promise.all([
        window.api.schedules.list({ semesterId: semesterFilter }),
        window.api.classes.list({ semesterId: semesterFilter }),
        window.api.curricula.list(),
        window.api.subjects.list()
      ])

      if (schedRes.success) {
        setSchedulesList(schedRes.schedules)
      }
      if (classRes.success) {
        setClassesList(classRes.classes)
      }
      if (currRes.success) {
        setCurriculaList(currRes.curricula)
      }
      if (subRes.success) {
        setAllSubjectsList(subRes.subjects)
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

  const selectedDateStr = formatDateToIso(selectedDate)
  const selectedDaySchedules = schedulesList.filter((s) => s.date === selectedDateStr)

  // Map dates with schedule count
  const schedulesByDate = schedulesList.reduce<Record<string, SessionScheduleItem[]>>((acc, s) => {
    if (!acc[s.date]) acc[s.date] = []
    acc[s.date].push(s)
    return acc
  }, {})

  const handleDateChange = (val: Value): void => {
    if (val instanceof Date) {
      setSelectedDate(val)
    } else if (Array.isArray(val) && val[0]) {
      setSelectedDate(val[0])
    }
  }

  // Classes filtered by the semester chosen in the modal
  const availableClassesInForm = classesList.filter(
    (c) => !formSemesterId || c.semesterId === formSemesterId
  )

  // Load template sessions when subject changes
  const loadTemplateSessions = async (subjectId: string): Promise<void> => {
    if (!subjectId) {
      setAvailableTemplateSessions([])
      setFormSessionId('')
      return
    }
    try {
      setIsLoadingTemplateSessions(true)
      const res = await window.api.sessions.listBySubject({ subjectId })
      if (res.success && res.sessions.length > 0) {
        setAvailableTemplateSessions(res.sessions)
        setFormSessionId(res.sessions[0].id)
      } else {
        setAvailableTemplateSessions([])
        setFormSessionId('')
      }
    } catch (err) {
      console.error('Lỗi khi tải buổi học mẫu của môn học:', err)
      setAvailableTemplateSessions([])
      setFormSessionId('')
    } finally {
      setIsLoadingTemplateSessions(false)
    }
  }

  // Load subjects for the selected curriculum in form
  const loadCurriculumSubjects = async (curriculumId: string): Promise<string> => {
    if (!curriculumId) {
      setFormCurriculumSubjects([])
      const fallbackSubId = allSubjectsList[0]?.id || ''
      setFormSubjectId(fallbackSubId)
      return fallbackSubId
    }
    try {
      const res = await window.api.curricula.getWithSubjects({ id: curriculumId })
      if (res.success && res.subjects && res.subjects.length > 0) {
        setFormCurriculumSubjects(res.subjects)
        const subId = res.subjects[0].subjectId
        setFormSubjectId(subId)
        return subId
      } else {
        setFormCurriculumSubjects([])
        const fallbackSubId = allSubjectsList[0]?.id || ''
        setFormSubjectId(fallbackSubId)
        return fallbackSubId
      }
    } catch (err) {
      console.error('Lỗi khi tải môn học của chương trình:', err)
      return ''
    }
  }

  const openAddModal = async (dateToUse?: Date): Promise<void> => {
    const d = dateToUse || selectedDate
    setSessionDate(formatDateToIso(d))

    const semId = selectedSemesterId !== 'all' ? selectedSemesterId : semesters[0]?.id || ''
    setFormSemesterId(semId)

    const classesInSem = classesList.filter((c) => !semId || c.semesterId === semId)
    const initialClass = classesInSem[0] || classesList[0]

    let targetSubId = ''
    if (initialClass) {
      setFormClassId(initialClass.id)
      setSessionRoom(initialClass.room || '')
      const currId = initialClass.curriculumId || curriculaList[0]?.id || ''
      setFormCurriculumId(currId)
      targetSubId = await loadCurriculumSubjects(currId)
    } else {
      setFormClassId('')
      const currId = curriculaList[0]?.id || ''
      setFormCurriculumId(currId)
      targetSubId = await loadCurriculumSubjects(currId)
    }

    if (targetSubId) {
      await loadTemplateSessions(targetSubId)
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
    }
  }

  const handleFormClassChange = async (classId: string, customList?: ClassItem[]): Promise<void> => {
    setFormClassId(classId)
    const list = customList || classesList
    const found = list.find((c) => c.id === classId)
    if (found?.room) {
      setSessionRoom(found.room)
    }
    const currId = found?.curriculumId || curriculaList[0]?.id || ''
    setFormCurriculumId(currId)
    const subId = await loadCurriculumSubjects(currId)
    if (subId) {
      await loadTemplateSessions(subId)
    }
  }

  const handleFormSubjectChange = async (subjectId: string): Promise<void> => {
    setFormSubjectId(subjectId)
    await loadTemplateSessions(subjectId)
  }

  const handleCreateSchedule = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setFormError(null)

    if (!formSemesterId) {
      setFormError('Vui lòng chọn kỳ học.')
      return
    }
    if (!formClassId) {
      setFormError('Vui lòng chọn lớp học.')
      return
    }
    if (!formSubjectId) {
      setFormError('Vui lòng chọn môn học.')
      return
    }
    if (!formSessionId) {
      setFormError('Vui lòng chọn bài học (buổi mẫu) để xếp lịch.')
      return
    }
    if (!sessionDate) {
      setFormError('Vui lòng chọn ngày học.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await window.api.schedules.create({
        sessionId: formSessionId,
        classId: formClassId,
        semesterId: formSemesterId,
        curriculumId: formCurriculumId || undefined,
        subjectId: formSubjectId,
        date: sessionDate,
        startTime: sessionStartTime,
        endTime: sessionEndTime,
        room: sessionRoom.trim() || undefined,
        notes: sessionNotes.trim() || undefined,
        status: 'scheduled'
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
    }
  }

  const handleDeleteSchedule = async (scheduleId: string, title: string): Promise<void> => {
    if (confirm(`Bạn có chắc muốn xóa buổi học "${title}" khỏi lịch?`)) {
      const res = await window.api.schedules.delete({ id: scheduleId })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã xóa buổi học "${title}".` })
        await loadData()
      }
    }
  }

  // Format full date in Vietnamese
  const formatVietnameseFullDate = (d: Date): string => {
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
    const dayName = days[d.getDay()]
    const dateNum = d.getDate()
    const monthNum = d.getMonth() + 1
    const year = d.getFullYear()
    return `${dayName}, ngày ${dateNum} tháng ${monthNum}, ${year}`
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

  const selectedClassItem = classesList.find((c) => c.id === formClassId)
  const selectedCurriculumItem = curriculaList.find((c) => c.id === formCurriculumId)

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Lịch học</h1>
              {selectedSemester && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-default-100 text-default-800">
                  {selectedSemester.name}
                </span>
              )}
            </div>
            <p className="text-sm text-default-500">
              Lịch giảng dạy dựa trên bài học trong giáo trình môn học ({schedulesList.length} ca học đã xếp)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="primary"
              className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800"
              onPress={() => openAddModal()}
            >
              + Xếp lịch bài học
            </Button>
          </div>
        </div>

        {/* Status notification */}
        {statusMessage && (
          <div
            className={`p-3 rounded-2xl text-xs font-medium flex items-center justify-between border ${
              statusMessage.type === 'success'
                ? 'bg-success-50/80 text-success-800 border-success-200'
                : 'bg-danger-50/80 text-danger-800 border-danger-200'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-default-400 hover:text-foreground text-xs font-bold px-2"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Main Layout: Left react-calendar + Right Day Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: react-calendar Month View Card */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
          <Card className="rounded-3xl border border-default-200/70 p-6 bg-white shadow-xs">
            <Calendar
              onChange={handleDateChange}
              value={selectedDate}
              locale="vi-VN"
              className="custom-calendar"
              tileContent={({ date, view }) => {
                if (view !== 'month') return null
                const dStr = formatDateToIso(date)
                const daySchedules = schedulesByDate[dStr] || []
                if (daySchedules.length === 0) return null

                const isSelected = dStr === selectedDateStr

                return (
                  <div className="mt-1 flex flex-wrap justify-center gap-1">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-colors ${
                        isSelected
                          ? 'bg-white text-neutral-900 font-extrabold'
                          : 'bg-neutral-900 text-white'
                      }`}
                    >
                      {daySchedules.length} ca
                    </span>
                  </div>
                )
              }}
            />
          </Card>
        </div>

        {/* Right: Selected Day Agenda & Details */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
          <Card className="rounded-3xl border border-default-200/70 p-5 bg-white shadow-xs flex flex-col gap-4 min-h-[460px]">
            {/* Header of selected day */}
            <div className="flex flex-col gap-1 pb-3 border-b border-default-100">
              <span className="text-[11px] font-bold uppercase tracking-wider text-default-400">
                Chi tiết lịch học ngày
              </span>
              <h3 className="font-bold text-base text-foreground tracking-tight">
                {formatVietnameseFullDate(selectedDate)}
              </h3>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-default-500 font-medium">
                  {selectedDaySchedules.length > 0
                    ? `${selectedDaySchedules.length} ca học được xếp lịch`
                    : 'Không có ca học nào'}
                </span>
                <button
                  type="button"
                  onClick={() => openAddModal(selectedDate)}
                  className="text-xs font-semibold text-neutral-900 hover:underline"
                >
                  + Xếp bài vào ngày này
                </button>
              </div>
            </div>

            {/* List of sessions for selected date */}
            {isLoading ? (
              <div className="p-8 text-center text-default-400 text-xs animate-pulse">
                Đang tải lịch học...
              </div>
            ) : selectedDaySchedules.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-2">
                <div className="size-10 rounded-full bg-default-100 flex items-center justify-center text-default-400">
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
                </div>
                <span className="text-xs font-medium text-default-500">
                  Chưa có ca học nào vào ngày này.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs h-7 mt-1"
                  onPress={() => openAddModal(selectedDate)}
                >
                  + Xếp ca học ngay
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 overflow-y-auto max-h-[520px] pr-0.5">
                {selectedDaySchedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className="p-4 rounded-2xl border border-default-200/80 bg-default-50/50 flex flex-col gap-2.5 hover:border-default-300 transition-colors"
                  >
                    {/* Header Row: Subject Badge & Type & Status */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 overflow-hidden">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-neutral-900 text-white shrink-0">
                          {schedule.subjectCode || 'MÔN HỌC'}
                        </span>
                        {getLessonTypeBadge(schedule.lessonType)}
                      </div>

                      <select
                        aria-label="Trạng thái buổi học"
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border-0 cursor-pointer focus:outline-none shrink-0 ${
                          schedule.status === 'completed'
                            ? 'bg-success-100 text-success-800'
                            : schedule.status === 'cancelled'
                              ? 'bg-danger-100 text-danger-800'
                              : 'bg-primary-100 text-primary-800'
                        }`}
                        value={schedule.status}
                        onChange={(e) =>
                          handleUpdateStatus(
                            schedule.id,
                            e.target.value as 'scheduled' | 'completed' | 'cancelled'
                          )
                        }
                      >
                        <option value="scheduled">Đã lên lịch</option>
                        <option value="completed">Đã hoàn thành</option>
                        <option value="cancelled">Đã hoãn/hủy</option>
                      </select>
                    </div>

                    {/* Lesson Title & Session Index */}
                    <div>
                      <h4 className="font-bold text-sm text-foreground line-clamp-2">
                        {schedule.sessionTitle}
                      </h4>
                      <p className="text-[11px] text-default-500 font-medium">
                        Bài {schedule.lessonOrder}: {schedule.lessonTitle}
                      </p>
                    </div>

                    {/* Hierarchy Info: Semester, Class, Curriculum */}
                    <div className="flex flex-col gap-1 text-[11px] text-default-500 bg-white/70 p-2 rounded-xl border border-default-200/50">
                      <div className="flex items-center justify-between">
                        <span>
                          Lớp: <strong className="text-foreground">{schedule.className}</strong> ({schedule.classCode})
                        </span>
                        <span>{schedule.semesterName}</span>
                      </div>
                      {schedule.curriculumName && (
                        <span className="text-default-400 truncate">
                          Lộ trình: {schedule.curriculumName} ({schedule.curriculumCode})
                        </span>
                      )}
                    </div>

                    {/* Time, Room & Actions footer */}
                    <div className="flex items-center justify-between pt-2 border-t border-default-200/60 text-xs">
                      <div className="flex items-center gap-3 text-default-600 font-mono text-[11px] font-semibold">
                        <span>
                          🕒 {schedule.startTime} - {schedule.endTime}
                        </span>
                        <span>📍 {schedule.room || 'Chưa xếp phòng'}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full text-xs h-6 px-2.5 font-medium bg-white"
                          onPress={() => navigate({ to: '/attendance' })}
                        >
                          Điểm danh
                        </Button>
                        <button
                          type="button"
                          title="Xóa buổi học"
                          onClick={() => handleDeleteSchedule(schedule.id, schedule.sessionTitle)}
                          className="size-6 flex items-center justify-center rounded-lg text-default-400 hover:text-danger-600 hover:bg-danger-50 transition-colors"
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
                              d="M6 18 18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Modal: Add Session to Calendar (Multitier hierarchy) */}
      {showAddSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl border border-default-200">
            <h3 className="text-lg font-bold text-foreground">Xếp Lịch Bài Học Lên Lịch</h3>
            <p className="text-xs text-default-500 mb-4">
              Xếp buổi học thực tế dựa trên danh mục bài học và buổi dạy mẫu trong giáo trình.
            </p>

            <form onSubmit={handleCreateSchedule} className="flex flex-col gap-4">
              {/* Step 1: Semester Selection */}
              <div className="flex flex-col gap-1.5">
                <Label>1. Kỳ học áp dụng</Label>
                <select
                  className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  value={formSemesterId}
                  onChange={(e) => handleFormSemesterChange(e.target.value)}
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.year ? `(${s.year})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Class Selection */}
              <div className="flex flex-col gap-1.5">
                <Label>2. Lớp học thực tế</Label>
                {availableClassesInForm.length === 0 ? (
                  <p className="text-xs text-danger-500">
                    Chưa có lớp học nào trong kỳ học này. Vui lòng vào trang "Lớp học" để tạo lớp trước!
                  </p>
                ) : (
                  <select
                    className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    value={formClassId}
                    onChange={(e) => handleFormClassChange(e.target.value)}
                  >
                    {availableClassesInForm.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.code}] {c.name} {c.room ? `• ${c.room}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Step 3: Curriculum Info Banner */}
              {selectedCurriculumItem && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-default-100/70 border border-default-200/60 text-xs">
                  <span className="font-bold text-default-500">Khung đào tạo:</span>
                  <span className="font-semibold text-foreground">
                    {selectedCurriculumItem.name} ({selectedCurriculumItem.code})
                  </span>
                </div>
              )}

              {/* Step 4: Subject Selection within Curriculum */}
              <div className="flex flex-col gap-1.5">
                <Label>3. Môn học trong chương trình đào tạo</Label>
                {formCurriculumSubjects.length > 0 ? (
                  <select
                    className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    value={formSubjectId}
                    onChange={(e) => handleFormSubjectChange(e.target.value)}
                  >
                    {formCurriculumSubjects.map((sub) => (
                      <option key={sub.subjectId} value={sub.subjectId}>
                        [Giai đoạn {sub.stageOrder}] [{sub.subjectCode}] {sub.subjectName} ({sub.subjectPeriods} buổi)
                      </option>
                    ))}
                  </select>
                ) : allSubjectsList.length > 0 ? (
                  <select
                    className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    value={formSubjectId}
                    onChange={(e) => handleFormSubjectChange(e.target.value)}
                  >
                    {allSubjectsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code}] {s.name} ({s.periods} buổi)
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-danger-500">
                    Chưa có môn học nào trong hệ thống.
                  </p>
                )}
              </div>

              {/* Step 5: Select Lesson / Template Session to Schedule */}
              <div className="flex flex-col gap-1.5">
                <Label>4. Bài học / Buổi dạy mẫu trong giáo trình</Label>
                {isLoadingTemplateSessions ? (
                  <p className="text-xs text-default-400 animate-pulse">Đang tải danh mục bài học...</p>
                ) : availableTemplateSessions.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    Môn học này chưa có bài học nào trong giáo trình. Vui lòng vào trang <strong>Môn học</strong> để thêm bài học (Lý thuyết / Thực hành / Kiểm tra) trước khi xếp lịch!
                  </div>
                ) : (
                  <select
                    className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    value={formSessionId}
                    onChange={(e) => setFormSessionId(e.target.value)}
                  >
                    {availableTemplateSessions.map((ts) => {
                      const typeLabel =
                        ts.lessonType === 'theory'
                          ? '📘 Lý thuyết'
                          : ts.lessonType === 'practice'
                            ? '💻 Thực hành'
                            : '📝 Kiểm tra'

                      return (
                        <option key={ts.id} value={ts.id}>
                          [{typeLabel}] Bài {ts.lessonOrder}: {ts.lessonTitle} — {ts.title}
                        </option>
                      )
                    })}
                  </select>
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
                    placeholder="VD: Phòng 201, Lab 01..."
                    value={sessionRoom}
                    onChange={(e) => setSessionRoom(e.target.value)}
                  />
                </TextField>
              </div>

              {/* Start & End Time */}
              <div className="grid grid-cols-2 gap-3">
                <TextField isRequired fullWidth name="startTime">
                  <Label>Giờ bắt đầu</Label>
                  <Input
                    type="time"
                    value={sessionStartTime}
                    onChange={(e) => setSessionStartTime(e.target.value)}
                  />
                </TextField>

                <TextField isRequired fullWidth name="endTime">
                  <Label>Giờ kết thúc</Label>
                  <Input
                    type="time"
                    value={sessionEndTime}
                    onChange={(e) => setSessionEndTime(e.target.value)}
                  />
                </TextField>
              </div>

              {/* Notes */}
              <TextField fullWidth name="notes">
                <Label>Ghi chú (tuỳ chọn)</Label>
                <Input
                  placeholder="Ghi chú thiết bị, bài tập về nhà..."
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                />
              </TextField>

              {formError && (
                <p className="text-xs text-danger-600 font-medium">{formError}</p>
              )}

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
                    availableTemplateSessions.length === 0 ||
                    !formSessionId
                  }
                >
                  Lưu buổi học
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
