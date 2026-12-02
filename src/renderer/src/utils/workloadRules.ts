// Định mức giáo viên
export const TEACHER_ANNUAL_STANDARD_QUOTA = 430 // 430 giờ chuẩn / năm
export const TEACHER_ANNUAL_ADMIN_EQUIVALENT = 1290 // 1290 giờ hành chính (chỉ để tham khảo)
export const TEACHER_ANNUAL_RESEARCH_QUOTA = 150 // 150 giờ hành chính (bản thân tự tính để nắm, không đưa vào thống kê)

export const PERIOD_MINUTES = 45 // 45 phút = 01 tiết = 01 giờ giảng chưa quy đổi
export const NIGHT_START_TIME = '18:00'

export type ScheduleCategoryType =
  | 'teaching'
  | 'custom_activity'
  | 'exam_module'
  | 'exam_graduation'
  | 'other_duty'
export type LocationType = 'hall' | 'field'

export interface WorkloadActivityConfig {
  id: string
  category: ScheduleCategoryType
  group: 'compile' | 'proctor' | 'grade' | 'duty'
  label: string
  subLabel?: string
  coefficient: number // Hệ số quy đổi ra giờ chuẩn
  unit: string // 'đề' | 'bài' | 'tiết' | 'ngày' | 'bộ'
  locationType?: LocationType
  defaultColor?: string
}

export const WORKLOAD_CATEGORIES: Record<
  ScheduleCategoryType,
  { label: string; subLabel: string; color: string; badgeClass: string }
