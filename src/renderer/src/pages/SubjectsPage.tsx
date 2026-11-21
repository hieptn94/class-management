import React, { useState, useEffect } from 'react'
import { Card, Button, Input, TextField, Label, FieldError } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { Subject } from '../../../../preload'
import { subjectSchema } from '../schemas/education'

export const SubjectsPage: React.FC = () => {
  const [subjectsList, setSubjectsList] = useState<Subject[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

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

  useEffect(() => {
    loadSubjects()
  }, [])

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

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Môn học</h1>
            <p className="text-sm text-default-500">
              Danh mục các môn học độc lập và tái sử dụng qua các kỳ ({subjectsList.length} môn)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-56">
              <Input
                placeholder="Tìm môn học..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
              />
            </div>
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
                  Nhập mã môn và tên môn học chuẩn để đưa vào khung chương trình hoặc mở lớp.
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
                          placeholder="Ví dụ: MATH12"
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
                          placeholder="Ví dụ: Toán Giải Tích 12"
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
                        placeholder="30"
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
                        placeholder="Mô tả mục tiêu môn học..."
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

              <div className="flex items-center justify-between pt-3 border-t border-default-100 text-xs text-default-500">
                <span className="font-medium">{subject.periods} buổi dự kiến</span>
                <span className="text-[11px] text-default-400">Tái sử dụng</span>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
