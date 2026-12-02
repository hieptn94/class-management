import React, { useState, useEffect } from 'react'
import { Card, Button, Input, TextField, Label, FieldError, ComboBox, ListBox } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { Student, EnrolledStudent, Curriculum, ClassItem } from '../../../../preload'
import { studentNameSchema } from '../schemas/student'
import { useSemester } from '../context/SemesterContext'
import { useAuth } from '../context/AuthContext'

export const StudentsPage: React.FC = () => {
  const { capabilities } = useAuth()
  const { selectedSemesterId, selectedSemester, semesters } = useSemester()
  const [students, setStudents] = useState<Student[]>([])
  const [enrollments, setEnrollments] = useState<EnrolledStudent[]>([])
  const [curriculaList, setCurriculaList] = useState<Curriculum[]>([])
  const [assignedClasses, setAssignedClasses] = useState<ClassItem[]>([])
  const [selectedClassId, setSelectedClassId] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'semester' | 'all'>('semester')
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [showEnrollModal, setShowEnrollModal] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isImporting, setIsImporting] = useState(false)

  // Form state for enrollment modal
  const [enrollStudentId, setEnrollStudentId] = useState<string>('')
  const [enrollSemesterId, setEnrollSemesterId] = useState<string>('')
  const [enrollCurriculumId, setEnrollCurriculumId] = useState<string>('')
  const [isEnrolling, setIsEnrolling] = useState(false)

  const loadStudents = async (search?: string): Promise<void> => {
    try {
      setIsLoading(true)
      const semesterFilter = selectedSemesterId !== 'all' ? selectedSemesterId : undefined

      const [studentsRes, enrollRes, currRes, classRes] = await Promise.all([
        capabilities.canViewGlobalStudents
          ? window.api.students.list(search ? { search } : undefined)
          : Promise.resolve({ success: true, students: [] as Student[] }),
        window.api.enrollments.listBySemester({
          semesterId: semesterFilter,
          classId: !capabilities.canManageAcademicEntities && selectedClassId !== 'all' ? selectedClassId : undefined,
          search: search || undefined
        }),
        capabilities.canViewCurricula
          ? window.api.curricula.list()
          : Promise.resolve({ success: true, curricula: [] as Curriculum[] }),
        !capabilities.canManageAcademicEntities
          ? window.api.classes.list({ semesterId: semesterFilter })
          : Promise.resolve({ success: true, classes: [] as ClassItem[] })
      ])

      if (studentsRes.success) {
        setStudents(studentsRes.students)
      }
      if (enrollRes.success) {
        setEnrollments(enrollRes.enrollments)
      }
      if (currRes.success) {
        setCurriculaList(currRes.curricula)
      }
      if (classRes.success) {
        setAssignedClasses(classRes.classes)
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu học viên:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadStudents(searchQuery)
  }, [searchQuery, selectedSemesterId, selectedClassId, capabilities.canViewGlobalStudents])

  // TanStack Form for adding single student
  const form = useForm({
    defaultValues: {
      name: ''
    },
    onSubmit: async ({ value }) => {
      setStatusMessage(null)
      const res = await window.api.students.create({ name: value.name })
      if (res.success && res.student) {
        setStatusMessage({
          type: 'success',
          text: `Đã thêm học viên "${value.name.trim()}" thành công!`
        })
        form.reset()
        setShowAddForm(false)
        await loadStudents(searchQuery)

        // If a semester is currently selected, also offer to enroll or auto-prompt
        if (selectedSemesterId !== 'all') {
          setEnrollStudentId(res.student.id)
          setEnrollSemesterId(selectedSemesterId)
          setShowEnrollModal(true)
        }
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Có lỗi xảy ra khi thêm học viên.'
        })
      }
    }
  })

  // Handle Excel / CSV File Import
  const handleImportFile = async (): Promise<void> => {
    setStatusMessage(null)
    setIsImporting(true)
    try {
      const res = await window.api.students.importFile()
      if (res.canceled) {
        setIsImporting(false)
        return
      }

      if (res.success && res.importedCount) {
        setStatusMessage({
          type: 'success',
          text: `Đã nhập thành công ${res.importedCount} học viên từ file!`
        })
        await loadStudents(searchQuery)
      } else if (res.error) {
        setStatusMessage({
          type: 'error',
          text: res.error
        })
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: (err as Error).message
      })
    } finally {
      setIsImporting(false)
    }
  }

  // Handle Enrolling a student into a semester
  const handleEnrollSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!enrollStudentId || !enrollSemesterId) {
      setStatusMessage({ type: 'error', text: 'Vui lòng chọn học viên và khóa học.' })
      return
    }

    setIsEnrolling(true)
    try {
      const res = await window.api.enrollments.enrollStudent({
        studentId: enrollStudentId,
        semesterId: enrollSemesterId,
        curriculumId: enrollCurriculumId || undefined
      })

      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: 'Ghi danh học viên vào khóa học thành công!'
        })
        setShowEnrollModal(false)
        await loadStudents(searchQuery)
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Lỗi khi ghi danh học viên.'
        })
      }
    } finally {
      setIsEnrolling(false)
    }
  }

  // Handle Updating Status (active / paused / completed)
  const handleUpdateStatus = async (
    enrollmentId: string,
    status: 'active' | 'paused' | 'completed'
  ): Promise<void> => {
    const res = await window.api.enrollments.updateStatus({ id: enrollmentId, status })
    if (res.success) {
      setStatusMessage({ type: 'success', text: 'Đã cập nhật trạng thái học viên.' })
      await loadStudents(searchQuery)
    }
  }

  const openEnrollModalForStudent = (studentId: string): void => {
    setEnrollStudentId(studentId)
    setEnrollSemesterId(selectedSemesterId !== 'all' ? selectedSemesterId : semesters[0]?.id || '')
    setEnrollCurriculumId('')
    setShowEnrollModal(true)
  }

  const formatDate = (dateStr: string): string => {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    } catch {
      return dateStr
    }
  }

  const filteredEnrollments = enrollments.filter((e) =>
    e.studentName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header and Action Toolbar */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Học viên</h1>
              {selectedSemester && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-default-100 text-default-800">
                  {selectedSemester.name}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="w-56">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
              />
            </div>

            {/* Class Filter for Teacher */}
            {!capabilities.canManageAcademicEntities && (
              <select
                aria-label="Lọc theo lớp giảng dạy"
                className="h-9 rounded-xl border border-default-200 bg-white px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-neutral-900"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="all">Tất cả lớp được phân công</option>
                {assignedClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    [{cls.code}] {cls.name}
                  </option>
                ))}
              </select>
            )}

            {/* Admin-only Mutation Buttons */}
            {capabilities.canManageAcademicEntities && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full font-medium text-xs h-9"
                  isPending={isImporting}
                  onPress={handleImportFile}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="size-4 mr-1 text-default-600"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                    />
                  </svg>
                  Nhập từ file
                </Button>

                {semesters.length > 0 && students.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full font-medium text-xs h-9"
                    onPress={() => {
                      setEnrollStudentId(students[0]?.id || '')
                      setEnrollSemesterId(
                        selectedSemesterId !== 'all' ? selectedSemesterId : semesters[0]?.id || ''
                      )
                      setShowEnrollModal(true)
                    }}
                  >
                    + Ghi danh khóa học
                  </Button>
                )}

                <Button
                  variant="primary"
                  className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800"
                  onPress={() => setShowAddForm(!showAddForm)}
                >
                  {showAddForm ? 'Đóng form' : '+ Thêm học viên'}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center gap-2 border-b border-default-200/80 pb-2">
          <button
            type="button"
            onClick={() => setViewMode('semester')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'semester'
                ? 'bg-neutral-900 text-white shadow-xs'
                : 'text-default-600 hover:text-foreground hover:bg-default-100'
            }`}
          >
            {capabilities.isAssignmentScoped
              ? `Học viên các lớp giảng dạy (${enrollments.length})`
              : `Theo khóa học (${selectedSemester ? selectedSemester.name : 'Tất cả khóa'}) (${enrollments.length})`}
          </button>
          {capabilities.canViewGlobalStudents && (
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'all'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'text-default-600 hover:text-foreground hover:bg-default-100'
              }`}
            >
              Tất cả hồ sơ học viên ({students.length})
            </button>
          )}
        </div>

        {/* Status Notification Message */}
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

        {/* Add Student Collapsible Form Card */}
        {showAddForm && (
          <Card className="p-6 rounded-3xl border border-default-200/80 bg-default-50/60 shadow-xs transition-all">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                e.stopPropagation()
                form.handleSubmit()
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1">
                <h3 className="font-bold text-base text-foreground">Thêm Học Viên Mới</h3>
                <p className="text-xs text-default-500">
                  Nhập họ và tên học viên để thêm vào cơ sở dữ liệu.
                </p>
              </div>

              <div className="max-w-md">
                <form.Field
                  name="name"
                  validators={{
                    onChange: studentNameSchema
                  }}
                >
                  {(field) => {
                    const errorMessage = field.state.meta.errors?.[0]
                      ? typeof field.state.meta.errors[0] === 'string'
                        ? field.state.meta.errors[0]
                        : (field.state.meta.errors[0] as any)?.message
                      : null

                    return (
                      <TextField
                        isRequired
                        fullWidth
                        isInvalid={Boolean(errorMessage)}
                        name={field.name}
                      >
                        <Label>Họ và tên học viên</Label>
                        <Input
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                          autoFocus
                        />
                        {errorMessage && <FieldError>{errorMessage}</FieldError>}
                      </TextField>
                    )
                  }}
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
                      Lưu học viên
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

      {/* Main Student List Table */}
      <Card className="rounded-3xl border border-default-200/70 overflow-hidden bg-white shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-default-400 text-sm animate-pulse">
            Đang tải dữ liệu học viên...
          </div>
        ) : viewMode === 'semester' ? (
          /* TAB 1: Enrolled Students in Semester */
          filteredEnrollments.length === 0 ? (
            <div className="p-16 flex flex-col items-center justify-center text-center gap-3">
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
                    d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                  />
                </svg>
              </div>
              <h3 className="font-bold text-base text-foreground">
                Chưa có học viên ghi danh vào khóa này
              </h3>
              <p className="text-xs text-default-500 max-w-sm">
                Bạn có thể ghi danh học viên hiện có hoặc thêm học viên mới và chọn đối tượng đào tạo tương ứng.
              </p>
              {students.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full mt-2"
                  onPress={() => {
                    setEnrollStudentId(students[0].id)
                    setEnrollSemesterId(
                      selectedSemesterId !== 'all' ? selectedSemesterId : semesters[0]?.id || ''
                    )
                    setShowEnrollModal(true)
                  }}
                >
                  + Ghi danh học viên ngay
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-default-50/70 border-b border-default-200/70 text-default-500 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-6 py-3.5 w-16">STT</th>
                    <th className="px-6 py-3.5">Họ và tên</th>
                    <th className="px-6 py-3.5">Khóa học</th>
                    {capabilities.isAssignmentScoped && (
                      <th className="px-6 py-3.5">Lớp giảng dạy</th>
                    )}
                    <th className="px-6 py-3.5">Đối tượng đào tạo</th>
                    <th className="px-6 py-3.5">Ngày ghi danh</th>
                    <th className="px-6 py-3.5 w-36 text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-default-100">
                  {filteredEnrollments.map((enr, index) => (
                    <tr key={enr.id} className="hover:bg-default-50/60 transition-colors">
                      <td className="px-6 py-4 text-default-400 font-mono">{index + 1}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-full bg-default-100 border border-default-200 flex items-center justify-center font-bold text-xs text-default-700 shrink-0">
                            {enr.studentName.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-sm text-foreground">
                            {enr.studentName}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-default-600 font-medium">
                        {enr.semesterName}
                      </td>
                      {capabilities.isAssignmentScoped && (
                        <td className="px-6 py-4 text-default-700 font-medium">
                          {enr.classNames || '-'}
                        </td>
                      )}
                      <td className="px-6 py-4">
                        {enr.curriculumName ? (
                          <span className="font-medium text-foreground">
                            {enr.curriculumName}
                          </span>
                        ) : (
                          <span className="text-default-400 italic">Học phần tự chọn</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-default-500">
                        {formatDate(enr.enrolledAt)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {capabilities.canManageAcademicEntities ? (
                          <select
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border-0 cursor-pointer focus:outline-none ${
                              enr.status === 'active'
                                ? 'bg-success-50 text-success-700'
                                : enr.status === 'paused'
                                  ? 'bg-warning-50 text-warning-700'
                                  : 'bg-default-100 text-default-700'
                            }`}
                            value={enr.status}
                            onChange={(e) =>
                              handleUpdateStatus(
                                enr.id,
                                e.target.value as 'active' | 'paused' | 'completed'
                              )
                            }
                          >
                            <option value="active">Đang học</option>
                            <option value="paused">Bảo lưu</option>
                            <option value="completed">Hoàn thành</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              enr.status === 'active'
                                ? 'bg-success-50 text-success-700'
                                : enr.status === 'paused'
                                  ? 'bg-warning-50 text-warning-700'
                                  : 'bg-default-100 text-default-700'
                            }`}
                          >
                            {enr.status === 'active'
                              ? 'Đang học'
                              : enr.status === 'paused'
                                ? 'Bảo lưu'
                                : 'Hoàn thành'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          /* TAB 2: All Master Students */
          students.length === 0 ? (
            <div className="p-16 flex flex-col items-center justify-center text-center gap-3">
              <h3 className="font-bold text-base text-foreground">Chưa có học viên nào</h3>
              <p className="text-xs text-default-500 max-w-sm">
                Thêm học viên mới hoặc nhập từ file Excel.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-default-50/70 border-b border-default-200/70 text-default-500 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-6 py-3.5 w-16">STT</th>
                    <th className="px-6 py-3.5">Họ và tên</th>
                    <th className="px-6 py-3.5">Ngày tạo hồ sơ</th>
                    <th className="px-6 py-3.5 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-default-100">
                  {students.map((student, index) => (
                    <tr key={student.id} className="hover:bg-default-50/60 transition-colors">
                      <td className="px-6 py-4 text-default-400 font-mono">{index + 1}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-full bg-default-100 border border-default-200 flex items-center justify-center font-bold text-xs text-default-700 shrink-0">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-sm text-foreground">
                            {student.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-default-500">
                        {formatDate(student.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full text-xs h-7 px-3"
                          onPress={() => openEnrollModalForStudent(student.id)}
                        >
                          + Ghi danh khóa
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </Card>

      {/* Enrollment Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-default-200">
            <h3 className="text-lg font-bold text-foreground">Ghi Danh Học Viên Vào Khóa Học</h3>
            <p className="text-xs text-default-500 mb-4">
              Gán học viên vào khóa học cụ thể cùng đối tượng đào tạo nếu có.
            </p>

            <form onSubmit={handleEnrollSubmit} className="flex flex-col gap-4">
              {/* Student Select (ComboBox) */}
              <ComboBox
                fullWidth
                selectedKey={enrollStudentId || null}
                onSelectionChange={(key) => setEnrollStudentId(key ? String(key) : '')}
              >
                <Label>Học viên</Label>
                <ComboBox.InputGroup>
                  <Input />
                  <ComboBox.Trigger />
                </ComboBox.InputGroup>
                <ComboBox.Popover>
                  <ListBox>
                    {students.map((s) => (
                      <ListBox.Item key={s.id} id={s.id} textValue={`${s.name} ${s.phone || ''}`}>
                        <div className="flex flex-col text-xs">
                          <span className="font-semibold">{s.name}</span>
                          {s.phone && <span className="text-[11px] text-neutral-500">{s.phone}</span>}
                        </div>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </ComboBox.Popover>
              </ComboBox>

              {/* Semester Select (ComboBox) */}
              <ComboBox
                fullWidth
                selectedKey={enrollSemesterId || null}
                onSelectionChange={(key) => setEnrollSemesterId(key ? String(key) : '')}
              >
                <Label>Khóa học</Label>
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

              {/* Curriculum Select (Optional ComboBox) */}
              <ComboBox
                fullWidth
                selectedKey={enrollCurriculumId || 'none'}
                onSelectionChange={(key) => setEnrollCurriculumId(key && key !== 'none' ? String(key) : '')}
              >
                <Label>Đối tượng đào tạo (tuỳ chọn)</Label>
                <ComboBox.InputGroup>
                  <Input />
                  <ComboBox.Trigger />
                </ComboBox.InputGroup>
                <ComboBox.Popover>
                  <ListBox>
                    <ListBox.Item key="none" id="none" textValue="-- Không theo đối tượng đào tạo (Học môn độc lập) --">
                      <span className="text-xs text-neutral-500 italic">-- Không theo đối tượng đào tạo (Học môn độc lập) --</span>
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

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowEnrollModal(false)}
                >
                  Hủy
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  type="submit"
                  className="rounded-full px-5 bg-black text-white hover:bg-neutral-800"
                  isPending={isEnrolling}
                >
                  Lưu ghi danh
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
