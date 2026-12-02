import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from '@tanstack/react-router'
import { Card, Button, TextField, Label, Input } from '@heroui/react'
import { Subject, Lesson } from '../../../../preload'
import { useAuth } from '../context/AuthContext'

export const SubjectDetailPage: React.FC = () => {
  const { capabilities } = useAuth()
  const params = useParams({ strict: false }) as Record<string, string | undefined>
  const navigate = useNavigate()

  // Try extracting subjectId from params, or fallback to hash / pathname
  const getSubjectIdFromUrl = (): string => {
    if (params?.subjectId) return params.subjectId
    const hash = window.location.hash || ''
    const hashMatch = hash.match(/\/subjects\/([^?#/]+)/)
    if (hashMatch && hashMatch[1] && hashMatch[1] !== '$subjectId') {
      return decodeURIComponent(hashMatch[1])
    }
    const pathMatch = window.location.pathname.match(/\/subjects\/([^?#/]+)/)
    if (pathMatch && pathMatch[1] && pathMatch[1] !== '$subjectId') {
      return decodeURIComponent(pathMatch[1])
    }
    return ''
  }

  const [activeSubjectId, setActiveSubjectId] = useState<string>(getSubjectIdFromUrl())
  const [subject, setSubject] = useState<Subject | null>(null)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Add lesson form state
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonType, setLessonType] = useState<'theory' | 'practice' | 'exam'>('theory')
  const [lessonDescription, setLessonDescription] = useState('')
  const [isSubmittingLesson, setIsSubmittingLesson] = useState(false)
  const [lessonError, setLessonError] = useState<string | null>(null)

  const loadData = async (): Promise<void> => {
    let targetId = params?.subjectId || getSubjectIdFromUrl()

    if (!targetId || targetId === '$subjectId') {
      setIsLoading(false)
      return
    }

    setActiveSubjectId(targetId)

    try {
      setIsLoading(true)

      // Fetch subject: try getById first, then fallback to listing all subjects
      let foundSubject: Subject | null = null

      if (window.api.subjects.getById) {
        try {
          const res = await window.api.subjects.getById({ id: targetId })
          if (res.success && res.subject) {
            foundSubject = res.subject
          }
        } catch {
          // Ignore and fallback to list
        }
      }

      if (!foundSubject) {
        const listRes = await window.api.subjects.list()
        if (listRes.success && listRes.subjects) {
          foundSubject =
            listRes.subjects.find((s) => s.id === targetId || s.code === targetId) || null
        }
      }

      if (foundSubject) {
        setSubject(foundSubject)
        targetId = foundSubject.id
        setActiveSubjectId(targetId)
      } else {
        setSubject(null)
      }

      // Fetch lessons
      const lessonsRes = await window.api.lessons.list({ subjectId: targetId })
      if (lessonsRes.success) {
        setLessons(lessonsRes.lessons)
      }
    } catch (err) {
      console.error('Lỗi khi tải thông tin học phần:', err)
      setStatusMessage({ type: 'error', text: 'Có lỗi xảy ra khi tải dữ liệu.' })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [params?.subjectId])

  const handleCreateLesson = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!lessonTitle.trim()) {
      setLessonError('Vui lòng nhập tên bài học.')
      return
    }

    const currentId = activeSubjectId || subject?.id
    if (!currentId) return

    setLessonError(null)
    setIsSubmittingLesson(true)

    try {
      const res = await window.api.lessons.create({
        subjectId: currentId,
        title: lessonTitle.trim(),
        type: lessonType,
        sessionCount: 1,
        description: lessonDescription.trim() || undefined
      })

      if (res.success) {
        setLessonTitle('')
        setLessonDescription('')
        setLessonType('theory')
        setStatusMessage({
          type: 'success',
          text: `Đã thêm bài học "${lessonTitle.trim()}" thành công!`
        })
        const lessonsRes = await window.api.lessons.list({ subjectId: currentId })
        if (lessonsRes.success) {
          setLessons(lessonsRes.lessons)
        }
      } else {
        setLessonError(res.error || 'Có lỗi xảy ra khi tạo bài học.')
      }
    } finally {
      setIsSubmittingLesson(false)
    }
  }

  const handleDeleteLesson = async (lessonId: string, title: string): Promise<void> => {
    if (confirm(`Bạn có chắc muốn xóa bài học "${title}"?`)) {
      const res = await window.api.lessons.delete({ id: lessonId })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã xóa bài học "${title}".` })
        const currentId = activeSubjectId || subject?.id
        if (currentId) {
          const lessonsRes = await window.api.lessons.list({ subjectId: currentId })
          if (lessonsRes.success) {
            setLessons(lessonsRes.lessons)
          }
        }
      } else {
        setStatusMessage({ type: 'error', text: res.error || 'Lỗi khi xóa bài học.' })
      }
    }
  }

  const getLessonTypeBadge = (type: string): React.ReactNode => {
    switch (type) {
      case 'theory':
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            Lý thuyết
          </span>
        )
      case 'practice':
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Thực hành
          </span>
        )
      case 'exam':
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            Kiểm tra
          </span>
        )
      default:
        return null
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-default-400">
        <div className="size-8 rounded-full border-2 border-default-300 border-t-foreground animate-spin" />
        <span className="text-xs">Đang tải thông tin học phần...</span>
      </div>
    )
  }

  if (!subject) {
    return (
      <div className="max-w-4xl mx-auto flex flex-col items-center justify-center p-12 text-center gap-4">
        <h2 className="text-lg font-bold text-foreground">Không tìm thấy thông tin học phần</h2>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          onPress={() => navigate({ to: '/subjects' })}
        >
          ← Quay lại danh sách Học phần
        </Button>
      </div>
    )
  }

  const theoryCount = lessons.filter((l) => l.type === 'theory').length
  const practiceCount = lessons.filter((l) => l.type === 'practice').length
  const examCount = lessons.filter((l) => l.type === 'exam').length

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      {/* Navigation Header */}
      <div className="flex items-center justify-between gap-4">
        <Button
          size="sm"
          variant="ghost"
          className="text-xs text-default-600 hover:text-foreground -ml-2 rounded-xl flex items-center gap-1.5"
          onPress={() => navigate({ to: '/subjects' })}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="size-4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
          <span>Quay lại danh sách Học phần</span>
        </Button>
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

      {/* Subject Information Card Banner */}
      <Card className="rounded-3xl border border-default-200/80 bg-white p-6 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
              Tên học phần: {subject.code}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-default-500 font-medium px-3 py-1 rounded-full bg-default-100">
              Tổng số {lessons.length} bài học
            </span>
          </div>
        </div>

        {subject.description && (
          <p className="text-xs text-default-600 leading-relaxed max-w-3xl">
            {subject.description}
          </p>
        )}

        {/* Quick Stat Badges */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-default-100 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50/80 text-blue-700 font-medium">
            <span>Lý thuyết:</span>
            <strong className="font-bold">{theoryCount} bài</strong>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50/80 text-emerald-700 font-medium">
            <span>Thực hành:</span>
            <strong className="font-bold">{practiceCount} bài</strong>
          </div>
        </div>
      </Card>

      {/* Section: Create New Lesson Form (Admin only) */}
      {capabilities.canManageAcademicEntities && (
        <Card className="rounded-3xl border border-default-200/80 bg-white p-6 shadow-xs flex flex-col gap-4">
        <div>
          <h3 className="font-bold text-base text-foreground">+ Thêm Bài Học Mới</h3>
          <p className="text-xs text-default-500 mt-0.5">
            Soạn thảo danh mục bài học chi tiết cho học phần này.
          </p>
        </div>

        {lessonError && (
          <div className="p-3 rounded-2xl bg-danger-50 border border-danger-200 text-danger-700 text-xs">
            {lessonError}
          </div>
        )}

        <form onSubmit={handleCreateLesson} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <TextField isRequired fullWidth name="lessonTitle">
                <Label>Tên bài học</Label>
                <Input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  autoFocus
                />
              </TextField>
            </div>

            <div className="sm:col-span-4 flex flex-col gap-1.5">
              <Label>Loại bài học</Label>
              <select
                className="h-9 w-full rounded-xl border border-default-200 bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                value={lessonType}
                onChange={(e) =>
                  setLessonType(e.target.value as 'theory' | 'practice' | 'exam')
                }
              >
                <option value="theory">Lý thuyết</option>
                <option value="practice">Thực hành</option>
                <option value="exam">Kiểm tra</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-9">
              <TextField fullWidth name="lessonDesc">
                <Label>Mô tả mục tiêu / nội dung tóm tắt (tuỳ chọn)</Label>
                <Input
                  value={lessonDescription}
                  onChange={(e) => setLessonDescription(e.target.value)}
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
                Lưu bài học
              </Button>
            </div>
          </div>
        </form>
      </Card>
      )}

      {/* Section: List of Lessons */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-foreground">
            Danh Sách Bài Học ({lessons.length} bài)
          </h3>
        </div>

        {lessons.length === 0 ? (
          <Card className="p-12 text-center rounded-3xl border border-dashed border-default-200 bg-white flex flex-col items-center justify-center gap-2">
            <div className="size-12 rounded-full bg-default-100 flex items-center justify-center text-default-400 text-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-6 h-6"
              >
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </div>
            <h4 className="font-bold text-sm text-foreground">Chưa có bài học nào</h4>
            <p className="text-xs text-default-500 max-w-sm">
              Học phần này chưa được tạo bài học. Hãy sử dụng form ở trên để thêm bài học đầu tiên!
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {lessons.map((lesson) => (
              <Card
                key={lesson.id}
                className="p-4 rounded-2xl border border-default-200/80 bg-white flex flex-col gap-2 hover:border-default-300 transition-colors shadow-2xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-extrabold size-7 rounded-xl bg-default-100 flex items-center justify-center text-foreground shrink-0">
                      {lesson.order}
                    </span>
                    {getLessonTypeBadge(lesson.type)}
                    <h4 className="font-bold text-sm text-foreground">
                      {lesson.title}
                    </h4>
                  </div>

                  {capabilities.canManageAcademicEntities && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteLesson(lesson.id, lesson.title)}
                        className="size-7 flex items-center justify-center rounded-lg text-default-400 hover:text-danger-600 hover:bg-danger-50 transition-colors"
                        title="Xóa bài học"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="size-4"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                {lesson.description && (
                  <p className="text-xs text-default-500 pl-9.5">
                    {lesson.description}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
