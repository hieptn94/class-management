import React, { useState, useEffect } from 'react'
import { Card, Button, Input, TextField, Label, ComboBox, ListBox } from '@heroui/react'
import { useNavigate } from '@tanstack/react-router'
import { ClassItem, Subject, Curriculum, TeacherProfile } from '../../../../preload'
import { useSemester } from '../context/SemesterContext'
import { useAuth } from '../context/AuthContext'

export const ClassesPage: React.FC = () => {
  const { capabilities } = useAuth()
  const { selectedSemesterId, selectedSemester, semesters } = useSemester()
  const navigate = useNavigate()

  const [classesList, setClassesList] = useState<ClassItem[]>([])
  const [subjectsList, setSubjectsList] = useState<Subject[]>([])
  const [curriculaList, setCurriculaList] = useState<Curriculum[]>([])
  const [teachersList, setTeachersList] = useState<TeacherProfile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  // Create Class Modal State
  const [showAddClassModal, setShowAddClassModal] = useState(false)
  const [newClassCode, setNewClassCode] = useState('')
  const [newClassName, setNewClassName] = useState('')
  const [newClassSemesterId, setNewClassSemesterId] = useState('')
  const [newClassCurriculumId, setNewClassCurriculumId] = useState('')
  const [newClassSubjectId, setNewClassSubjectId] = useState('')
  const [newClassTeacherId, setNewClassTeacherId] = useState('')
  const [newClassRoom, setNewClassRoom] = useState('')
  const [newClassColor, setNewClassColor] = useState('blue')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadClassesAndMetadata = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const semesterFilter = selectedSemesterId !== 'all' ? selectedSemesterId : undefined
      const [classRes, subRes, currRes, teacherRes] = await Promise.all([
        window.api.classes.list({ semesterId: semesterFilter }),
        window.api.subjects.list(),
        capabilities.canViewCurricula
          ? window.api.curricula.list()
          : Promise.resolve({ success: true, curricula: [] as Curriculum[] }),
        capabilities.canManageAcademicEntities
          ? window.api.teachers.list()
          : Promise.resolve({ success: true, teachers: [] as TeacherProfile[] })
      ])

      if (classRes.success) {
        setClassesList(classRes.classes)
      }
      if (subRes.success) {
        setSubjectsList(subRes.subjects)
        if (subRes.subjects.length > 0 && !newClassSubjectId) {
          setNewClassSubjectId(subRes.subjects[0].id)
        }
      }
      if (currRes.success) {
        setCurriculaList(currRes.curricula)
        if (currRes.curricula.length > 0 && !newClassCurriculumId) {
          setNewClassCurriculumId(currRes.curricula[0].id)
        }
      }
      if (teacherRes.success) {
        setTeachersList(teacherRes.teachers)
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu lớp học:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadClassesAndMetadata()
  }, [selectedSemesterId])

  const generateRandomClassCode = (): string => {
    return `CLASS-${Math.floor(1000 + Math.random() * 9000)}`
  }

  const openAddModal = (): void => {
    if (!capabilities.canManageAcademicEntities) return
    setNewClassCode(generateRandomClassCode())
    setNewClassName('')
    setNewClassRoom('')
    setNewClassSemesterId(
      selectedSemesterId !== 'all' ? selectedSemesterId : semesters[0]?.id || ''
    )
    if (subjectsList.length > 0 && !newClassSubjectId) {
      setNewClassSubjectId(subjectsList[0].id)
    }
    if (curriculaList.length > 0 && !newClassCurriculumId) {
      setNewClassCurriculumId(curriculaList[0].id)
    }
    setNewClassTeacherId('')
    setFormError(null)
    setShowAddClassModal(true)
  }

  const handleCreateClass = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setFormError(null)

    if (!newClassCode.trim()) {
      setFormError('Vui lòng nhập mã lớp.')
      return
    }
    if (!newClassName.trim()) {
      setFormError('Vui lòng nhập tên lớp.')
      return
    }
    if (!newClassSemesterId) {
      setFormError('Vui lòng chọn khóa học.')
      return
    }
    if (!newClassSubjectId) {
      setFormError('Vui lòng chọn học phần cho lớp học này.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await window.api.classes.create({
        code: newClassCode.trim().toUpperCase(),
        name: newClassName.trim(),
        semesterId: newClassSemesterId,
        subjectId: newClassSubjectId,
        curriculumId: newClassCurriculumId || undefined,
        teacherId: newClassTeacherId || undefined,
        room: newClassRoom.trim() || undefined,
        color: newClassColor,
        status: 'active'
      })

      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: `Đã tạo lớp học "${newClassName.trim()}" thành công!`
        })
        setShowAddClassModal(false)
        setNewClassCode('')
        setNewClassName('')
        setNewClassRoom('')
        await loadClassesAndMetadata()
      } else {
        setFormError(res.error || 'Có lỗi xảy ra khi tạo lớp học.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAssignTeacher = async (classId: string, teacherId: string | null): Promise<void> => {
    const res = await window.api.classes.assignTeacher({ classId, teacherId })
    if (res.success) {
      setStatusMessage({ type: 'success', text: 'Đã cập nhật giáo viên phụ trách lớp học.' })
      await loadClassesAndMetadata()
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Không thể phân công giáo viên.' })
    }
  }

  const handleDeleteClass = async (id: string, name: string): Promise<void> => {
    if (confirm(`Bạn có chắc muốn xóa lớp học "${name}" và toàn bộ lịch học của lớp này?`)) {
      const res = await window.api.classes.delete({ id })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã xóa lớp "${name}".` })
        await loadClassesAndMetadata()
      }
    }
  }

  const filteredClasses = classesList.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.curriculumName && c.curriculumName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.subjectName && c.subjectName.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const getColorGradient = (color?: string | null): string => {
    switch (color) {
      case 'emerald':
        return 'from-emerald-600 to-teal-700'
      case 'purple':
        return 'from-purple-600 to-indigo-700'
      case 'amber':
        return 'from-amber-500 to-orange-600'
      case 'rose':
        return 'from-rose-500 to-pink-600'
      default:
        return 'from-blue-600 to-indigo-700'
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Top Header & Toolbar Area */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                {capabilities.isAssignmentScoped ? 'Học phần được phân công' : 'Lớp học'}
              </h1>
              {selectedSemester && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-default-100 text-default-800">
                  {selectedSemester.name}
                </span>
              )}
            </div>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="w-56">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
              />
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center rounded-xl bg-default-100 p-0.5 border border-default-200/60">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-foreground shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
                title="Dạng lưới"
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
                    d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-foreground shadow-xs'
                    : 'text-default-500 hover:text-foreground'
                }`}
                title="Dạng danh sách"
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
                    d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                  />
                </svg>
              </button>
            </div>

            {/* Create Class Action Button */}
            {capabilities.canManageAcademicEntities && (
              <Button
                variant="primary"
                className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800"
                onPress={openAddModal}
              >
                + Tạo lớp học mới
              </Button>
            )}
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

      {/* Main Classes Content */}
      {isLoading ? (
        <div className="p-12 text-center text-default-400 text-sm animate-pulse">
          Đang tải dữ liệu lớp học...
        </div>
      ) : filteredClasses.length === 0 ? (
        <Card className="rounded-3xl border border-default-200/70 p-16 flex flex-col items-center justify-center text-center gap-3 bg-white">
          <div className="size-12 rounded-full bg-default-100 flex items-center justify-center text-default-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="size-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5"
              />
            </svg>
          </div>
          <h3 className="font-bold text-base text-foreground">
            {capabilities.isAssignmentScoped
              ? 'Chưa có học phần nào được phân công'
              : 'Chưa có lớp học nào'}
          </h3>
          <p className="text-xs text-default-500 max-w-sm">
            {capabilities.isAssignmentScoped
              ? 'Bạn chưa được phân công giảng dạy lớp học nào trong khóa học này.'
              : 'Tạo lớp học mới gắn với khóa học và chương trình đào tạo để bắt đầu xếp lịch giảng dạy trên Calendar.'}
          </p>
          {capabilities.canManageAcademicEntities && (
            <Button
              size="sm"
              variant="outline"
              className="rounded-full mt-2"
              onPress={openAddModal}
            >
              + Tạo lớp học đầu tiên
            </Button>
          )}
        </Card>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClasses.map((item) => (
            <Card
              key={item.id}
              className="group overflow-hidden rounded-3xl border border-default-200/70 bg-white transition-all hover:border-default-300 hover:shadow-sm flex flex-col justify-between"
            >
              {/* Colored Card Banner */}
              <div
                className={`h-24 bg-gradient-to-r ${getColorGradient(
                  item.color
                )} p-4 flex flex-col justify-between text-white relative`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs">
                    {item.code}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/20">
                    {item.status === 'active' ? 'Đang mở' : 'Hoàn thành'}
                  </span>
                </div>
                <div className="flex flex-col overflow-hidden">
                  {item.curriculumName ? (
                    <span className="text-[11px] font-semibold opacity-95 truncate">
                      Lộ trình: {item.curriculumName} ({item.curriculumCode})
                    </span>
                  ) : item.subjectName ? (
                    <span className="text-[11px] font-medium opacity-90 truncate">
                      Học phần: {item.subjectName}
                    </span>
                  ) : (
                    <span className="text-[11px] opacity-80">Lớp học độc lập</span>
                  )}
                </div>
              </div>

              {/* Body */}
              <div className="p-5 flex flex-col gap-3 flex-1 justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground tracking-tight group-hover:text-primary transition-colors line-clamp-1">
                    {item.name}
                  </h3>

                  <div className="flex flex-col gap-1.5 mt-2 text-xs text-default-500">
                    <div className="flex items-center gap-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="size-4 shrink-0 text-default-400"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                        />
                      </svg>
                      <span>{item.room || 'Chưa xếp phòng'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="size-4 shrink-0 text-default-400"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                        />
                      </svg>
                      <span>Khóa học: <strong className="text-foreground">{item.semesterName || 'Mặc định'}</strong></span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-default-500">
                        Giáo viên:{' '}
                        <strong className="text-foreground">
                          {item.teacherName || 'Chưa phân công'}
                        </strong>
                      </span>
                      {capabilities.canManageAcademicEntities && (
                        <select
                          aria-label="Phân công giáo viên"
                          className="h-7 max-w-[140px] rounded-lg border border-default-200 bg-default-50 px-2 text-[11px] font-medium text-foreground"
                          value={item.teacherId || ''}
                          onChange={(e) =>
                            handleAssignTeacher(item.id, e.target.value ? e.target.value : null)
                          }
                        >
                          <option value="">-- Chưa gán --</option>
                          {teachersList.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.fullName}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-default-100">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full text-xs h-7 px-3 font-medium"
                      onPress={() => navigate({ to: '/calendar' })}
                    >
                      Xem trên Lịch
                    </Button>
                    {item.subjectId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-xs h-7 px-3 font-medium text-primary"
                        onPress={() => navigate({ to: `/subjects/${item.subjectId}` as any })}
                      >
                        Xem bài học
                      </Button>
                    )}
                  </div>

                  {capabilities.canManageAcademicEntities && (
                    <button
                      type="button"
                      title="Xóa lớp học"
                      onClick={() => handleDeleteClass(item.id, item.name)}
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
                          d="M6 18 18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* LIST VIEW */
        <Card className="rounded-3xl border border-default-200/70 overflow-hidden bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-default-50/70 border-b border-default-200/70 text-default-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-6 py-3.5 w-16">STT</th>
                  <th className="px-6 py-3.5">Mã & Tên lớp</th>
                  <th className="px-6 py-3.5">Chương trình học</th>
                  <th className="px-6 py-3.5">Khóa học</th>
                  <th className="px-6 py-3.5">Phòng học</th>
                  <th className="px-6 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-default-100">
                {filteredClasses.map((item, index) => (
                  <tr key={item.id} className="hover:bg-default-50/60 transition-colors">
                    <td className="px-6 py-4 text-default-400 font-mono">{index + 1}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm text-foreground">{item.name}</span>
                        <span className="font-mono text-[11px] text-default-500">{item.code}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {item.curriculumName ? (
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{item.curriculumName}</span>
                          <span className="text-[11px] text-default-400 font-mono">{item.curriculumCode}</span>
                        </div>
                      ) : item.subjectName ? (
                        <span className="text-default-700">{item.subjectName}</span>
                      ) : (
                        <span className="text-default-400 italic">Không theo đối tượng đào tạo</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-default-600 font-medium">{item.semesterName}</td>
                    <td className="px-6 py-4 text-default-600">{item.room || '—'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full text-xs h-7 px-3"
                          onPress={() => navigate({ to: '/calendar' })}
                        >
                          Lịch học
                        </Button>
                        {item.subjectId && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-full text-xs h-7 px-3 text-primary"
                            onPress={() => navigate({ to: `/subjects/${item.subjectId}` as any })}
                          >
                            Xem bài học
                          </Button>
                        )}
                        {capabilities.canManageAcademicEntities && (
                          <button
                            type="button"
                            title="Xóa lớp học"
                            onClick={() => handleDeleteClass(item.id, item.name)}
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
                                d="M6 18 18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal: Create Class (Admin only) */}
      {capabilities.canManageAcademicEntities && showAddClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl border border-default-200">
            <h3 className="text-lg font-bold text-foreground">Tạo Lớp Học Mới</h3>
            <p className="text-xs text-default-500 mb-4">
              Gán lớp học vào khóa học và đối tượng đào tạo để quản lý buổi học và điểm danh.
            </p>

            <form onSubmit={handleCreateClass} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField isRequired fullWidth name="code">
                  <div className="flex items-center justify-between">
                    <Label>Mã lớp học</Label>
                    <button
                      type="button"
                      onClick={() => setNewClassCode(generateRandomClassCode())}
                      className="text-[11px] text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 font-medium"
                    >
                      Tạo mã ngẫu nhiên
                    </button>
                  </div>
                  <Input
                    value={newClassCode}
                    onChange={(e) => setNewClassCode(e.target.value)}
                    autoFocus
                  />
                </TextField>

                <TextField isRequired fullWidth name="name">
                  <Label>Tên lớp học</Label>
                  <Input
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                  />
                </TextField>
              </div>

              {/* Semester Selection (ComboBox) */}
              <ComboBox
                fullWidth
                selectedKey={newClassSemesterId || null}
                onSelectionChange={(key) => setNewClassSemesterId(key ? String(key) : '')}
              >
                <Label>Khóa học áp dụng</Label>
                <ComboBox.InputGroup>
                  <Input />
                  <ComboBox.Trigger />
                </ComboBox.InputGroup>
                <ComboBox.Popover>
                  <ListBox>
                    {semesters.map((sem) => (
                      <ListBox.Item key={sem.id} id={sem.id} textValue={`${sem.name} ${sem.year ? `(${sem.year})` : ''}`}>
                        <span className="text-xs font-medium">{sem.name} {sem.year ? `(${sem.year})` : ''}</span>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </ComboBox.Popover>
              </ComboBox>

              {/* Subject Selection (Required ComboBox) */}
              {subjectsList.length === 0 ? (
                <div className="flex flex-col gap-1.5">
                  <Label>Học phần triển khai (Bắt buộc)</Label>
                  <p className="text-xs text-danger-500">
                    Chưa có học phần nào. Vui lòng vào trang "Học phần" để tạo học phần trước!
                  </p>
                </div>
              ) : (
                <ComboBox
                  fullWidth
                  selectedKey={newClassSubjectId || null}
                  onSelectionChange={(key) => {
                    const subId = key ? String(key) : ''
                    setNewClassSubjectId(subId)
                    const found = subjectsList.find((s) => s.id === subId)
                    if (found && !newClassCode) {
                      setNewClassCode(`${found.code}-K01`)
                    }
                    if (found && !newClassName) {
                      setNewClassName(`Lớp ${found.name} K01`)
                    }
                  }}
                >
                  <Label>Học phần triển khai (Bắt buộc)</Label>
                  <ComboBox.InputGroup>
                    <Input />
                    <ComboBox.Trigger />
                  </ComboBox.InputGroup>
                  <ComboBox.Popover>
                    <ListBox>
                      {subjectsList.map((sub) => (
                        <ListBox.Item key={sub.id} id={sub.id} textValue={`[${sub.code}] ${sub.name}`}>
                          <div className="flex flex-col text-xs">
                            <span className="font-semibold">[{sub.code}] {sub.name}</span>
                          </div>
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </ComboBox.Popover>
                </ComboBox>
              )}

              {/* Curriculum Selection (ComboBox) */}
              <ComboBox
                fullWidth
                selectedKey={newClassCurriculumId || 'none'}
                onSelectionChange={(key) => setNewClassCurriculumId(key && key !== 'none' ? String(key) : '')}
              >
                <Label>Đối tượng đào tạo (Lộ trình - tuỳ chọn)</Label>
                <ComboBox.InputGroup>
                  <Input />
                  <ComboBox.Trigger />
                </ComboBox.InputGroup>
                <ComboBox.Popover>
                  <ListBox>
                    <ListBox.Item key="none" id="none" textValue="-- Không theo đối tượng đào tạo (Lớp tự do) --">
                      <span className="text-xs text-neutral-500 italic">-- Không theo đối tượng đào tạo (Lớp tự do) --</span>
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                    {curriculaList.map((curr) => (
                      <ListBox.Item key={curr.id} id={curr.id} textValue={`[${curr.code}] ${curr.name} (${curr.stagesCount} giai đoạn)`}>
                        <div className="flex flex-col text-xs">
                          <span className="font-semibold">[{curr.code}] {curr.name}</span>
                          <span className="text-[11px] text-neutral-500">{curr.stagesCount} giai đoạn</span>
                        </div>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </ComboBox.Popover>
              </ComboBox>

              {/* Teacher Assignment (Optional) */}
              <div className="flex flex-col gap-1.5">
                <Label>Giáo viên phụ trách (Phân công ngay - tuỳ chọn)</Label>
                <select
                  className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  value={newClassTeacherId}
                  onChange={(e) => setNewClassTeacherId(e.target.value)}
                >
                  <option value="">-- Chưa phân công giáo viên --</option>
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} {t.phone ? `(${t.phone})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Room and Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField fullWidth name="room">
                  <Label>Phòng học mặc định</Label>
                  <Input
                    value={newClassRoom}
                    onChange={(e) => setNewClassRoom(e.target.value)}
                  />
                </TextField>

                <div className="flex flex-col gap-1.5">
                  <Label>Màu nhận diện</Label>
                  <select
                    className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    value={newClassColor}
                    onChange={(e) => setNewClassColor(e.target.value)}
                  >
                    <option value="blue">Xanh dương (Blue)</option>
                    <option value="emerald">Xanh lá (Emerald)</option>
                    <option value="purple">Tím (Purple)</option>
                    <option value="amber">Cam vàng (Amber)</option>
                    <option value="rose">Hồng đào (Rose)</option>
                  </select>
                </div>
              </div>

              {formError && (
                <p className="text-xs text-danger-600 font-medium">{formError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowAddClassModal(false)}
                >
                  Hủy
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  type="submit"
                  className="rounded-full px-5 bg-black text-white hover:bg-neutral-800"
                  isPending={isSubmitting}
                >
                  Lưu lớp học
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
