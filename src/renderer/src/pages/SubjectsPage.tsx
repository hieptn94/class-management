import React, { useState, useEffect } from 'react'
import { Card, Button, Input, TextField, Label, FieldError, ComboBox, ListBox } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { Subject, LessonItem, Curriculum } from '../../../../preload'
import { subjectSchema } from '../schemas/education'
import { useSemester } from '../context/SemesterContext'

export const SubjectsPage: React.FC = () => {
  const { semesters, selectedSemesterId } = useSemester()
  const [subjectsList, setSubjectsList] = useState<Subject[]>([])
  const [curriculaList, setCurriculaList] = useState<Curriculum[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Import Modal State
  const [showImportModal, setShowImportModal] = useState(false)
  const [importSemesterId, setImportSemesterId] = useState<string>('')
  const [importCurriculumId, setImportCurriculumId] = useState<string>('')
  const [importAutoCreateClasses, setImportAutoCreateClasses] = useState<boolean>(true)
  const [isImporting, setIsImporting] = useState<boolean>(false)
  const [importError, setImportError] = useState<string | null>(null)

  // Lesson Management Modal State
  const [selectedSubjectForLessons, setSelectedSubjectForLessons] = useState<Subject | null>(null)
  const [subjectLessons, setSubjectLessons] = useState<LessonItem[]>([])
  const [isLoadingLessons, setIsLoadingLessons] = useState(false)
  const [lessonFormTitle, setLessonFormTitle] = useState('')
  const [lessonFormType, setLessonFormType] = useState<'theory' | 'practice' | 'exam'>('theory')
  const [lessonFormSessionCount, setLessonFormSessionCount] = useState<number>(1)
  const [lessonFormDescription, setLessonFormDescription] = useState('')
  const [isSubmittingLesson, setIsSubmittingLesson] = useState(false)
  const [lessonError, setLessonError] = useState<string | null>(null)

  const loadSubjects = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const res = await window.api.subjects.list()
      if (res.success) {
        setSubjectsList(res.subjects)
      }
    } catch (err) {
      console.error('Lỗi tải danh mục môn học:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const loadCurricula = async (): Promise<void> => {
    try {
      const res = await window.api.curricula.list()
      if (res.success) {
        setCurriculaList(res.curricula)
      }
    } catch (err) {
      console.error('Lỗi tải danh mục chương trình đào tạo:', err)
    }
  }

  useEffect(() => {
    loadSubjects()
    loadCurricula()
  }, [])

  const openImportModal = (): void => {
    const activeSem = semesters.find((s) => s.status === 'active')
    setImportSemesterId(
      selectedSemesterId !== 'all' ? selectedSemesterId : activeSem?.id || semesters[0]?.id || ''
    )
    setImportCurriculumId(curriculaList[0]?.id || '')
    setImportAutoCreateClasses(true)
    setImportError(null)
    setShowImportModal(true)
  }

  const downloadSampleCSV = (): void => {
    const headers = 'Mã môn,Tên môn học,Số buổi,Mô tả'
    const rows = [
      'BB-01,Tổ bộ binh trong chiến đấu tiến công,16,Chiến thuật phân đội bộ binh',
      'BB-02,Tổ bộ binh trong chiến đấu phòng ngự,16,Chiến thuật phòng ngự trận địa',
      'BB-03,Từng người trong chiến đấu tấn công,12,Động tác cá nhân tiến công'
    ]
    const content = '\uFEFF' + [headers, ...rows].join('\n')
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', 'mau_danh_sach_mon_hoc.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleImportFile = async (): Promise<void> => {
    try {
      setIsImporting(true)
      setImportError(null)
      const res = await window.api.subjects.importFile({
        semesterId: importSemesterId || undefined,
        curriculumId: importCurriculumId || undefined,
        autoCreateClasses: importAutoCreateClasses
      })

      if (res.canceled) {
        setIsImporting(false)
        return
      }

      if (res.success) {
        setShowImportModal(false)
        let successText = `Đã nhập thành công ${res.importedSubjectsCount} môn học`
        if (res.createdClassesCount && res.createdClassesCount > 0) {
          successText += ` và tự động tạo ${res.createdClassesCount} lớp học (định dạng CLASS-XXXX)!`
        } else {
          successText += `!`
        }
        setStatusMessage({
          type: 'success',
          text: successText
        })
        await loadSubjects()
      } else {
        setImportError(res.error || 'Có lỗi xảy ra khi nhập file.')
      }
    } catch (err) {
      console.error('Lỗi khi nhập file môn học:', err)
      setImportError((err as Error).message || 'Có lỗi xảy ra khi đọc file.')
    } finally {
      setIsImporting(false)
    }
  }

  const loadLessonsForSubject = async (subjectId: string): Promise<void> => {
    try {
      setIsLoadingLessons(true)
      const res = await window.api.lessons.list({ subjectId })
      if (res.success) {
        setSubjectLessons(res.lessons)
      }
    } catch (err) {
      console.error('Lỗi tải bài học môn học:', err)
    } finally {
      setIsLoadingLessons(false)
    }
  }

  const openLessonModal = (subject: Subject): void => {
    setSelectedSubjectForLessons(subject)
    setLessonFormTitle('')
    setLessonFormType('theory')
    setLessonFormSessionCount(1)
    setLessonFormDescription('')
    setLessonError(null)
    loadLessonsForSubject(subject.id)
  }

  const handleCreateLesson = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!selectedSubjectForLessons) return
    if (!lessonFormTitle.trim()) {
      setLessonError('Vui lòng nhập tên bài học.')
      return
    }
    const count = Math.max(1, Number(lessonFormSessionCount) || 1)

    setIsSubmittingLesson(true)
    setLessonError(null)
    try {
      const res = await window.api.lessons.create({
        subjectId: selectedSubjectForLessons.id,
        title: lessonFormTitle.trim(),
        type: lessonFormType,
        sessionCount: count,
        description: lessonFormDescription.trim() || undefined
      })

      if (res.success) {
        setLessonFormTitle('')
        setLessonFormDescription('')
        setLessonFormSessionCount(1)
        await loadLessonsForSubject(selectedSubjectForLessons.id)
        setStatusMessage({
          type: 'success',
          text: `Đã thêm bài học "${lessonFormTitle.trim()}" (${count} buổi dạy) thành công!`
        })
      } else {
        setLessonError(res.error || 'Có lỗi xảy ra khi tạo bài học.')
      }
    } finally {
      setIsSubmittingLesson(false)
    }
  }

  const handleDeleteLesson = async (lessonId: string, title: string): Promise<void> => {
    if (!selectedSubjectForLessons) return
    if (confirm(`Bạn có chắc muốn xóa bài học "${title}" và các buổi dạy mẫu của bài này?`)) {
      const res = await window.api.lessons.delete({ id: lessonId })
      if (res.success) {
        await loadLessonsForSubject(selectedSubjectForLessons.id)
        setStatusMessage({ type: 'success', text: `Đã xóa bài học "${title}".` })
      }
    }
  }

  const form = useForm({
    defaultValues: {
      code: '',
      name: '',
      description: '',
      periods: 30,
      color: 'blue'
    },
    onSubmit: async ({ value }) => {
      setStatusMessage(null)
      const res = await window.api.subjects.create({
        code: value.code.trim().toUpperCase(),
        name: value.name.trim(),
        description: value.description.trim() || undefined,
        periods: Number(value.periods) || 30,
        color: value.color
      })

      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: `Đã thêm môn học "${value.name}" thành công!`
        })
        form.reset()
        setShowAddForm(false)
        await loadSubjects()
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Có lỗi xảy ra khi tạo môn học.'
        })
      }
    }
  })

  const handleDelete = async (id: string, name: string): Promise<void> => {
    if (confirm(`Bạn có chắc muốn xóa môn "${name}" không?`)) {
      const res = await window.api.subjects.delete({ id })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã xóa môn "${name}".` })
        await loadSubjects()
      }
    }
  }

  const filtered = subjectsList.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getLessonTypeBadge = (type: 'theory' | 'practice' | 'exam') => {
    switch (type) {
      case 'theory':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            📘 Lý thuyết
          </span>
        )
      case 'practice':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            💻 Thực hành
          </span>
        )
      case 'exam':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            📝 Kiểm tra
          </span>
        )
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Môn học & Bài học</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-56">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
              />
            </div>
            <Button
              variant="outline"
              className="rounded-full px-4 font-semibold text-xs h-9 border-default-300 text-foreground hover:bg-default-100 flex items-center gap-1.5"
              onPress={openImportModal}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.75}
                stroke="currentColor"
                className="size-4 text-emerald-600"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
                />
              </svg>
              <span>Nhập file (CSV / Excel)</span>
            </Button>
            <Button
              variant="primary"
              className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800"
              onPress={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? 'Đóng form' : '+ Thêm môn học'}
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

        {/* Add Subject Inline Form Card */}
        {showAddForm && (
          <Card className="p-6 rounded-3xl border border-default-200/80 bg-default-50/60 shadow-xs transition-all">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                e.stopPropagation()
                form.handleSubmit()
              }}
              className="flex flex-col gap-4 max-w-xl"
            >
              <div>
                <h3 className="font-bold text-base text-foreground">Tạo Môn Học Mới</h3>
                <p className="text-xs text-default-500">
                  Nhập mã môn và tên môn học chuẩn để đưa vào đối tượng đào tạo hoặc thiết kế danh mục bài học.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <form.Field
                  name="code"
                  validators={{
                    onChange: ({ value }) =>
                      !value.trim() ? 'Vui lòng nhập mã môn (VD: MATH12)' : undefined
                  }}
                >
                  {(field) => {
                    const errorMessage = field.state.meta.errors?.[0]
                    return (
                      <TextField
                        isRequired
                        fullWidth
                        isInvalid={Boolean(errorMessage)}
                        name={field.name}
                      >
                        <Label>Mã môn</Label>
                        <Input
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value.toUpperCase())}
                          onBlur={field.handleBlur}
                        />
                        {errorMessage && <FieldError>{String(errorMessage)}</FieldError>}
                      </TextField>
                    )
                  }}
                </form.Field>

                <form.Field
                  name="name"
                  validators={{
                    onChange: ({ value }) =>
                      !value.trim() ? 'Vui lòng nhập tên môn học' : undefined
                  }}
                >
                  {(field) => {
                    const errorMessage = field.state.meta.errors?.[0]
                    return (
                      <TextField
                        isRequired
                        fullWidth
                        isInvalid={Boolean(errorMessage)}
                        name={field.name}
                      >
                        <Label>Tên môn học</Label>
                        <Input
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                        />
                        {errorMessage && <FieldError>{String(errorMessage)}</FieldError>}
                      </TextField>
                    )
                  }}
                </form.Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <form.Field name="periods">
                  {(field) => (
                    <TextField fullWidth name={field.name}>
                      <Label>Số buổi / số tiết dự kiến</Label>
                      <Input
                        type="number"
                        min={1}
                        value={String(field.state.value)}
                        onChange={(e) => field.handleChange(Number(e.target.value) || 1)}
                        onBlur={field.handleBlur}
                      />
                    </TextField>
                  )}
                </form.Field>

                <form.Field name="description">
                  {(field) => (
                    <TextField fullWidth name={field.name}>
                      <Label>Mô tả ngắn</Label>
                      <Input
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                      />
                    </TextField>
                  )}
                </form.Field>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
                  {([canSubmit, isSubmitting]) => (
                    <Button
                      size="sm"
                      variant="primary"
                      type="submit"
                      className="rounded-full px-5 bg-black text-white hover:bg-neutral-800"
                      isDisabled={!canSubmit}
                      isPending={isSubmitting}
                    >
                      Lưu môn học
                    </Button>
                  )}
                </form.Subscribe>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowAddForm(false)}
                >
                  Hủy
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>

      {/* Subjects Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {isLoading ? (
          <div className="col-span-full p-12 text-center text-default-400 text-sm animate-pulse">
            Đang tải danh mục môn học...
          </div>
        ) : filtered.length === 0 ? (
          <Card className="col-span-full p-12 text-center rounded-3xl border border-default-200/70 bg-white">
            <h3 className="font-bold text-base text-foreground mb-1">Chưa có môn học nào</h3>
            <p className="text-xs text-default-500 mb-4">
              Bắt đầu bằng cách tạo môn học đầu tiên để gán vào lộ trình hoặc mở lớp.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full mx-auto"
              onPress={() => setShowAddForm(true)}
            >
              + Tạo môn học đầu tiên
            </Button>
          </Card>
        ) : (
          filtered.map((subject) => (
            <Card
              key={subject.id}
              className="p-5 rounded-3xl border border-default-200/70 bg-white flex flex-col justify-between hover:shadow-md transition-all gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-default-100 text-foreground">
                    {subject.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(subject.id, subject.name)}
                    className="text-default-400 hover:text-danger-600 transition-colors p-1"
                    title="Xóa môn học"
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

                <h3 className="font-extrabold text-base text-foreground mt-1 line-clamp-1">
                  {subject.name}
                </h3>
                {subject.description && (
                  <p className="text-xs text-default-500 line-clamp-2">{subject.description}</p>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-default-100">
                <div className="flex items-center justify-between text-xs text-default-500">
                  <span className="font-medium">{subject.periods} buổi dự kiến</span>
                  <span className="text-[11px] text-default-400">Tái sử dụng</span>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs font-semibold h-8 bg-default-50 hover:bg-default-100 border-default-200 text-foreground w-full flex items-center justify-center gap-1.5"
                  onPress={() => openLessonModal(subject)}
                >
                  <span>📚 Quản lý bài học</span>
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Lesson / Syllabus Management Modal */}
      {selectedSubjectForLessons && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl max-h-[90vh] rounded-3xl bg-white p-6 shadow-2xl border border-default-200 flex flex-col gap-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-default-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-neutral-900 text-white">
                    {selectedSubjectForLessons.code}
                  </span>
                  <h2 className="text-lg font-bold text-foreground">
                    Giáo trình bài học: {selectedSubjectForLessons.name}
                  </h2>
                </div>
                <p className="text-xs text-default-500 mt-1">
                  Mỗi bài học có loại (Lý thuyết / Thực hành / Kiểm tra) và ít nhất 1 buổi dạy. Các buổi dạy mẫu sẽ được tạo tự động để xếp lịch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubjectForLessons(null)}
                className="text-default-400 hover:text-foreground text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Content: Form to add lesson + List of lessons */}
            <div className="flex-1 overflow-y-auto flex flex-col gap-5 pr-1">
              {/* Add Lesson Form */}
              <div className="p-4 rounded-2xl bg-default-50 border border-default-200/80 flex flex-col gap-3">
                <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">
                  + Thêm bài học mới
                </h4>

                <form onSubmit={handleCreateLesson} className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <TextField isRequired fullWidth name="lessonTitle">
                        <Label>Tên bài học</Label>
                        <Input
                          value={lessonFormTitle}
                          onChange={(e) => setLessonFormTitle(e.target.value)}
                        />
                      </TextField>
                    </div>

                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <Label>Loại bài học</Label>
                      <select
                        className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                        value={lessonFormType}
                        onChange={(e) =>
                          setLessonFormType(e.target.value as 'theory' | 'practice' | 'exam')
                        }
                      >
                        <option value="theory">📘 Lý thuyết</option>
                        <option value="practice">💻 Thực hành</option>
                        <option value="exam">📝 Kiểm tra</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <TextField isRequired fullWidth name="sessionCount">
                        <Label>Số buổi dạy</Label>
                        <Input
                          type="number"
                          min={1}
                          value={String(lessonFormSessionCount)}
                          onChange={(e) =>
                            setLessonFormSessionCount(Math.max(1, Number(e.target.value) || 1))
                          }
                        />
                      </TextField>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-9">
                      <TextField fullWidth name="lessonDesc">
                        <Label>Mô tả mục tiêu / nội dung tóm tắt (tuỳ chọn)</Label>
                        <Input
                          value={lessonFormDescription}
                          onChange={(e) => setLessonFormDescription(e.target.value)}
                        />
                      </TextField>
                    </div>

                    <div className="sm:col-span-3">
                      <Button
                        size="sm"
                        variant="primary"
                        type="submit"
                        className="w-full rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold h-9"
                        isPending={isSubmittingLesson}
                      >
                        Thêm bài học
                      </Button>
                    </div>
                  </div>

                  {lessonError && (
                    <p className="text-xs text-danger-600 font-medium">{lessonError}</p>
                  )}
                </form>
              </div>

              {/* Lessons List */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">
                    Danh sách bài học giáo trình ({subjectLessons.length} bài •{' '}
                    {subjectLessons.reduce((acc, l) => acc + l.sessionCount, 0)} buổi giảng dạy)
                  </h4>
                </div>

                {isLoadingLessons ? (
                  <div className="p-8 text-center text-default-400 text-xs animate-pulse">
                    Đang tải danh sách bài học...
                  </div>
                ) : subjectLessons.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-default-200 text-default-400 text-xs">
                    Môn học này chưa có bài học nào. Hãy thêm bài học đầu tiên ở form trên!
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {subjectLessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        className="p-3.5 rounded-2xl border border-default-200 bg-white flex flex-col gap-2 hover:border-default-300 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-extrabold size-6 rounded-lg bg-default-100 flex items-center justify-center text-foreground shrink-0">
                              {lesson.order}
                            </span>
                            {getLessonTypeBadge(lesson.type)}
                            <h5 className="font-bold text-sm text-foreground">
                              {lesson.title}
                            </h5>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-default-100 text-default-700">
                              {lesson.sessionCount} buổi dạy
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(lesson.id, lesson.title)}
                              className="size-6 flex items-center justify-center rounded-lg text-default-400 hover:text-danger-600 hover:bg-danger-50 transition-colors"
                              title="Xóa bài học"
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

                        {lesson.description && (
                          <p className="text-xs text-default-500 pl-8">{lesson.description}</p>
                        )}

                        {/* Session breakdown pill preview */}
                        <div className="pl-8 pt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-default-400 font-medium">Buổi dạy:</span>
                          {Array.from({ length: lesson.sessionCount }, (_, i) => i + 1).map((idx) => (
                            <span
                              key={idx}
                              className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-default-100/80 text-default-700 border border-default-200/50"
                            >
                              Buổi {idx}/{lesson.sessionCount}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end pt-3 border-t border-default-100">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onPress={() => setSelectedSubjectForLessons(null)}
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Subject CSV/Excel Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-default-200 flex flex-col gap-5">
            <div className="flex items-start justify-between pb-3 border-b border-default-100">
              <div>
                <h3 className="text-lg font-bold text-foreground">Nhập Môn Học Từ File</h3>
                <p className="text-xs text-default-500 mt-0.5">
                  Hỗ trợ định dạng CSV (.csv) hoặc Excel (.xlsx, .xls)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                disabled={isImporting}
                className="text-default-400 hover:text-foreground text-sm font-bold p-1 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {importError && (
              <div className="p-3 rounded-2xl text-xs font-medium bg-danger-50 text-danger-800 border border-danger-200">
                {importError}
              </div>
            )}

            <div className="flex flex-col gap-4">
              {/* Semester ComboBox */}
              <ComboBox
                fullWidth
                selectedKey={importSemesterId || null}
                onSelectionChange={(key) => setImportSemesterId(key ? String(key) : '')}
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
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-medium">{sem.name} {sem.year ? `(${sem.year})` : ''}</span>
                          {sem.status === 'active' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                              Hiện tại
                            </span>
                          )}
                        </div>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </ComboBox.Popover>
              </ComboBox>

              {/* Curriculum ComboBox */}
              {curriculaList.length > 0 && (
                <ComboBox
                  fullWidth
                  selectedKey={importCurriculumId || null}
                  onSelectionChange={(key) => setImportCurriculumId(key ? String(key) : '')}
                >
                  <Label>Gán vào đối tượng / chương trình đào tạo</Label>
                  <ComboBox.InputGroup>
                    <Input />
                    <ComboBox.Trigger />
                  </ComboBox.InputGroup>
                  <ComboBox.Popover>
                    <ListBox>
                      {curriculaList.map((curr) => (
                        <ListBox.Item key={curr.id} id={curr.id} textValue={`[${curr.code}] ${curr.name}`}>
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-foreground">{curr.name}</span>
                            <span className="text-[10px] text-default-400 font-mono">Mã: {curr.code}</span>
                          </div>
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </ComboBox.Popover>
                </ComboBox>
              )}

              {/* Auto Create Classes Checkbox */}
              <div className="p-3.5 rounded-2xl bg-default-50 border border-default-200 flex flex-col gap-1.5">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={importAutoCreateClasses}
                    onChange={(e) => setImportAutoCreateClasses(e.target.checked)}
                    className="mt-0.5 size-4 rounded text-emerald-600 focus:ring-emerald-500 border-default-300"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-foreground">
                      Tự động tạo lớp học (CLASS-XXXX) cho mỗi môn
                    </span>
                    <span className="text-[11px] text-default-500 mt-0.5 leading-relaxed">
                      Hệ thống sẽ tự sinh mã lớp ngẫu nhiên dạng <code className="font-mono bg-default-200 px-1 py-0.5 rounded text-[10px]">CLASS-XXXX</code> (VD: CLASS-4821) và tạo sẵn 3 bài học mẫu chuẩn (Lý thuyết, Thực hành, Kiểm tra) để xếp lịch ngay.
                    </span>
                  </div>
                </label>
              </div>

              {/* CSV Sample Download */}
              <div className="flex items-center justify-between text-xs text-default-500 pt-1">
                <span>Cần mẫu định dạng chuẩn?</span>
                <button
                  type="button"
                  onClick={downloadSampleCSV}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1"
                >
                  📥 Tải file CSV mẫu
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-default-100">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full px-4"
                onPress={() => setShowImportModal(false)}
                disabled={isImporting}
              >
                Hủy
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="rounded-full px-5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                onPress={handleImportFile}
                disabled={isImporting}
              >
                {isImporting ? 'Đang nhập file...' : 'Chọn file & Bắt đầu nhập'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
