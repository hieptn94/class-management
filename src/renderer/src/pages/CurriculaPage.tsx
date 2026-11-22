import React, { useState, useEffect } from 'react'
import { Card, Button, Input, TextField, Label, FieldError, ComboBox, ListBox } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { Curriculum, Subject, AssignedSubject } from '../../../../preload'
import { curriculumSchema } from '../schemas/education'

export const CurriculaPage: React.FC = () => {
  const [curriculaList, setCurriculaList] = useState<Curriculum[]>([])
  const [subjectsList, setSubjectsList] = useState<Subject[]>([])
  const [selectedCurriculumId, setSelectedCurriculumId] = useState<string | null>(null)
  const [currentSubjects, setCurrentSubjects] = useState<AssignedSubject[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [assigningStage, setAssigningStage] = useState<{ curriculumId: string; stageOrder: number } | null>(null)
  const [selectedSubjectToAssign, setSelectedSubjectToAssign] = useState<string>('')
  const [isAssignRequired, setIsAssignRequired] = useState(true)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadCurriculaAndSubjects = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const [currRes, subRes] = await Promise.all([
        window.api.curricula.list(),
        window.api.subjects.list()
      ])

      if (currRes.success) {
        setCurriculaList(currRes.curricula)
        if (currRes.curricula.length > 0 && !selectedCurriculumId) {
          setSelectedCurriculumId(currRes.curricula[0].id)
        }
      }
      if (subRes.success) {
        setSubjectsList(subRes.subjects)
        if (subRes.subjects.length > 0) {
          setSelectedSubjectToAssign(subRes.subjects[0].id)
        }
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu khung đào tạo:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const loadCurriculumDetails = async (id: string): Promise<void> => {
    try {
      setIsLoadingDetails(true)
      const res = await window.api.curricula.getWithSubjects({ id })
      if (res.success && res.subjects) {
        setCurrentSubjects(res.subjects)
      } else {
        setCurrentSubjects([])
      }
    } catch (err) {
      console.error('Lỗi khi tải chi tiết khung đào tạo:', err)
    } finally {
      setIsLoadingDetails(false)
    }
  }

  useEffect(() => {
    loadCurriculaAndSubjects()
  }, [])

  useEffect(() => {
    if (selectedCurriculumId) {
      loadCurriculumDetails(selectedCurriculumId)
    } else {
      setCurrentSubjects([])
    }
  }, [selectedCurriculumId])

  const form = useForm({
    defaultValues: {
      code: '',
      name: '',
      description: '',
      stagesCount: 2
    },
    onSubmit: async ({ value }) => {
      setStatusMessage(null)
      const res = await window.api.curricula.create({
        code: value.code.trim().toUpperCase(),
        name: value.name.trim(),
        description: value.description?.trim() || undefined,
        stagesCount: Number(value.stagesCount) || 2
      })

      if (res.success && res.curriculum) {
        setStatusMessage({
          type: 'success',
          text: `Đã thêm đối tượng đào tạo "${value.name}" thành công!`
        })
        form.reset()
        setShowAddForm(false)
        await loadCurriculaAndSubjects()
        setSelectedCurriculumId(res.curriculum.id)
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Có lỗi xảy ra khi tạo đối tượng đào tạo.'
        })
      }
    }
  })

  const handleAssignSubject = async (): Promise<void> => {
    if (!assigningStage || !selectedSubjectToAssign) return

    setStatusMessage(null)
    const res = await window.api.curricula.addSubject({
      curriculumId: assigningStage.curriculumId,
      subjectId: selectedSubjectToAssign,
      stageOrder: assigningStage.stageOrder,
      isRequired: isAssignRequired
    })

    if (res.success) {
      setStatusMessage({
        type: 'success',
        text: 'Đã gán môn học vào giai đoạn thành công!'
      })
      setAssigningStage(null)
      if (selectedCurriculumId) {
        await loadCurriculumDetails(selectedCurriculumId)
      }
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error || 'Lỗi khi gán môn học vào đối tượng đào tạo.'
      })
    }
  }

  const handleRemoveSubject = async (assignedSubjectId: string, subjectName: string): Promise<void> => {
    if (confirm(`Bạn có chắc muốn bỏ môn "${subjectName}" ra khỏi đối tượng đào tạo này?`)) {
      const res = await window.api.curricula.removeSubject({ id: assignedSubjectId })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã bỏ môn "${subjectName}".` })
        if (selectedCurriculumId) {
          await loadCurriculumDetails(selectedCurriculumId)
        }
      }
    }
  }

  const handleDeleteCurriculum = async (id: string, name: string): Promise<void> => {
    if (confirm(`Bạn có chắc muốn xóa đối tượng đào tạo "${name}" không?`)) {
      const res = await window.api.curricula.delete({ id })
      if (res.success) {
        setStatusMessage({ type: 'success', text: `Đã xóa đối tượng đào tạo "${name}".` })
        setSelectedCurriculumId(null)
        await loadCurriculaAndSubjects()
      }
    }
  }

  const selectedCurriculum = curriculaList.find((c) => c.id === selectedCurriculumId)

  // Total periods in current curriculum
  const totalPeriods = currentSubjects.reduce((acc, curr) => acc + (curr.subjectPeriods || 0), 0)

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              Đối tượng đào tạo
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="primary"
              className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800"
              onPress={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? 'Đóng form' : '+ Thêm đối tượng đào tạo'}
            </Button>
          </div>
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

        {/* Add Curriculum Form */}
        {showAddForm && (
          <Card className="p-6 rounded-3xl border border-default-200/80 bg-default-50/60 shadow-xs">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                e.stopPropagation()
                form.handleSubmit()
              }}
              className="flex flex-col gap-4"
            >
              <div>
                <h3 className="font-bold text-base text-foreground">Tạo Đối Tượng Đào Tạo Mới</h3>
                <p className="text-xs text-default-500">
                  Định nghĩa đối tượng đào tạo chuẩn để tái sử dụng và ghi danh học viên.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <form.Field
                  name="code"
                  validators={{
                    onChange: curriculumSchema.shape.code
                  }}
                >
                  {(field) => {
                    const errorMessage = field.state.meta.errors?.[0]
                      ? typeof field.state.meta.errors[0] === 'string'
                        ? field.state.meta.errors[0]
                        : (field.state.meta.errors[0] as any)?.message
                      : null

                    return (
                      <TextField isRequired fullWidth isInvalid={Boolean(errorMessage)} name={field.name}>
                        <Label>Mã đối tượng đào tạo</Label>
                        <Input
                          placeholder="VD: FE-DEV, DATA-PRO..."
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                        />
                        {errorMessage && <FieldError>{errorMessage}</FieldError>}
                      </TextField>
                    )
                  }}
                </form.Field>

                <div className="md:col-span-2">
                  <form.Field
                    name="name"
                    validators={{
                      onChange: curriculumSchema.shape.name
                    }}
                  >
                    {(field) => {
                      const errorMessage = field.state.meta.errors?.[0]
                        ? typeof field.state.meta.errors[0] === 'string'
                          ? field.state.meta.errors[0]
                          : (field.state.meta.errors[0] as any)?.message
                        : null

                      return (
                        <TextField isRequired fullWidth isInvalid={Boolean(errorMessage)} name={field.name}>
                          <Label>Tên đối tượng đào tạo</Label>
                          <Input
                            placeholder="VD: Lập Trình Frontend Chuyên Nghiệp"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                            onBlur={field.handleBlur}
                          />
                          {errorMessage && <FieldError>{errorMessage}</FieldError>}
                        </TextField>
                      )
                    }}
                  </form.Field>
                </div>

                <div className="md:col-span-2">
                  <form.Field name="description">
                    {(field) => (
                      <TextField fullWidth name={field.name}>
                        <Label>Mô tả lộ trình</Label>
                        <Input
                          placeholder="Mục tiêu khóa học, đối tượng đào tạo..."
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </TextField>
                    )}
                  </form.Field>
                </div>

                <div>
                  <form.Field
                    name="stagesCount"
                    validators={{
                      onChange: curriculumSchema.shape.stagesCount
                    }}
                  >
                    {(field) => {
                      const errorMessage = field.state.meta.errors?.[0]
                        ? typeof field.state.meta.errors[0] === 'string'
                          ? field.state.meta.errors[0]
                          : (field.state.meta.errors[0] as any)?.message
                        : null

                      return (
                        <TextField isRequired fullWidth isInvalid={Boolean(errorMessage)} name={field.name}>
                          <Label>Số giai đoạn (Stage)</Label>
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            value={field.state.value.toString()}
                            onChange={(e) => field.handleChange(Number(e.target.value))}
                          />
                          {errorMessage && <FieldError>{errorMessage}</FieldError>}
                        </TextField>
                      )
                    }}
                  </form.Field>
                </div>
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
                      Lưu đối tượng đào tạo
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

      {/* Main Content Layout: Sidebar of Curricula + Details View */}
      {isLoading ? (
        <div className="p-12 text-center text-default-400 text-sm animate-pulse">
          Đang tải dữ liệu đối tượng đào tạo...
        </div>
      ) : curriculaList.length === 0 ? (
        <Card className="rounded-3xl border border-default-200/70 p-16 flex flex-col items-center justify-center text-center gap-3">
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
                d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
              />
            </svg>
          </div>
          <h3 className="font-bold text-base text-foreground">Chưa có đối tượng đào tạo nào</h3>
          <p className="text-xs text-default-500 max-w-sm">
            Tạo đối tượng đào tạo mới để nhóm các môn học theo từng giai đoạn (Stage 1, Stage 2...).
          </p>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full mt-2"
            onPress={() => setShowAddForm(true)}
          >
            + Tạo đối tượng đào tạo đầu tiên
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Curricula List */}
          <div className="lg:col-span-4 flex flex-col gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-default-400 px-1">
              Danh sách lộ trình
            </span>
            <div className="flex flex-col gap-2">
              {curriculaList.map((curr) => {
                const isSelected = curr.id === selectedCurriculumId
                return (
                  <button
                    key={curr.id}
                    type="button"
                    onClick={() => setSelectedCurriculumId(curr.id)}
                    className={`flex flex-col gap-1.5 p-4 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                        : 'border-default-200/80 bg-white hover:border-default-300 hover:bg-default-50/50 text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-default-100 text-default-700'
                        }`}
                      >
                        {curr.code}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isSelected ? 'text-neutral-300' : 'text-default-400'
                        }`}
                      >
                        {curr.stagesCount} giai đoạn
                      </span>
                    </div>

                    <h4 className="font-bold text-sm tracking-tight">{curr.name}</h4>

                    {curr.description && (
                      <p
                        className={`text-xs line-clamp-2 ${
                          isSelected ? 'text-neutral-300' : 'text-default-500'
                        }`}
                      >
                        {curr.description}
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Selected Curriculum Detailed Stages */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {selectedCurriculum ? (
              <Card className="rounded-3xl border border-default-200/70 p-6 bg-white shadow-xs flex flex-col gap-6">
                {/* Curriculum Details Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-default-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-default-100 text-default-800">
                        {selectedCurriculum.code}
                      </span>
                      <h2 className="text-xl font-extrabold text-foreground tracking-tight">
                        {selectedCurriculum.name}
                      </h2>
                    </div>
                    {selectedCurriculum.description && (
                      <p className="text-xs text-default-500 mt-1">
                        {selectedCurriculum.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-default-500 font-medium">
                      Tổng số: <strong>{currentSubjects.length}</strong> môn ({totalPeriods} buổi)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full text-danger-600 border-danger-200 hover:bg-danger-50 h-8 px-3 text-xs"
                      onPress={() =>
                        handleDeleteCurriculum(selectedCurriculum.id, selectedCurriculum.name)
                      }
                    >
                      Xóa đối tượng
                    </Button>
                  </div>
                </div>

                {/* Stage Breakdown */}
                {isLoadingDetails ? (
                  <div className="p-8 text-center text-default-400 text-sm animate-pulse">
                    Đang tải chi tiết các giai đoạn...
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {Array.from({ length: selectedCurriculum.stagesCount }, (_, i) => i + 1).map(
                      (stageNum) => {
                        const stageSubjects = currentSubjects.filter((s) => s.stageOrder === stageNum)
                        const stagePeriods = stageSubjects.reduce(
                          (sum, s) => sum + (s.subjectPeriods || 0),
                          0
                        )

                        const isCurrentlyAssigning =
                          assigningStage?.curriculumId === selectedCurriculum.id &&
                          assigningStage?.stageOrder === stageNum

                        return (
                          <div
                            key={stageNum}
                            className="rounded-2xl border border-default-200/80 bg-default-50/40 p-4.5 flex flex-col gap-3"
                          >
                            {/* Stage Header */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <span className="size-6 rounded-full bg-neutral-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                  {stageNum}
                                </span>
                                <h4 className="font-bold text-sm text-foreground">
                                  Giai đoạn {stageNum}
                                </h4>
                                <span className="text-xs text-default-400">
                                  • {stageSubjects.length} môn ({stagePeriods} buổi)
                                </span>
                              </div>

                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-full text-xs h-7 px-3 font-medium bg-white"
                                onPress={() => {
                                  if (isCurrentlyAssigning) {
                                    setAssigningStage(null)
                                  } else {
                                    setAssigningStage({
                                      curriculumId: selectedCurriculum.id,
                                      stageOrder: stageNum
                                    })
                                  }
                                }}
                              >
                                {isCurrentlyAssigning ? 'Đóng' : '+ Gán môn học'}
                              </Button>
                            </div>

                            {/* Assign Subject Form Drawer */}
                            {isCurrentlyAssigning && (
                              <div className="p-4 rounded-xl bg-white border border-default-200 shadow-xs flex flex-col gap-3">
                                <span className="text-xs font-bold text-foreground">
                                  Gán môn học vào Giai đoạn {stageNum}
                                </span>

                                {subjectsList.length === 0 ? (
                                  <p className="text-xs text-danger-500">
                                    Chưa có môn học nào trong danh mục. Vui lòng vào trang "Môn học" để tạo trước!
                                  </p>
                                ) : (
                                  <div className="flex flex-col sm:flex-row items-center gap-3">
                                    <div className="w-full sm:flex-1">
                                      <ComboBox
                                        fullWidth
                                        aria-label="Chọn môn học để gán"
                                        selectedKey={selectedSubjectToAssign || null}
                                        onSelectionChange={(key) => setSelectedSubjectToAssign(key ? String(key) : '')}
                                      >
                                        <ComboBox.InputGroup>
                                          <Input placeholder="Tìm hoặc chọn môn học..." />
                                          <ComboBox.Trigger />
                                        </ComboBox.InputGroup>
                                        <ComboBox.Popover>
                                          <ListBox>
                                            {subjectsList.map((s) => (
                                              <ListBox.Item key={s.id} id={s.id} textValue={`[${s.code}] ${s.name} (${s.periods} buổi)`}>
                                                <div className="flex flex-col text-xs">
                                                  <span className="font-semibold">[{s.code}] {s.name}</span>
                                                  <span className="text-[11px] text-neutral-500">{s.periods} buổi học</span>
                                                </div>
                                                <ListBox.ItemIndicator />
                                              </ListBox.Item>
                                            ))}
                                          </ListBox>
                                        </ComboBox.Popover>
                                      </ComboBox>
                                    </div>

                                    <label className="flex items-center gap-2 cursor-pointer text-xs text-default-700 shrink-0 select-none">
                                      <input
                                        type="checkbox"
                                        checked={isAssignRequired}
                                        onChange={(e) => setIsAssignRequired(e.target.checked)}
                                        className="rounded border-default-300"
                                      />
                                      Bắt buộc
                                    </label>

                                    <Button
                                      size="sm"
                                      variant="primary"
                                      className="rounded-full px-4 h-9 bg-black text-white hover:bg-neutral-800 text-xs shrink-0"
                                      onPress={handleAssignSubject}
                                    >
                                      Lưu gán môn
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Subjects List in Stage */}
                            {stageSubjects.length === 0 ? (
                              <p className="text-xs text-default-400 italic py-1 px-1">
                                Chưa có môn học nào trong giai đoạn này.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {stageSubjects.map((sub) => (
                                  <div
                                    key={sub.id}
                                    className="flex items-center justify-between p-3 rounded-xl bg-white border border-default-200/70 shadow-2xs"
                                  >
                                    <div className="flex items-center gap-2.5 overflow-hidden">
                                      <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-default-100 text-default-800 shrink-0">
                                        {sub.subjectCode}
                                      </span>
                                      <div className="flex flex-col overflow-hidden">
                                        <span className="font-semibold text-xs text-foreground truncate">
                                          {sub.subjectName}
                                        </span>
                                        <span className="text-[11px] text-default-400">
                                          {sub.subjectPeriods} buổi •{' '}
                                          {sub.isRequired ? 'Bắt buộc' : 'Tự chọn'}
                                        </span>
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      title="Bỏ môn khỏi giai đoạn"
                                      onClick={() => handleRemoveSubject(sub.id, sub.subjectName)}
                                      className="size-7 flex items-center justify-center rounded-lg text-default-400 hover:text-danger-600 hover:bg-danger-50 transition-colors shrink-0"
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
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      }
                    )}
                  </div>
                )}
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
