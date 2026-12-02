import React, { useState, useEffect } from 'react'
import { Card, Button, Input, TextField, Label } from '@heroui/react'
import type { TeacherProfile } from '../../../../preload'

export const TeachersPage: React.FC = () => {
  const [teachersList, setTeachersList] = useState<TeacherProfile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Create Teacher Modal State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Generated Credentials Display State
  const [createdCredentials, setCreatedCredentials] = useState<{
    fullName: string
    phone: string
    generatedPassword: string
    recoveryCode?: string
  } | null>(null)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const loadTeachers = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const res = await window.api.teachers.list()
      if (res.success) {
        setTeachersList(res.teachers)
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách giáo viên:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTeachers()
  }, [])

  const openCreateModal = (): void => {
    setFullName('')
    setPhone('')
    setEmail('')
    setNotes('')
    setFormError(null)
    setCreatedCredentials(null)
    setCopiedField(null)
    setShowCreateModal(true)
  }

  const handleCreateTeacher = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setFormError(null)

    if (!fullName.trim()) {
      setFormError('Vui lòng nhập họ và tên giáo viên.')
      return
    }
    if (!phone.trim()) {
      setFormError('Vui lòng nhập số điện thoại (dùng làm tên đăng nhập).')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await window.api.teachers.create({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        notes: notes.trim() || undefined
      })

      if (res.success && res.generatedPassword) {
        setCreatedCredentials({
          fullName: res.teacher?.fullName || fullName.trim(),
          phone: res.teacher?.phone || phone.trim(),
          generatedPassword: res.generatedPassword,
          recoveryCode: res.recoveryCode
        })
        await loadTeachers()
      } else {
        setFormError(res.error || 'Không thể tạo tài khoản giáo viên.')
      }
    } catch (err) {
      setFormError((err as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const copyToClipboard = async (value: string, field: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const filteredTeachers = teachersList.filter((t) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase().trim()
    return (
      t.fullName.toLowerCase().includes(q) ||
      (t.phone || '').toLowerCase().includes(q) ||
      (t.email || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Danh Sách Giáo Viên</h1>
          <p className="text-xs text-default-500 mt-1">
            Quản lý đội ngũ giảng viên và cấp tài khoản đăng nhập cho giáo viên.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          className="rounded-full px-5 bg-black text-white hover:bg-neutral-800 font-semibold h-9"
          onPress={openCreateModal}
        >
          + Thêm Giáo viên
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4 rounded-3xl border border-default-200/70 bg-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="w-full sm:w-80">
          <Input
            aria-label="Tìm kiếm giáo viên"
            placeholder="Tìm theo họ tên, số điện thoại, email..."
            className="rounded-xl border-default-200 h-9 text-xs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="text-xs text-default-500 font-medium">
          Tổng số: <strong className="text-foreground">{filteredTeachers.length}</strong> tài khoản
        </div>
      </Card>

      {/* Teachers Table */}
      <Card className="rounded-3xl border border-default-200/70 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-default-100 bg-default-50/60 text-default-500 font-semibold">
                <th className="py-3.5 px-5">Họ và tên</th>
                <th className="py-3.5 px-4">Số điện thoại (Đăng nhập)</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Vai trò</th>
                <th className="py-3.5 px-4 text-center">Lớp phụ trách</th>
                <th className="py-3.5 px-5">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-default-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-default-400">
                    Đang tải danh sách giáo viên...
                  </td>
                </tr>
              ) : filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-default-400">
                    Không tìm thấy giáo viên nào.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-default-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-foreground">{teacher.fullName}</td>
                    <td className="py-3.5 px-4 font-mono text-neutral-700">{teacher.phone || '-'}</td>
                    <td className="py-3.5 px-4 text-neutral-600">{teacher.email || '-'}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          teacher.role === 'admin'
                            ? 'bg-neutral-900 text-white'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {teacher.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-lg bg-default-100 text-default-700 font-semibold">
                        {teacher.assignedClassCount ?? 0} lớp
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-neutral-500 max-w-xs truncate">
                      {teacher.notes || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Teacher Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-default-200 flex flex-col gap-4">
            {createdCredentials ? (
              <>
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                    Tạo tài khoản thành công
                  </span>
                  <h3 className="text-lg font-bold text-foreground mt-2">
                    Thông tin đăng nhập Giáo viên
                  </h3>
                  <p className="text-xs text-default-500 mt-0.5">
                    Mật khẩu tự động được tạo và chỉ hiển thị một lần. Vui lòng sao chép và gửi cho giáo viên.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500">Họ và tên:</span>
                    <strong className="text-neutral-900">{createdCredentials.fullName}</strong>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500">Tên đăng nhập (SĐT):</span>
                    <div className="flex items-center gap-2">
                      <code className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 font-mono font-bold text-neutral-900">
                        {createdCredentials.phone}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(createdCredentials.phone, 'phone')}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        {copiedField === 'phone' ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500">Mật khẩu được tạo:</span>
                    <div className="flex items-center gap-2">
                      <code className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-mono font-bold text-amber-900 text-sm">
                        {createdCredentials.generatedPassword}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(createdCredentials.generatedPassword, 'password')
                        }
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        {copiedField === 'password' ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  {createdCredentials.recoveryCode && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200">
                      <span className="text-neutral-500">Mã khôi phục:</span>
                      <code className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-mono text-neutral-700">
                        {createdCredentials.recoveryCode}
                      </code>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    size="sm"
                    variant="primary"
                    className="rounded-full px-6 bg-black text-white hover:bg-neutral-800"
                    onPress={() => setShowCreateModal(false)}
                  >
                    Hoàn tất
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Thêm Giáo Viên Mới</h3>
                    <p className="text-xs text-default-500">
                      Hệ thống sẽ tạo tài khoản vai trò Giáo viên kèm mật khẩu ngẫu nhiên.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="text-neutral-400 hover:text-neutral-600 p-1 rounded-full"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleCreateTeacher} className="flex flex-col gap-4">
                  <TextField isRequired fullWidth name="teacherFullName">
                    <Label>Họ và tên</Label>
                    <Input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="VD: Nguyễn Văn A"
                      autoFocus
                    />
                  </TextField>

                  <TextField isRequired fullWidth name="teacherPhone">
                    <Label>Số điện thoại (Tên đăng nhập)</Label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="VD: 0912345678"
                    />
                  </TextField>

                  <TextField fullWidth name="teacherEmail">
                    <Label>Email (tuỳ chọn)</Label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="VD: giaovien@donvi.vn"
                    />
                  </TextField>

                  <TextField fullWidth name="teacherNotes">
                    <Label>Ghi chú (tuỳ chọn)</Label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Chức danh, bộ môn phụ trách..."
                    />
                  </TextField>

                  {formError && <p className="text-xs text-danger-600 font-medium">{formError}</p>}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-default-100">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onPress={() => setShowCreateModal(false)}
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
                      Tạo tài khoản
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