> = {
  teaching: {
    label: 'Giảng dạy theo lớp',
    subLabel: 'Class Teaching',
    color: '#3b82f6',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  custom_activity: {
    label: 'Hoạt động chuyên môn',
    subLabel: 'Custom Activity',
    color: '#6366f1',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  exam_module: {
    label: 'Thi kết thúc học phần',
    subLabel: 'Module Exam',
    color: '#8b5cf6',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  exam_graduation: {
    label: 'Thi tốt nghiệp',
    subLabel: 'Graduation Exam',
    color: '#f59e0b',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  other_duty: {
    label: 'Nhiệm vụ chuyên môn khác',
    subLabel: 'Other Professional Duties',
    color: '#10b981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
}

export const WORKLOAD_ACTIVITIES: WorkloadActivityConfig[] = [
  // --- 0. Hoạt động chuyên môn tùy chỉnh (Custom Activities) ---
  {
    id: 'preparing_test',
    category: 'custom_activity',
    group: 'compile',
    label: 'Soạn đề kiểm tra / đề thi',
    subLabel: 'preparing_test',
    coefficient: 1.5,
    unit: 'đề'
  },
  {
    id: 'supervising_exam',
    category: 'custom_activity',
    group: 'proctor',
    label: 'Coi thi',
    subLabel: 'supervising_exam',
    coefficient: 0.3,
    unit: 'tiết'
  },
  // --- 1. Thi kết thúc học phần (Module Exam) ---
  // Biên soạn đề thi
  {
    id: 'exam_module_compile_mcq',
    category: 'exam_module',
    group: 'compile',
    label: 'Biên soạn 01 đề thi trắc nghiệm kèm theo đáp án (KTHP)',
    coefficient: 2.0,
    unit: 'đề'
  },
  {
    id: 'exam_module_compile_essay',
    category: 'exam_module',
    group: 'compile',
    label: 'Biên soạn 01 đề thi viết tự luận kèm theo đáp án (KTHP)',
    coefficient: 1.5,
    unit: 'đề'
  },
  {
    id: 'exam_module_compile_practice',
    category: 'exam_module',
    group: 'compile',
    label: 'Biên soạn 01 đề thi thực hành kèm theo đáp án (KTHP)',
    coefficient: 1.0,
    unit: 'đề'
  },
  {
    id: 'exam_module_compile_oral',
    category: 'exam_module',
    group: 'compile',
    label: 'Biên soạn 01 đề thi vấn đáp kèm theo đáp án (KTHP)',
    coefficient: 0.75,
    unit: 'đề'
  },
  // Coi thi
  {
    id: 'exam_module_proctor',
    category: 'exam_module',
    group: 'proctor',
    label: 'Coi thi kết thúc học phần 01 tiết',
    coefficient: 0.3,
    unit: 'tiết'
  },
  // Chấm thi
  {
    id: 'exam_module_grade_mcq',
    category: 'exam_module',
    group: 'grade',
    label: 'Chấm thi 01 bài trắc nghiệm (KTHP)',
    coefficient: 0.1,
    unit: 'bài'
  },
  {
    id: 'exam_module_grade_mcq_essay',
    category: 'exam_module',
    group: 'grade',
    label: 'Chấm bài thi trắc nghiệm có 1 phần tự luận (KTHP)',
    coefficient: 0.15,
    unit: 'bài'
  },
  {
    id: 'exam_module_grade_essay',
    category: 'exam_module',
    group: 'grade',
    label: 'Chấm thi 01 bài viết tự luận (KTHP)',
    coefficient: 0.2,
    unit: 'bài'
  },
  {
    id: 'exam_module_grade_oral_hall',
    category: 'exam_module',
    group: 'grade',
    label: 'Chấm thi vấn đáp, thực hành 01 tiết trong giảng đường (KTHP)',
    coefficient: 0.5,
    unit: 'tiết',
    locationType: 'hall'
  },
  {
    id: 'exam_module_grade_oral_field',
    category: 'exam_module',
    group: 'grade',
    label: 'Chấm thi vấn đáp, thực hành 01 tiết ngoài thao trường, bãi tập, xưởng (KTHP)',
    coefficient: 0.75,
    unit: 'tiết',
    locationType: 'field'
  },
  {
    id: 'exam_module_grade_staff_draw',
    category: 'exam_module',
    group: 'grade',
    label: 'Chấm bài thi viết vẽ công tác tham mưu',
    coefficient: 0.4,
    unit: 'bài'
  },

  // --- 2. Thi tốt nghiệp (Graduation Exam) ---
  // Biên soạn đề thi
  {
    id: 'exam_graduation_compile_mcq',
    category: 'exam_graduation',
    group: 'compile',
    label: 'Biên soạn 01 đề thi trắc nghiệm kèm theo đáp án (Tốt nghiệp)',
    coefficient: 2.5,
    unit: 'đề'
  },
  {
    id: 'exam_graduation_compile_essay',
    category: 'exam_graduation',
    group: 'compile',
    label: 'Biên soạn 01 đề thi viết tự luận kèm theo đáp án (Tốt nghiệp)',
    coefficient: 2.0,
    unit: 'đề'
  },
  {
    id: 'exam_graduation_compile_practice',
    category: 'exam_graduation',
    group: 'compile',
    label: 'Biên soạn 01 đề thi thực hành kèm theo đáp án (Tốt nghiệp)',
    coefficient: 1.5,
    unit: 'đề'
  },
  {
    id: 'exam_graduation_compile_oral',
    category: 'exam_graduation',
    group: 'compile',
    label: 'Biên soạn 01 đề thi vấn đáp kèm theo đáp án (Tốt nghiệp)',
    coefficient: 1.25,
    unit: 'đề'
  },
  // Coi thi
  {
    id: 'exam_graduation_proctor',
    category: 'exam_graduation',
    group: 'proctor',
    label: 'Coi thi tốt nghiệp 01 tiết',
    coefficient: 0.5,
    unit: 'tiết'
  },
  // Chấm thi
  {
    id: 'exam_graduation_grade_mcq',
    category: 'exam_graduation',
    group: 'grade',
    label: 'Chấm thi 01 bài trắc nghiệm (Tốt nghiệp)',
    coefficient: 0.2,
    unit: 'bài'
  },
  {
    id: 'exam_graduation_grade_mcq_essay',
    category: 'exam_graduation',
    group: 'grade',
    label: 'Chấm bài tốt nghiệp: Trắc nghiệm có 1 phần tự luận',
    coefficient: 0.3,
    unit: 'bài'
  },
  {
    id: 'exam_graduation_grade_essay',
    category: 'exam_graduation',
    group: 'grade',
    label: 'Chấm thi 01 bài viết tự luận (Tốt nghiệp)',
    coefficient: 0.4,
    unit: 'bài'
  },
  {
    id: 'exam_graduation_grade_oral_hall',
    category: 'exam_graduation',
    group: 'grade',
    label: 'Chấm thi vấn đáp, thực hành 01 tiết trong giảng đường (Tốt nghiệp)',
    coefficient: 1.0,
    unit: 'tiết',
    locationType: 'hall'
  },
  {
    id: 'exam_graduation_grade_oral_field',
    category: 'exam_graduation',
    group: 'grade',
    label: 'Chấm thi vấn đáp, thực hành 01 tiết ngoài thao trường, bãi tập, xưởng (Tốt nghiệp)',
    coefficient: 1.2,
    unit: 'tiết',
    locationType: 'field'
  },

  // --- 3. Nhiệm vụ chuyên môn khác (Other Duties) ---
  {
    id: 'duty_field_guide',
    category: 'other_duty',
    group: 'duty',
    label: 'Hướng dẫn tham quan học tập, thực tập: 01 ngày làm việc',
    coefficient: 3.0,
    unit: 'ngày'
  },
  {
    id: 'duty_document_prep',
    category: 'other_duty',
    group: 'duty',
    label: 'Xây dựng văn kiện diễn tập; hội thi, tập huấn: 01 bộ',
    coefficient: 15.0,
    unit: 'bộ'
  },
  {
    id: 'duty_document_edit',
    category: 'other_duty',
    group: 'duty',
    label: 'Chỉnh sửa, bổ sung văn kiện diễn tập; hội thi, tập huấn: 01 bộ',
    coefficient: 10.0,
    unit: 'bộ'
  },
  {
    id: 'duty_live_fire',
    category: 'other_duty',
    group: 'duty',
    label: 'Dẫn bắn đạn thật (ném lựu đạn, đánh thuốc nổ, phòng nổ): 01 tiết',
    coefficient: 1.0,
    unit: 'tiết'
  }
]

export function getActivityById(activityId?: string | null): WorkloadActivityConfig | undefined {
  if (!activityId) return undefined
  return WORKLOAD_ACTIVITIES.find((a) => a.id === activityId)
}

// Tính toán hệ số lớp giảng dạy: Giảng đường vs Thao trường, Ban ngày vs Ban đêm
export function getTeachingMultiplier(locationType: LocationType, isNight: boolean): number {
  if (locationType === 'field') {
    return isNight ? 1.5 : 1.2
  }
  return isNight ? 1.2 : 1.0
}
