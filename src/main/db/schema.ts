import { sqliteTable, text, integer, uniqueIndex, real } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

// 1. Tài khoản đăng nhập
export const accounts = sqliteTable('accounts', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(), // Phone number
  passwordHash: text('password_hash').notNull(),
  recoveryCodeHash: text('recovery_code_hash').notNull(),
  role: text('role', { enum: ['admin', 'teacher'] })
    .notNull()
    .default('teacher'),
  isRoot: integer('is_root', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 2. Hồ sơ người dùng
export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  accountId: text('account_id')
    .notNull()
    .unique()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  email: text('email'),
  phone: text('phone'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 3. Học viên
export const students = sqliteTable('students', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 4. Khóa học linh hoạt (Flexible Semesters / Modular Courses)
export const semesters = sqliteTable('semesters', {
  id: text('id').primaryKey(),
  name: text('name').notNull(), // VD: "Khóa Hè 2026", "Kỳ 1", "Khóa K01"
  year: text('year'), // Tag năm tùy chọn, VD: "2026", "2026-2027"
  startDate: text('start_date'),
  endDate: text('end_date'),
  status: text('status', { enum: ['active', 'upcoming', 'completed', 'continuous'] })
    .notNull()
    .default('active'),
  color: text('color').default('blue'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 5. Môn học chuẩn (Subjects)
export const subjects = sqliteTable('subjects', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(), // VD: "MATH12", "PHYS11"
  name: text('name').notNull(), // VD: "Toán 12", "Vật Lý 11"
  description: text('description'),
  periods: integer('periods').default(30), // Số buổi dự kiến
  color: text('color').default('emerald'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 6. Khung chương trình đào tạo (Learning Curriculum)
export const curricula = sqliteTable('curricula', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(), // VD: "CT-KHOIA", "IELTS-6.5"
  name: text('name').notNull(), // VD: "Luyện thi Đại học Khối A"
  description: text('description'),
  stagesCount: integer('stages_count').default(2), // Số giai đoạn / kỳ của lộ trình
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 7. Môn học trong khung chương trình (Curriculum Subjects)
export const curriculumSubjects = sqliteTable('curriculum_subjects', {
  id: text('id').primaryKey(),
  curriculumId: text('curriculum_id')
    .notNull()
    .references(() => curricula.id, { onDelete: 'cascade' }),
  subjectId: text('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'cascade' }),
  stageOrder: integer('stage_order').notNull().default(1), // Giai đoạn 1, 2, 3...
  isRequired: integer('is_required', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 8. Ghi danh học viên theo kỳ linh hoạt (Semester Enrollments)
export const semesterEnrollments = sqliteTable('semester_enrollments', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'cascade' }),
  curriculumId: text('curriculum_id').references(() => curricula.id, { onDelete: 'set null' }),
  status: text('status', { enum: ['active', 'paused', 'completed'] }).notNull().default('active'),
  enrolledAt: text('enrolled_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 9. Lớp học (Classes)
export const classes = sqliteTable('classes', {
  id: text('id').primaryKey(),
  semesterId: text('semester_id')
    .notNull()
    .references(() => semesters.id, { onDelete: 'cascade' }),
  subjectId: text('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'cascade' }),
  curriculumId: text('curriculum_id').references(() => curricula.id, { onDelete: 'set null' }),
  code: text('code').notNull().unique(), // VD: "REACT-K01"
  name: text('name').notNull(), // VD: "Lớp ReactJS & TypeScript Khóa 01"
  room: text('room'), // VD: "Phòng 201"
  color: text('color').default('blue'),
  scheduleRule: text('schedule_rule'), // JSON lưu cấu hình thời khóa biểu tuần
  status: text('status', { enum: ['active', 'upcoming', 'completed'] })
    .notNull()
    .default('active'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 10. Bài học trong môn học (Lessons)
export const lessons = sqliteTable('lessons', {
  id: text('id').primaryKey(),
  subjectId: text('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'cascade' }),
  order: integer('order').notNull().default(1),
  title: text('title').notNull(),
  type: text('type', { enum: ['theory', 'practice', 'exam'] })
    .notNull()
    .default('theory'),
  sessionCount: integer('session_count').notNull().default(1),
  description: text('description'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 11. Xếp lịch buổi học thực tế & nhiệm vụ chuyên môn trên Calendar (Session Schedules)
export const sessionSchedules = sqliteTable('session_schedules', {
  id: text('id').primaryKey(),
  type: text('type', {
    enum: ['teaching', 'custom_activity', 'exam_module', 'exam_graduation', 'other_duty']
  })
    .notNull()
    .default('teaching'),
  title: text('title'),
  activityType: text('activity_type'),
  locationType: text('location_type', { enum: ['hall', 'field'] }).default('hall'),
  quantity: real('quantity').default(1),
  standardHours: real('standard_hours'),
  rawHours: real('raw_hours'),
  classId: text('class_id').references(() => classes.id, { onDelete: 'cascade' }),
  lessonId: text('lesson_id').references(() => lessons.id, { onDelete: 'cascade' }),
  sessionIndex: integer('session_index').default(1),
  semesterId: text('semester_id').references(() => semesters.id, { onDelete: 'cascade' }),
  subjectId: text('subject_id').references(() => subjects.id, { onDelete: 'cascade' }),
  curriculumId: text('curriculum_id').references(() => curricula.id, { onDelete: 'set null' }),
  teacherId: text('teacher_id').references(() => profiles.id, { onDelete: 'set null' }),
  teacherName: text('teacher_name'),
  date: text('date').notNull(), // "YYYY-MM-DD"
  startTime: text('start_time').notNull(), // "HH:MM"
  endTime: text('end_time').notNull(), // "HH:MM"
  room: text('room'),
  status: text('status', { enum: ['scheduled', 'completed', 'cancelled'] })
    .notNull()
    .default('scheduled'),
  evaluation: text('evaluation', { enum: ['good', 'pass', 'fail'] }), // Đánh giá tổng thể buổi học
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
})

// 12. Điểm danh & Đánh giá học viên (Attendance & Evaluations)
export const attendances = sqliteTable(
  'attendances',
  {
    id: text('id').primaryKey(),
    scheduleId: text('schedule_id')
      .notNull()
      .references(() => sessionSchedules.id, { onDelete: 'cascade' }),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    status: text('status', { enum: ['present', 'absent'] })
      .notNull()
      .default('present'),
    evaluation: text('evaluation', { enum: ['good', 'pass', 'fail'] }),
    remarks: text('remarks'), // Ghi chú cá nhân (Optional khi có mặt, Bắt buộc lý do khi vắng)
    createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
    updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
  },
  (table) => [
    uniqueIndex('schedule_student_unique_idx').on(table.scheduleId, table.studentId)
  ]
)

// 13. Phân công giảng viên theo (Giảng viên, Lớp học, Khóa học)
export const teacherClassAssignments = sqliteTable(
  'teacher_class_assignments',
  {
    id: text('id').primaryKey(),
    teacherId: text('teacher_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    semesterId: text('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
  },
  (table) => [
    uniqueIndex('teacher_class_semester_unique_idx').on(
      table.teacherId,
      table.classId,
      table.semesterId
    )
  ]
)

// TypeScript types
export type Account = typeof accounts.$inferSelect
export type NewAccount = typeof accounts.$inferInsert
export type Profile = typeof profiles.$inferSelect
export type NewProfile = typeof profiles.$inferInsert
export type Student = typeof students.$inferSelect
export type NewStudent = typeof students.$inferInsert
export type Semester = typeof semesters.$inferSelect
export type NewSemester = typeof semesters.$inferInsert
export type Subject = typeof subjects.$inferSelect
export type NewSubject = typeof subjects.$inferInsert
export type Curriculum = typeof curricula.$inferSelect
export type NewCurriculum = typeof curricula.$inferInsert
export type CurriculumSubject = typeof curriculumSubjects.$inferSelect
export type NewCurriculumSubject = typeof curriculumSubjects.$inferInsert
export type SemesterEnrollment = typeof semesterEnrollments.$inferSelect
export type NewSemesterEnrollment = typeof semesterEnrollments.$inferInsert
export type Class = typeof classes.$inferSelect
export type NewClass = typeof classes.$inferInsert
export type Lesson = typeof lessons.$inferSelect
export type NewLesson = typeof lessons.$inferInsert
export type SessionSchedule = typeof sessionSchedules.$inferSelect
export type NewSessionSchedule = typeof sessionSchedules.$inferInsert
export type Attendance = typeof attendances.$inferSelect
export type NewAttendance = typeof attendances.$inferInsert
export type TeacherClassAssignmentRow = typeof teacherClassAssignments.$inferSelect
export type NewTeacherClassAssignmentRow = typeof teacherClassAssignments.$inferInsert
