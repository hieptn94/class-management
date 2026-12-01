import React, { useState, useEffect } from 'react'
import { Card, Button, Input, Label, ComboBox, ListBox, Dropdown, Switch } from '@heroui/react'
import { useRouterState, useNavigate } from '@tanstack/react-router'
import { useSemester } from '../context/SemesterContext'
import {
  ClassItem,
  SessionScheduleItem,
  AttendanceRosterItem,
  AttendanceSummary,
  AttendanceClassSessionItem,
  TeacherProfile
} from '../../../../preload'

export const AttendancePage: React.FC = () => {
  const { semesters, selectedSemesterId, setSelectedSemesterId } = useSemester()
  const routerState = useRouterState()
  const navigate = useNavigate()

  // Parse search params (?scheduleId=... or ?classId=...)
  const searchParams = new URLSearchParams(routerState.location.search)
  const initialScheduleId = searchParams.get('scheduleId') || ''
  const initialClassId = searchParams.get('classId') || ''

  // Dropdown states
  const [classesList, setClassesList] = useState<ClassItem[]>([])
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId)
  const [sessionsList, setSessionsList] = useState<AttendanceClassSessionItem[]>([])
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(initialScheduleId)

  // Current session & roster data
  const [sessionData, setSessionData] = useState<SessionScheduleItem | null>(null)
  const [roster, setRoster] = useState<AttendanceRosterItem[]>([])
  const [summary, setSummary] = useState<AttendanceSummary | null>(null)
  const [activeTab, setActiveTab] = useState<'lesson' | 'students'>('students')

  // Overall session evaluation & notes
  const [overallEvaluation, setOverallEvaluation] = useState<'good' | 'pass' | 'fail' | null>(null)
  const [sessionNotes, setSessionNotes] = useState<string>('')

  // Teacher change modal state
  const [showChangeTeacherModal, setShowChangeTeacherModal] = useState(false)
  const [teachersList, setTeachersList] = useState<TeacherProfile[]>([])
  const [selectedNewTeacherId, setSelectedNewTeacherId] = useState<string>('')
  const [isChangingTeacher, setIsChangingTeacher] = useState(false)

  // Attendance & Evaluation Modal for individual student
  const [editingStudent, setEditingStudent] = useState<AttendanceRosterItem | null>(null)
  const [modalStatus, setModalStatus] = useState<'present' | 'absent'>('present')
  const [modalEvaluation, setModalEvaluation] = useState<'good' | 'pass' | 'fail' | null>('pass')
  const [modalAbsentReason, setModalAbsentReason] = useState<string>('')
  const [modalAbsentNotes, setModalAbsentNotes] = useState<string>('')
  const [modalPresentRemarks, setModalPresentRemarks] = useState<string>('')
  const [modalError, setModalError] = useState<string | null>(null)

  // UI States
  const [isLoadingClasses, setIsLoadingClasses] = useState(false)
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)
  const [isLoadingRoster, setIsLoadingRoster] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'present' | 'absent'>('all')
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Helper check: Check if attendance can be modified
  const isAttendanceEditable = (): boolean => {
    if (!sessionData) return false
    if (sessionData.status === 'completed') return false
    const endTimeStr = sessionData.endTime || sessionData.startTime || '23:59'
    const sessionEndDateTime = new Date(`${sessionData.date}T${endTimeStr}:00`)
    return sessionEndDateTime >= new Date()
  }

  const showToast = (message: string, type: 'success' | 'error' = 'success'): void => {
    setToast({ type, message })
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current))
    }, 4500)
  }

  // Preset Remarks
  const traineePresetRemarks = [
    'Nắm chắc bài',
    'Thực hành tốt',
    'Tác phong nghiêm túc',
    'Cần rèn luyện thêm'
  ]

  const absencePresetReasons = [
    'Trực ban đơn vị',
    'Ốm đau / Quân y',
    'Công tác đột xuất',
    'Lý do gia đình'
  ]

  const sessionPresetNotes = [
    '100% quân số đúng giờ, chấp hành tốt kỷ luật thao trường',
    'Hoàn thành tốt mục tiêu giáo trình đề ra',
    'Bảo đảm an toàn tuyệt đối về người và vũ khí trang bị'
  ]

  // 1. Load classes for the active semester
  const loadClasses = async (): Promise<void> => {
    try {
      setIsLoadingClasses(true)
      const semFilter = selectedSemesterId !== 'all' ? selectedSemesterId : undefined
      const res = await window.api.classes.list({ semesterId: semFilter })
      if (res.success) {
        setClassesList(res.classes)
        if (res.classes.length > 0) {
          const match = res.classes.find((c) => c.id === selectedClassId)
          if (!match && !initialScheduleId) {
            setSelectedClassId(res.classes[0].id)
          }
        } else {
          setSelectedClassId('')
        }
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách lớp:', err)
    } finally {
      setIsLoadingClasses(false)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [selectedSemesterId])

  // 2. Load sessions for the selected class
  const loadClassSessions = async (classId: string): Promise<void> => {
    if (!classId) {
      setSessionsList([])
      return
    }
    try {
      setIsLoadingSessions(true)
      const res = await window.api.attendance.listClassSessions({ classId })
      if (res.success) {
        setSessionsList(res.sessions)
        if (res.sessions.length > 0) {
          const match = res.sessions.find((s) => s.id === selectedScheduleId)
          if (!match && !initialScheduleId) {
            setSelectedScheduleId(res.sessions[0].id)
          }
        } else {
          setSelectedScheduleId('')
          setSessionData(null)
          setRoster([])
        }
      }
    } catch (err) {
      console.error('Lỗi khi tải buổi học:', err)
    } finally {
      setIsLoadingSessions(false)
    }
  }

  useEffect(() => {
    if (selectedClassId) {
      loadClassSessions(selectedClassId)
    }
  }, [selectedClassId])

  // 3. Load attendance roster when selectedScheduleId changes
  const loadSessionRoster = async (scheduleId: string): Promise<void> => {
    if (!scheduleId) return
    try {
      setIsLoadingRoster(true)
      setStatusMessage(null)
      setValidationErrors({})
      const res = await window.api.attendance.getSessionRoster({ scheduleId })
      if (res.success && res.session) {
        setSessionData(res.session)
        setRoster(res.roster || [])
        setSummary(res.summary || null)
        setSessionNotes(res.session.notes || '')
        setOverallEvaluation(res.session.evaluation || null)

        // Sync classId and semesterId if direct linked
        if (res.session.classId && res.session.classId !== selectedClassId) {
          setSelectedClassId(res.session.classId)
        }
        if (res.session.semesterId && res.session.semesterId !== selectedSemesterId) {
          setSelectedSemesterId(res.session.semesterId)
        }
      } else {
        setStatusMessage({ type: 'error', text: res.error || 'Không tải được danh sách điểm danh.' })
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách điểm danh:', err)
      setStatusMessage({ type: 'error', text: 'Có lỗi xảy ra khi kết nối dữ liệu.' })
    } finally {
      setIsLoadingRoster(false)
    }
  }

  useEffect(() => {
    if (selectedScheduleId) {
      loadSessionRoster(selectedScheduleId)
    }
  }, [selectedScheduleId])

  // 4. Load teachers list for changing teacher
  const loadTeachers = async (): Promise<void> => {
    try {
      const res = await window.api.teachers.list()
      if (res.success) {
        setTeachersList(res.teachers)
        if (res.teachers.length > 0 && !selectedNewTeacherId) {
          setSelectedNewTeacherId(res.teachers[0].id)
        }
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách giáo viên:', err)
    }
  }

  // Handlers for individual trainee attendance
  const updateStudentStatus = (studentId: string, status: 'present' | 'absent'): void => {
    setRoster((prev) =>
      prev.map((item) => {
        if (item.studentId !== studentId) return item
        // If changed to present, restore evaluation to 'pass' if null
        // If changed to absent, evaluation becomes null and clear remarks if empty
        return {
          ...item,
          status,
          evaluation: status === 'absent' ? null : item.evaluation || 'pass'
        }
      })
    )
    // Clear validation error if status changed
    if (validationErrors[studentId]) {
      setValidationErrors((prev) => {
        const next = { ...prev }
        delete next[studentId]
        return next
      })
    }
  }

  const updateStudentRemarks = (studentId: string, remarks: string): void => {
    setRoster((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, remarks } : item))
    )
    if (validationErrors[studentId] && remarks.trim()) {
      setValidationErrors((prev) => {
        const next = { ...prev }
        delete next[studentId]
        return next
      })
    }
  }

  const setStudentRemarkPreset = (studentId: string, text: string): void => {
    setRoster((prev) =>
      prev.map((item) => {
        if (item.studentId !== studentId) return item
        const existing = item.remarks.trim()
        const newRemarks = existing ? `${existing}; ${text}` : text
        return { ...item, remarks: newRemarks }
      })
    )
    if (validationErrors[studentId]) {
      setValidationErrors((prev) => {
        const next = { ...prev }
        delete next[studentId]
        return next
      })
    }
  }

  const updateStudentEvaluation = (
    studentId: string,
    evaluation: 'good' | 'pass' | 'fail'
  ): void => {
    setRoster((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, evaluation } : item))
    )
  }

  // Open modal for student attendance & evaluation
  const handleOpenAttendanceModal = (trainee: AttendanceRosterItem): void => {
    setEditingStudent(trainee)
    setModalStatus(trainee.status)
    setModalError(null)

    if (trainee.status === 'absent') {
      setModalEvaluation(null)
      const parts = (trainee.remarks || '').split(' - ')
      setModalAbsentReason(parts[0] || '')
      setModalAbsentNotes(parts.slice(1).join(' - ') || '')
      setModalPresentRemarks('')
    } else {
      setModalEvaluation(trainee.evaluation || 'pass')
      setModalPresentRemarks(trainee.remarks || '')
      setModalAbsentReason('')
      setModalAbsentNotes('')
    }
  }

  // Save student attendance from modal
  const handleSaveStudentModal = async (): Promise<void> => {
    if (!editingStudent || !selectedScheduleId) return

    let updatedRecord: {
      status: 'present' | 'absent'
      evaluation: 'good' | 'pass' | 'fail' | null
      remarks: string
    }

    if (modalStatus === 'absent') {
      const reasonTrimmed = modalAbsentReason.trim()
      if (!reasonTrimmed) {
        setModalError('Bắt buộc nhập lý do vắng mặt')
        return
      }
      const notesTrimmed = modalAbsentNotes.trim()
      const combinedRemarks = notesTrimmed ? `${reasonTrimmed} - ${notesTrimmed}` : reasonTrimmed

      updatedRecord = {
        status: 'absent',
        evaluation: null,
        remarks: combinedRemarks
      }
    } else {
      updatedRecord = {
        status: 'present',
        evaluation: modalEvaluation || 'pass',
        remarks: modalPresentRemarks.trim()
      }
    }

    const updatedRoster = roster.map((item) =>
      item.studentId === editingStudent.studentId
        ? {
            ...item,
            ...updatedRecord
          }
        : item
    )
    setRoster(updatedRoster)

    if (validationErrors[editingStudent.studentId]) {
      setValidationErrors((prev) => {
        const next = { ...prev }
        delete next[editingStudent.studentId]
        return next
      })
    }

    const targetStudentName = editingStudent.studentName
    setEditingStudent(null)

    // Persist directly to database
    try {
      const recordsToSave = updatedRoster.map((item) => ({
        studentId: item.studentId,
        status: item.status,
        remarks: item.remarks,
        evaluation: item.status === 'absent' ? null : item.evaluation || 'pass'
      }))

      await window.api.attendance.save({
        scheduleId: selectedScheduleId,
        sessionNotes,
        overallEvaluation,
        markCompleted: sessionData?.status === 'completed',
        records: recordsToSave
      })
      const successText = `Đã cập nhật điểm danh cho học viên ${targetStudentName}.`
      setStatusMessage({
        type: 'success',
        text: successText
      })
      showToast(successText, 'success')
      if (sessionData?.status === 'completed') {
        await loadSessionRoster(selectedScheduleId)
      }
    } catch (err) {
      console.error('Lỗi khi lưu điểm danh học viên:', err)
      showToast('Có lỗi xảy ra khi lưu điểm danh học viên.', 'error')
    }
  }

  // Bulk action: Mark All Present
  const handleMarkAllPresent = (): void => {
    setRoster((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'present',
        evaluation: item.evaluation || 'pass'
      }))
    )
    setValidationErrors({})
  }

  // Handle Changing Teacher
  const openChangeTeacherDialog = async (): Promise<void> => {
    await loadTeachers()
    setShowChangeTeacherModal(true)
  }

  const handleChangeTeacherSubmit = async (): Promise<void> => {
    if (!selectedScheduleId || !selectedNewTeacherId) return
    try {
      setIsChangingTeacher(true)
      setStatusMessage(null)
      const res = await window.api.attendance.changeTeacher({
        scheduleId: selectedScheduleId,
        newTeacherProfileId: selectedNewTeacherId
      })
      if (res.success) {
        setShowChangeTeacherModal(false)
        const msg = res.message || 'Đã đổi giáo viên phụ trách thành công.'
        setStatusMessage({
          type: 'success',
          text: msg
        })
        showToast(msg, 'success')
        await loadSessionRoster(selectedScheduleId)
      } else {
        const err = res.error || 'Không thể đổi giáo viên.'
        setStatusMessage({
          type: 'error',
          text: err
        })
        showToast(err, 'error')
      }
    } catch (err) {
      console.error('Lỗi khi đổi giáo viên:', err)
      const errMsg = 'Có lỗi xảy ra khi đổi giáo viên.'
      setStatusMessage({ type: 'error', text: errMsg })
      showToast(errMsg, 'error')
    } finally {
      setIsChangingTeacher(false)
    }
  }

  // Save attendance & evaluation with validation
  const handleSaveAttendance = async (markAsCompleted = false): Promise<void> => {
    if (!selectedScheduleId || roster.length === 0) return

    // Validate Rule: If absent, must provide reason in remarks
    const errors: Record<string, string> = {}
    for (const item of roster) {
      if (item.status === 'absent' && !item.remarks?.trim()) {
        errors[item.studentId] = 'Bắt buộc nhập lý do vắng mặt'
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      setActiveTab('students')
      const errText = 'Vui lòng nhập lý do cho tất cả học viên vắng mặt trước khi hoàn thành.'
      setStatusMessage({
        type: 'error',
        text: errText
      })
      showToast(errText, 'error')
      return
    }

    try {
      setIsSaving(true)
      setStatusMessage(null)

      // Rule: If present and no evaluation selected, default to 'pass'
      const recordsToSave = roster.map((item) => ({
        studentId: item.studentId,
        status: item.status,
        remarks: item.remarks,
        evaluation: item.status === 'absent' ? null : item.evaluation || 'pass'
      }))

      const payload = {
        scheduleId: selectedScheduleId,
        sessionNotes,
        overallEvaluation,
        markCompleted: markAsCompleted,
        records: recordsToSave
      }

      const res = await window.api.attendance.save(payload)
      if (res.success) {
        const msg = markAsCompleted
          ? `Đã hoàn thành buổi học và lưu kết quả cho ${res.savedCount || roster.length} học viên!`
          : `Đã lưu kết quả điểm danh cho ${res.savedCount || roster.length} học viên thành công!`
        setStatusMessage({
          type: 'success',
          text: msg
        })
        showToast(msg, 'success')
        await loadSessionRoster(selectedScheduleId)
        if (selectedClassId) {
          await loadClassSessions(selectedClassId)
        }
      } else {
        const errText = res.error || 'Lỗi khi lưu điểm danh.'
        setStatusMessage({ type: 'error', text: errText })
        showToast(errText, 'error')
      }
    } catch (err) {
      console.error('Lỗi lưu điểm danh:', err)
      setStatusMessage({ type: 'error', text: 'Có lỗi xảy ra khi lưu điểm danh.' })
    } finally {
      setIsSaving(false)
    }
  }

  // Filter roster
  const filteredRoster = roster.filter((item) => {
    const matchesSearch = item.studentName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus
    return matchesSearch && matchesStatus
  })

  // Dynamic live summary counts
  const liveTotal = roster.length
  const livePresent = roster.filter((r) => r.status === 'present').length
  const liveAbsent = roster.filter((r) => r.status === 'absent').length
  const liveGood = roster.filter((r) => r.status === 'present' && r.evaluation === 'good').length
  const livePass = roster.filter((r) => r.status === 'present' && (r.evaluation === 'pass' || !r.evaluation)).length
  const liveFail = roster.filter((r) => r.status === 'present' && r.evaluation === 'fail').length
  const liveRate = liveTotal > 0 ? Math.round((livePresent / liveTotal) * 100) : 0

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-16">
      {/* Floating Toast Notification (Always visible at viewport top-right) */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3.5 bg-neutral-950 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-neutral-800 max-w-md animate-in fade-in slide-in-from-top-3 duration-200">
          <div
            className={`size-3 rounded-full shrink-0 ${
              toast.type === 'success'
                ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
                : 'bg-rose-400 shadow-sm shadow-rose-400/50'
            }`}
          />
          <div className="flex flex-col flex-1 pr-2">
            <span className="text-xs font-bold text-white tracking-wide">
              {toast.type === 'success' ? 'Thành công' : 'Thông báo'}
            </span>
            <span className="text-xs text-neutral-300 leading-snug mt-0.5">
              {toast.message}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-neutral-400 hover:text-white text-xs font-bold p-1 rounded-md hover:bg-neutral-800 transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header & Navigation */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full h-8 px-3 text-xs font-medium text-default-600 hover:text-foreground border-default-200"
              onPress={() => navigate({ to: '/calendar' })}
            >
              ← Quay lại Lịch học
            </Button>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Thông tin Buổi học & Điểm danh
            </h1>
          </div>

          {/* Header Action Buttons */}
          {selectedScheduleId && sessionData && (
            <div className="flex items-center gap-2">
              {/* Change Teacher Action Button */}
              <Button
                variant="outline"
                size="sm"
                className={`rounded-full px-4 text-xs font-semibold h-8 border-default-300 ${
                  sessionData.canChangeTeacher
                    ? 'text-foreground hover:bg-default-100'
                    : 'opacity-50 cursor-not-allowed text-default-400'
                }`}
                onPress={openChangeTeacherDialog}
                disabled={!sessionData.canChangeTeacher}
                title={
                  sessionData.canChangeTeacher
                    ? 'Đổi giáo viên phụ trách buổi học'
                    : 'Chỉ được phép đổi giáo viên trước thời gian buổi học bắt đầu.'
                }
              >
                Đổi giáo viên
              </Button>

              {/* Complete Session Action Button - Only enabled when session can be edited */}
              {sessionData.status !== 'completed' && isAttendanceEditable() && (
                <Button
                  variant="primary"
                  size="sm"
                  className="rounded-full px-5 bg-black hover:bg-neutral-800 text-white font-semibold text-xs h-8 shadow-sm"
                  onPress={() => handleSaveAttendance(true)}
                  disabled={isSaving}
                >
                  {isSaving ? 'Đang lưu...' : 'Hoàn thành buổi học'}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Read-only Banner when session is completed or past time */}
        {selectedScheduleId && sessionData && !isAttendanceEditable() && (
          <div className="p-3.5 rounded-2xl text-xs font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200/80 flex items-center gap-2.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 text-neutral-600 shrink-0"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>
              {sessionData.status === 'completed'
                ? 'Buổi học này đã hoàn thành. Điểm danh và đánh giá ở chế độ chỉ đọc.'
                : 'Thời gian buổi học đã qua. Không thể cập nhật hoặc sửa đổi điểm danh.'}
            </span>
          </div>
        )}

        {/* Status notification */}
        {statusMessage && (
          <div
            className={`p-3 rounded-2xl text-xs font-medium flex items-center justify-between border ${
              statusMessage.type === 'success'
                ? 'bg-success-50 text-success-800 border-success-200'
                : 'bg-danger-50 text-danger-800 border-danger-200'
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

        {/* Top Selectors Bar: Course, Class, Session */}
        <Card className="p-4 rounded-3xl border border-default-200/80 bg-white shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Course Selector (ComboBox) */}
            <ComboBox
              fullWidth
              isDisabled={Boolean(selectedScheduleId && sessionData)}
              selectedKey={selectedSemesterId}
              onSelectionChange={(key) => setSelectedSemesterId(key ? String(key) : 'all')}
            >
              <Label>Khóa học</Label>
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
                    <ListBox.Item key={s.id} id={s.id} textValue={`${s.name} ${s.year ? `(${s.year})` : ''}`}>
                      <span className="text-xs font-medium">{s.name} {s.year ? `(${s.year})` : ''}</span>
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </ComboBox.Popover>
            </ComboBox>

            {/* Class Selector (ComboBox) */}
            <ComboBox
              fullWidth
              isDisabled={Boolean(selectedScheduleId && sessionData)}
              selectedKey={selectedClassId || null}
              onSelectionChange={(key) => setSelectedClassId(key ? String(key) : '')}
            >
              <Label>Lớp học</Label>
              <ComboBox.InputGroup>
                <Input />
                <ComboBox.Trigger />
              </ComboBox.InputGroup>
              <ComboBox.Popover>
                <ListBox>
                  {classesList.map((c) => (
                    <ListBox.Item key={c.id} id={c.id} textValue={`[${c.code}] ${c.name}`}>
                      <div className="flex flex-col text-xs">
                        <span className="font-semibold text-foreground">{c.name}</span>
                        <span className="text-[10px] text-default-400 font-mono">Mã: {c.code}</span>
                      </div>
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </ComboBox.Popover>
            </ComboBox>

            {/* Session Selector (ComboBox) */}
            <ComboBox
              fullWidth
              isDisabled={Boolean(selectedScheduleId && sessionData)}
              selectedKey={selectedScheduleId || null}
              onSelectionChange={(key) => setSelectedScheduleId(key ? String(key) : '')}
            >
              <Label>Lịch học</Label>
              <ComboBox.InputGroup>
                <Input />
                <ComboBox.Trigger />
              </ComboBox.InputGroup>
              <ComboBox.Popover>
                <ListBox>
                  {sessionsList.map((s) => (
                    <ListBox.Item
                      key={s.id}
                      id={s.id}
                      textValue={`${s.date} ${s.startTime} - ${s.lessonTitle} (${s.sessionIndex}/${s.lessonSessionCount})`}
                    >
                      <div className="flex flex-col text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {s.date} ({s.startTime} - {s.endTime})
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold border ${
                              s.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-default-100 text-default-600 border-default-200'
                            }`}
                          >
                            {s.status === 'completed' ? 'Đã hoàn thành' : 'Đang lên lịch'}
                          </span>
                        </div>
                        <span className="text-[11px] text-default-500 line-clamp-1">
                          {s.lessonTitle} (Buổi {s.sessionIndex}/{s.lessonSessionCount})
                        </span>
                      </div>
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </ComboBox.Popover>
            </ComboBox>
          </div>
        </Card>
      </div>

      {/* Main Content Area */}
      {!selectedScheduleId || !sessionData ? (
        <Card className="p-16 rounded-3xl border border-default-200/70 bg-white text-center flex flex-col items-center justify-center gap-3">
          <h3 className="font-bold text-base text-foreground">Chưa chọn buổi học</h3>
          <p className="text-xs text-default-500 max-w-md">
            Vui lòng chọn khóa học, lớp học và buổi học ở thanh điều khiển phía trên hoặc bấm vào từng ca học trên màn hình Lịch học.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Section 1: Thông tin cơ bản buổi học */}
          <Card className="p-6 rounded-3xl border border-default-200/80 bg-white shadow-xs flex flex-col gap-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-neutral-900 text-white">
                    {sessionData.classCode}
                  </span>
                  <span className="font-semibold text-sm text-foreground">
                    {sessionData.className}
                  </span>
                  <span className="text-default-400">•</span>
                  <span className="text-xs text-default-600 font-medium">
                    {sessionData.subjectName}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-foreground mt-0.5">
                  Bài {sessionData.lessonOrder}: {sessionData.lessonTitle}{' '}
                  <span className="text-xs font-normal text-default-500 font-mono">
                    (Buổi {sessionData.sessionIndex}/{sessionData.lessonSessionCount})
                  </span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs text-default-600 pt-2">
                  <div>
                    <span className="text-default-400 block text-[11px]">Khóa học:</span>
                    <span className="font-medium text-foreground">{sessionData.semesterName}</span>
                  </div>
                  <div>
                    <span className="text-default-400 block text-[11px]">Thời gian:</span>
                    <span className="font-medium text-foreground">{sessionData.date} ({sessionData.startTime} - {sessionData.endTime})</span>
                  </div>
                  <div>
                    <span className="text-default-400 block text-[11px]">Địa điểm:</span>
                    <span className="font-medium text-foreground">{sessionData.room || 'Thao trường 1'}</span>
                  </div>
                  <div>
                    <span className="text-default-400 block text-[11px]">Giáo viên phụ trách:</span>
                    <span className="font-bold text-foreground">
                      {sessionData.teacherName || 'Quản trị viên Hệ thống'}
                    </span>
                  </div>
                  <div>
                    <span className="text-default-400 block text-[11px]">Trạng thái:</span>
                    <div className="mt-0.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          sessionData.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : sessionData.status === 'cancelled'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            sessionData.status === 'completed'
                              ? 'bg-emerald-600'
                              : sessionData.status === 'cancelled'
                                ? 'bg-rose-600'
                                : 'bg-neutral-500'
                          }`}
                        />
                        {sessionData.status === 'completed'
                          ? 'Đã hoàn thành'
                          : sessionData.status === 'cancelled'
                            ? 'Đã hoãn / hủy'
                            : 'Đang lên lịch'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status & Overall Session Evaluation */}
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    sessionData.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                  }`}
                >
                  {sessionData.status === 'completed' ? 'Đã hoàn thành' : 'Đang lên lịch'}
                </span>

                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-xs font-semibold text-default-600">Đánh giá chung:</span>
                  <div className="inline-flex rounded-xl p-0.5 bg-default-100 border border-default-200/60">
                    <button
                      type="button"
                      onClick={() => setOverallEvaluation('good')}
                      className={`px-2.5 py-0.5 text-xs font-semibold rounded-lg transition-all ${
                        overallEvaluation === 'good'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'text-default-600 hover:text-foreground'
                      }`}
                    >
                      Tốt
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverallEvaluation('pass')}
                      className={`px-2.5 py-0.5 text-xs font-semibold rounded-lg transition-all ${
                        overallEvaluation === 'pass'
                          ? 'bg-neutral-900 text-white shadow-xs'
                          : 'text-default-600 hover:text-foreground'
                      }`}
                    >
                      Đạt
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverallEvaluation('fail')}
                      className={`px-2.5 py-0.5 text-xs font-semibold rounded-lg transition-all ${
                        overallEvaluation === 'fail'
                          ? 'bg-rose-700 text-white shadow-xs'
                          : 'text-default-600 hover:text-foreground'
                      }`}
                    >
                      Không đạt
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick KPI Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-default-100 text-xs">
              <div className="p-3 rounded-2xl bg-default-50 border border-default-100">
                <span className="text-default-500 font-medium">Tổng quân số</span>
                <span className="text-xl font-bold text-foreground block mt-0.5">{liveTotal}</span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                <span className="text-emerald-700 font-medium">Có mặt</span>
                <span className="text-xl font-bold text-emerald-800 block mt-0.5">{livePresent}</span>
              </div>
              <div className="p-3 rounded-2xl bg-rose-50/50 border border-rose-100">
                <span className="text-rose-700 font-medium">Vắng mặt</span>
                <span className="text-xl font-bold text-rose-800 block mt-0.5">{liveAbsent}</span>
              </div>
              <div className="p-3 rounded-2xl bg-neutral-50 border border-neutral-200">
                <span className="text-neutral-600 font-medium">Đánh giá Đạt / Tốt</span>
                <span className="text-xl font-bold text-foreground block mt-0.5">
                  {livePass + liveGood} / {livePresent}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-default-50 border border-default-100">
                <span className="text-default-500 font-medium">Tỷ lệ chuyên cần</span>
                <span className="text-xl font-bold text-foreground block mt-0.5">{liveRate}%</span>
              </div>
            </div>
          </Card>

          {/* Section 2: Tabs (Bài học & Danh sách học viên) */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 border-b border-default-200/80 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab('students')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  activeTab === 'students'
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-default-600 hover:text-foreground hover:bg-default-100'
                }`}
              >
                Danh sách học viên & Điểm danh ({liveTotal})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('lesson')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  activeTab === 'lesson'
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-default-600 hover:text-foreground hover:bg-default-100'
                }`}
              >
                Bài học & Nội dung giáo trình
              </button>
            </div>

            {/* TAB 1: BÀI HỌC (Lesson content & Teacher Notes) */}
            {activeTab === 'lesson' && (
              <Card className="p-6 rounded-3xl border border-default-200/80 bg-white shadow-xs flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-default-100 text-default-800">
                      Loại bài: {sessionData.lessonType === 'theory' ? 'Lý thuyết' : sessionData.lessonType === 'practice' ? 'Thực hành' : 'Kiểm tra'}
                    </span>
                    <span className="text-xs text-default-400 font-mono">
                      Thời lượng giáo trình: {sessionData.lessonSessionCount} buổi
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-foreground">
                    Bài {sessionData.lessonOrder}: {sessionData.lessonTitle}
                  </h3>
                  {sessionData.lessonDescription ? (
                    <p className="text-xs text-default-600 leading-relaxed bg-default-50 p-4 rounded-2xl border border-default-100">
                      {sessionData.lessonDescription}
                    </p>
                  ) : (
                    <p className="text-xs text-default-400 italic">Chưa có mô tả chi tiết giáo trình cho bài học này.</p>
                  )}
                </div>

                {/* Session General Notes from Instructor (Optional) */}
                <div className="flex flex-col gap-3 pt-3 border-t border-default-100">
                  <div>
                    <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">
                      Ghi chú / Nhận xét tổng thể buổi học (Tùy chọn)
                    </h4>
                    <p className="text-xs text-default-500">
                      Ghi chú của giáo viên về chất lượng phân đội, an toàn thao trường và tiến độ bài giảng.
                    </p>
                  </div>

                  <textarea
                    rows={3}
                    disabled={!isAttendanceEditable()}
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    className="w-full rounded-2xl border border-default-200 bg-white p-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900 disabled:bg-neutral-50 disabled:text-neutral-500"
                  />

                  {/* Quick Preset Notes (No icons) */}
                  {isAttendanceEditable() && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-default-400 font-medium">Gợi ý nhanh:</span>
                      {sessionPresetNotes.map((note) => (
                        <button
                          key={note}
                          type="button"
                          onClick={() => {
                            const existing = sessionNotes.trim()
                            setSessionNotes(existing ? `${existing}\n- ${note}` : `- ${note}`)
                          }}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-default-100 hover:bg-default-200 text-default-700 transition-colors"
                        >
                          + {note}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* TAB 2: DANH SÁCH HỌC VIÊN (Student Roster, Attendance & Evaluation) */}
            {activeTab === 'students' && (
              <div className="flex flex-col gap-4">
                {/* Action Sub-Toolbar: Bulk mark & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFilterStatus('all')}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors ${
                        filterStatus === 'all'
                          ? 'bg-neutral-900 text-white'
                          : 'bg-white text-default-600 hover:bg-default-100 border border-default-200'
                      }`}
                    >
                      Tất cả ({liveTotal})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterStatus('present')}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors ${
                        filterStatus === 'present'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
                      }`}
                    >
                      Có mặt ({livePresent})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterStatus('absent')}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors ${
                        filterStatus === 'absent'
                          ? 'bg-rose-700 text-white'
                          : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
                      }`}
                    >
                      Vắng mặt ({liveAbsent})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-48">
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        size="sm"
                      />
                    </div>
                    {isAttendanceEditable() && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full text-xs font-semibold h-8 border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                        onPress={handleMarkAllPresent}
                      >
                        Tất cả có mặt
                      </Button>
                    )}
                  </div>
                </div>

                {/* Trainee Roster Table */}
                <Card className="rounded-3xl border border-default-200/80 overflow-hidden bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-default-50/80 border-b border-default-200/70 text-default-500 uppercase tracking-wider font-semibold">
                        <tr>
                          <th className="px-5 py-3.5 w-16 text-center">STT</th>
                          <th className="px-5 py-3.5 w-72">Tên</th>
                          <th className="px-5 py-3.5">Ghi chú</th>
                          <th className="px-5 py-3.5 w-32 text-right"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-default-100">
                        {filteredRoster.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-12 text-center text-default-400">
                              Không tìm thấy học viên nào.
                            </td>
                          </tr>
                        ) : (
                          filteredRoster.map((trainee, idx) => {
                            const hasError = Boolean(validationErrors[trainee.studentId])
                            const isPresent = trainee.status === 'present'

                            // Format Ghi chú:
                            // Nếu có mặt: Có mặt - Tốt - Remarks (hoặc Có mặt - Đạt / Không đạt)
                            // Nếu vắng mặt: Vắng mặt - Lý do: ... (hoàn toàn không có đánh giá)
                            const evalText =
                              trainee.evaluation === 'good'
                                ? 'Tốt'
                                : trainee.evaluation === 'fail'
                                  ? 'Không đạt'
                                  : 'Đạt'

                            const noteText = isPresent
                              ? `Có mặt - ${evalText}${trainee.remarks ? ` - ${trainee.remarks}` : ''}`
                              : `Vắng mặt - Lý do: ${trainee.remarks || 'Chưa có lý do'}`

                            return (
                              <tr
                                key={trainee.studentId}
                                className={`transition-colors ${hasError ? 'bg-rose-50/40' : 'hover:bg-default-50/50'}`}
                              >
                                <td className="px-5 py-3.5 text-center text-default-400 font-mono">
                                  {idx + 1}
                                </td>

                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-2.5">
                                    <div className="size-8 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center font-bold text-xs text-neutral-800 shrink-0">
                                      {trainee.studentName
                                        .split(' ')
                                        .slice(-2)
                                        .map((w) => w[0])
                                        .join('')}
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="font-semibold text-sm text-foreground">
                                        {trainee.studentName}
                                      </span>
                                      <span className="text-[10px] text-default-400 font-mono">
                                        HV-{trainee.studentId.slice(0, 6).toUpperCase()}
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                {/* Ghi chú: Nếu có mặt: Có mặt - Tốt - Remarks, nếu vắng mặt: Vắng mặt - Lý do: ... */}
                                <td className="px-5 py-3.5">
                                  <div
                                    className={`flex items-center gap-2 w-fit ${
                                      isAttendanceEditable() ? 'cursor-pointer group' : 'cursor-default'
                                    }`}
                                    onClick={() => {
                                      if (isAttendanceEditable()) {
                                        handleOpenAttendanceModal(trainee)
                                      }
                                    }}
                                    title={
                                      isAttendanceEditable()
                                        ? 'Bấm để điểm danh & đánh giá học viên'
                                        : 'Buổi học đã hoàn thành hoặc quá hạn, không thể sửa'
                                    }
                                  >
                                    <span
                                      className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                                        isAttendanceEditable() ? 'group-hover:ring-2 group-hover:ring-neutral-400/40' : ''
                                      } ${
                                        isPresent
                                          ? trainee.evaluation === 'good'
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                            : trainee.evaluation === 'fail'
                                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                                              : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                                          : 'bg-rose-50 text-rose-800 border-rose-200'
                                      }`}
                                    >
                                      {noteText}
                                    </span>
                                    {hasError && (
                                      <span className="text-[10px] text-rose-600 font-bold">
                                        * {validationErrors[trainee.studentId]}
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* Action - Empty header */}
                                <td className="px-5 py-3.5 text-right">
                                  {isAttendanceEditable() ? (
                                    <Dropdown>
                                      <Dropdown.Trigger>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="rounded-xl h-8 px-3 text-xs font-semibold border-default-200 hover:bg-default-100 text-default-700"
                                        >
                                          <span>Thao tác</span>
                                          <span className="text-[10px] text-default-400 ml-1">▾</span>
                                        </Button>
                                      </Dropdown.Trigger>
                                      <Dropdown.Popover>
                                        <Dropdown.Menu
                                          onAction={(key) => {
                                            if (key === 'attendance') {
                                              handleOpenAttendanceModal(trainee)
                                            }
                                          }}
                                        >
                                          <Dropdown.Item id="attendance" textValue="Điểm danh">
                                            <Label className="text-xs font-medium cursor-pointer">Điểm danh</Label>
                                          </Dropdown.Item>
                                        </Dropdown.Menu>
                                      </Dropdown.Popover>
                                    </Dropdown>
                                  ) : (
                                    <span className="text-neutral-400 text-xs italic">Đã khóa</span>
                                  )}
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>

                {/* Bottom Complete Action Bar - Only show when NOT completed & within allowed time */}
                {sessionData.status !== 'completed' && isAttendanceEditable() && (
                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      className="rounded-full px-6 bg-black hover:bg-neutral-800 text-white font-semibold text-xs h-9 shadow-sm"
                      onPress={() => handleSaveAttendance(true)}
                      disabled={isSaving}
                    >
                      {isSaving ? 'Đang lưu...' : 'Hoàn thành buổi học'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ĐỔI GIÁO VIÊN PHỤ TRÁCH */}
      {showChangeTeacherModal && sessionData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-default-200 flex flex-col gap-4">
            <div>
              <h3 className="text-lg font-bold text-foreground">Đổi Giáo Viên Phụ Trách</h3>
              <p className="text-xs text-default-500 mt-0.5">
                Chỉ được phép đổi giáo viên trước thời gian buổi học bắt đầu ({sessionData.date} {sessionData.startTime}).
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="p-3 rounded-2xl bg-default-50 border border-default-200 text-xs">
                <span className="text-default-400 block text-[11px]">Giáo viên hiện tại:</span>
                <span className="font-bold text-foreground">
                  {sessionData.teacherName || 'Quản trị viên Hệ thống'}
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Chọn giáo viên thay thế</Label>
                <select
                  value={selectedNewTeacherId}
                  onChange={(e) => setSelectedNewTeacherId(e.target.value)}
                  className="h-10 w-full rounded-2xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                >
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} {t.phone ? `(${t.phone})` : ''} - {t.notes || 'Giáo viên'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-default-100">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full px-4"
                onPress={() => setShowChangeTeacherModal(false)}
                disabled={isChangingTeacher}
              >
                Hủy
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="rounded-full px-5 bg-black hover:bg-neutral-800 text-white font-semibold"
                onPress={handleChangeTeacherSubmit}
                disabled={isChangingTeacher}
              >
                {isChangingTeacher ? 'Đang đổi...' : 'Xác nhận đổi'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ĐIỂM DANH & ĐÁNH GIÁ HỌC VIÊN */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl border border-default-200 flex flex-col gap-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-default-100 pb-3">
              <div className="flex flex-col">
                <h3 className="text-lg font-bold text-foreground">
                  Điểm danh: {editingStudent.studentName}
                </h3>
                <span className="text-xs text-default-500 font-mono">
                  Mã HV: HV-{editingStudent.studentId.slice(0, 6).toUpperCase()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="size-8 rounded-full flex items-center justify-center text-default-400 hover:text-foreground hover:bg-default-100"
              >
                ✕
              </button>
            </div>

            {/* 1. Toggle: Có mặt/Vắng mặt */}
            <div className="flex flex-col gap-2">
              <Label>Trạng thái tham gia</Label>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-default-50 border border-default-200">
                {/* Clickable Sliding Switch Control */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={modalStatus === 'present'}
                  onClick={() => {
                    const newStatus = modalStatus === 'present' ? 'absent' : 'present'
                    setModalStatus(newStatus)
                    if (newStatus === 'absent') {
                      setModalEvaluation(null)
                    } else if (!modalEvaluation) {
                      setModalEvaluation('pass')
                    }
                    setModalError(null)
                  }}
                  className="flex items-center gap-3 cursor-pointer select-none text-left focus:outline-none"
                >
                  <div
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      modalStatus === 'present' ? 'bg-emerald-600' : 'bg-rose-600'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        modalStatus === 'present' ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      modalStatus === 'present' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {modalStatus === 'present' ? 'Có mặt' : 'Vắng mặt'}
                  </span>
                </button>

                {/* Segmented Button Group */}
                <div className="inline-flex rounded-xl p-1 bg-default-200/80 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('present')
                      if (!modalEvaluation) setModalEvaluation('pass')
                      setModalError(null)
                    }}
                    className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      modalStatus === 'present'
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-default-600 hover:text-foreground bg-transparent'
                    }`}
                  >
                    Có mặt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('absent')
                      setModalEvaluation(null)
                      setModalError(null)
                    }}
                    className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      modalStatus === 'absent'
                        ? 'bg-rose-700 text-white shadow-sm'
                        : 'text-default-600 hover:text-foreground bg-transparent'
                    }`}
                  >
                    Vắng mặt
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Nếu có mặt hiển thị form: Tốt/Đạt/Không đạt - Ghi chú */}
            {modalStatus === 'present' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label>Đánh giá cá nhân</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setModalEvaluation('good')}
                      className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all ${
                        modalEvaluation === 'good'
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                          : 'bg-white text-default-700 border-default-200 hover:bg-default-50'
                      }`}
                    >
                      Tốt
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalEvaluation('pass')}
                      className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all ${
                        modalEvaluation === 'pass'
                          ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                          : 'bg-white text-default-700 border-default-200 hover:bg-default-50'
                      }`}
                    >
                      Đạt
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalEvaluation('fail')}
                      className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all ${
                        modalEvaluation === 'fail'
                          ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                          : 'bg-white text-default-700 border-default-200 hover:bg-default-50'
                      }`}
                    >
                      Không đạt
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Ghi chú (Tùy chọn)</Label>
                  <Input
                    value={modalPresentRemarks}
                    onChange={(e) => setModalPresentRemarks(e.target.value)}
                  />
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-default-400 font-medium">Gợi ý:</span>
                    {traineePresetRemarks.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => {
                          const existing = modalPresentRemarks.trim()
                          setModalPresentRemarks(existing ? `${existing}; ${chip}` : chip)
                        }}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-default-100 hover:bg-default-200 text-default-700 transition-colors"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. Nếu vắng mặt hiển thị form: Lý do - Ghi chú */}
            {modalStatus === 'absent' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label>Lý do vắng mặt (Bắt buộc)</Label>
                  <Input
                    value={modalAbsentReason}
                    onChange={(e) => {
                      setModalAbsentReason(e.target.value)
                      if (modalError) setModalError(null)
                    }}
                    className={modalError ? 'border-rose-400 focus:border-rose-600' : ''}
                  />
                  {modalError && (
                    <span className="text-xs text-rose-600 font-bold">
                      * {modalError}
                    </span>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-default-400 font-medium">Lý do gợi ý:</span>
                    {absencePresetReasons.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          setModalAbsentReason(reason)
                          if (modalError) setModalError(null)
                        }}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                      >
                        + {reason}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Ghi chú thêm (Tùy chọn)</Label>
                  <Input
                    value={modalAbsentNotes}
                    onChange={(e) => setModalAbsentNotes(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-default-100">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full px-4 text-xs font-semibold"
                onPress={() => setEditingStudent(null)}
              >
                Hủy
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="rounded-full px-5 bg-black hover:bg-neutral-800 text-white font-semibold text-xs shadow-xs"
                onPress={handleSaveStudentModal}
              >
                Xác nhận
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
