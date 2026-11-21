import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

// 1. Tài khoản đăng nhập
export const accounts = sqliteTable('accounts', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(), // Phone number
  passwordHash: text('password_hash').notNull(),
  recoveryCodeHash: text('recovery_code_hash').notNull(),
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

// 4. Kỳ học linh hoạt (Flexible Semesters / Modular Terms)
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
