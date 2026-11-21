import { existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { eq, and } from 'drizzle-orm'

import * as schema from '../src/main/db/schema.ts'
import { hashSecret } from '../src/main/utils/crypto.ts'

function getCandidateDbPaths(): string[] {
  // If user passes specific DB path as argument
  const argPath = process.argv[2]
  if (argPath && !argPath.startsWith('-')) {
    return [argPath]
  }

  const paths: string[] = []

  // 1. Electron AppData DB path
  let appDataDir = ''
  if (process.platform === 'darwin') {
    appDataDir = join(os.homedir(), 'Library', 'Application Support', 'class-management')
  } else if (process.platform === 'win32') {
    appDataDir = join(process.env.APPDATA || '', 'class-management')
  } else {
    appDataDir = join(os.homedir(), '.config', 'class-management')
  }

  if (appDataDir) {
    paths.push(join(appDataDir, 'class_management.db'))
  }

  // 2. Project root local DB path (for standalone dev/tests)
  paths.push(join(process.cwd(), 'class_management.db'))

  return paths
}

async function seedDatabase(dbPath: string): Promise<void> {
  console.log(`\n======================================================`)
  console.log(`🌱 Đang khởi tạo dữ liệu mẫu cho cơ sở dữ liệu:`)
  console.log(`📂 Đường dẫn: ${dbPath}`)
  console.log(`======================================================`)

  // Ensure parent directory exists
  const parentDir = dirname(dbPath)
  if (!existsSync(parentDir)) {
    mkdirSync(parentDir, { recursive: true })
  }

  const sqlite = new Database(dbPath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  const db = drizzle(sqlite, { schema })

  // 1. Chạy migrations để chắc chắn schema mới nhất
  const migrationsFolder = join(process.cwd(), 'drizzle')
  try {
    migrate(db, { migrationsFolder })
    console.log('✅ Đã kiểm tra và chạy migrations thành công.')
  } catch (err) {
    console.error('⚠️ Lỗi khi chạy migrations:', err)
  }

  // 2. Seed Root Account & Profile (nếu chưa có tài khoản nào)
  const existingAccounts = db.select().from(schema.accounts).all()
  if (existingAccounts.length === 0) {
    const rootPhone = '0901234567'
    const rootPassword = 'Password123!'
    const rootSecretCode = 'A1B2-C3D4-E5F6-G7H8'

    const passwordHash = await hashSecret(rootPassword)
    const recoveryCodeHash = await hashSecret(rootSecretCode)

    const accountId = crypto.randomUUID()
    db.insert(schema.accounts)
      .values({
        id: accountId,
        username: rootPhone,
        passwordHash,
        recoveryCodeHash,
        isRoot: true
      })
      .run()

    db.insert(schema.profiles)
      .values({
        id: crypto.randomUUID(),
        accountId,
        fullName: 'Quản trị viên Hệ thống',
        phone: rootPhone,
        notes: 'Tài khoản gốc mặc định do script tạo'
      })
      .run()

    console.log(`✅ Đã tạo tài khoản Quản trị viên:`)
    console.log(`   - Số điện thoại: ${rootPhone}`)
    console.log(`   - Mật khẩu: ${rootPassword}`)
    console.log(`   - Mã khôi phục: ${rootSecretCode}`)
  } else {
    console.log(`ℹ️ Tài khoản quản trị đã tồn tại (${existingAccounts.length} tài khoản), bỏ qua tạo mới.`)
  }

  // 3. Seed Kỳ học linh hoạt (Semesters)
  const sampleSemesters = [
    {
      name: 'Kỳ 1 (2024 - 2025)',
      year: '2024-2025',
      startDate: '2024-09-05',
      endDate: '2025-01-15',
      status: 'completed' as const,
      color: 'blue'
    },
    {
      name: 'Kỳ 2 (2024 - 2025)',
      year: '2024-2025',
      startDate: '2025-02-10',
      endDate: '2025-06-20',
      status: 'active' as const,
      color: 'emerald'
    },
    {
      name: 'Khóa Hè 2025',
      year: '2024-2025',
      startDate: '2025-07-01',
      endDate: '2025-08-25',
      status: 'upcoming' as const,
      color: 'amber'
    },
    {
      name: 'Lớp K01 Chuyên Sâu',
      year: undefined,
      startDate: undefined,
      endDate: undefined,
      status: 'continuous' as const,
      color: 'purple'
    }
  ]

  const seededSemesters: schema.Semester[] = []
  for (const item of sampleSemesters) {
    const existing = db
      .select()
      .from(schema.semesters)
      .where(eq(schema.semesters.name, item.name))
      .get()

    if (!existing) {
      const id = crypto.randomUUID()
      db.insert(schema.semesters)
        .values({
          id,
          name: item.name,
          year: item.year,
          startDate: item.startDate,
          endDate: item.endDate,
          status: item.status,
          color: item.color
        })
        .run()
      const created = db.select().from(schema.semesters).where(eq(schema.semesters.id, id)).get()!
      seededSemesters.push(created)
    } else {
      seededSemesters.push(existing)
    }
  }
  console.log(`✅ Đã đồng bộ ${seededSemesters.length} kỳ học linh hoạt.`)

  // 4. Seed Danh mục Môn học độc lập (Subjects)
  const sampleSubjects = [
    {
      code: 'CS101',
      name: 'Lập trình Web Frontend Cơ Bản',
      description: 'Nhập môn HTML5, CSS3, Flexbox, Grid và JavaScript ES6+',
      periods: 30,
      color: 'cyan'
    },
    {
      code: 'CS102',
      name: 'Lập trình ReactJS & TypeScript',
      description: 'Hooks, Component State, Routing, Tailwind CSS & HeroUI',
      periods: 45,
      color: 'blue'
    },
    {
      code: 'CS201',
      name: 'Lập trình Backend NodeJS & Express',
      description: 'RESTful API, Middleware, Authentication, SQLite & Drizzle ORM',
      periods: 40,
      color: 'emerald'
    },
    {
      code: 'DB101',
      name: 'Cơ sở Dữ liệu & Thiết kế Schema',
      description: 'Thiết kế quan hệ, khóa ngoại, index, SQL query và tối ưu hiệu năng',
      periods: 30,
      color: 'indigo'
    },
    {
      code: 'UI101',
      name: 'Thiết kế Giao diện UI/UX với Figma',
      description: 'Nguyên lý thiết kế, wireframe, prototype và design system',
      periods: 24,
      color: 'purple'
    },
    {
      code: 'ENG01',
      name: 'Tiếng Anh Chuyên Ngành CNTT',
      description: 'Đọc hiểu tài liệu kỹ thuật, thuật ngữ lập trình và giao tiếp dự án',
      periods: 36,
      color: 'rose'
    }
  ]

  const seededSubjects: schema.Subject[] = []
  for (const item of sampleSubjects) {
    const existing = db
      .select()
      .from(schema.subjects)
      .where(eq(schema.subjects.code, item.code))
      .get()

    if (!existing) {
      const id = crypto.randomUUID()
      db.insert(schema.subjects)
        .values({
          id,
          code: item.code,
          name: item.name,
          description: item.description,
          periods: item.periods,
          color: item.color
        })
        .run()
      const created = db.select().from(schema.subjects).where(eq(schema.subjects.id, id)).get()!
      seededSubjects.push(created)
    } else {
      seededSubjects.push(existing)
    }
  }
  console.log(`✅ Đã đồng bộ ${seededSubjects.length} môn học chuẩn.`)

  // 5. Seed Khung chương trình đào tạo & Phân bổ giai đoạn (Curricula & Stages)
  const sampleCurricula = [
    {
      code: 'FE-PRO',
      name: 'Lập Trình Frontend Chuyên Nghiệp',
      description: 'Lộ trình đào tạo toàn diện kỹ sư Web Frontend từ cơ bản đến nâng cao.',
      stagesCount: 2,
      stages: [
        { stageOrder: 1, subjects: [{ code: 'CS101', isRequired: true }, { code: 'UI101', isRequired: false }] },
        { stageOrder: 2, subjects: [{ code: 'CS102', isRequired: true }] }
      ]
    },
    {
      code: 'FULLSTACK',
      name: 'Lập Trình Web Fullstack Toàn Diện',
      description: 'Trở thành lập trình viên Fullstack làm chủ cả giao diện, máy chủ và cơ sở dữ liệu.',
      stagesCount: 3,
      stages: [
        { stageOrder: 1, subjects: [{ code: 'CS101', isRequired: true }, { code: 'UI101', isRequired: false }] },
        { stageOrder: 2, subjects: [{ code: 'CS102', isRequired: true }, { code: 'DB101', isRequired: true }] },
        { stageOrder: 3, subjects: [{ code: 'CS201', isRequired: true }, { code: 'ENG01', isRequired: false }] }
      ]
    }
  ]

  const seededCurricula: schema.Curriculum[] = []
  for (const currItem of sampleCurricula) {
    let currRecord = db
      .select()
      .from(schema.curricula)
      .where(eq(schema.curricula.code, currItem.code))
      .get()

    if (!currRecord) {
      const id = crypto.randomUUID()
      db.insert(schema.curricula)
        .values({
          id,
          code: currItem.code,
          name: currItem.name,
          description: currItem.description,
          stagesCount: currItem.stagesCount
        })
        .run()
      currRecord = db.select().from(schema.curricula).where(eq(schema.curricula.id, id)).get()!
    }
    seededCurricula.push(currRecord)

    // Gán các môn học vào các giai đoạn
    for (const stage of currItem.stages) {
      for (const s of stage.subjects) {
        const sub = seededSubjects.find((x) => x.code === s.code)
        if (sub) {
          const existingAssign = db
            .select()
            .from(schema.curriculumSubjects)
            .where(
              eq(schema.curriculumSubjects.curriculumId, currRecord.id)
            )
            .all()
            .find((a) => a.subjectId === sub.id && a.stageOrder === stage.stageOrder)

          if (!existingAssign) {
            db.insert(schema.curriculumSubjects)
              .values({
                id: crypto.randomUUID(),
                curriculumId: currRecord.id,
                subjectId: sub.id,
                stageOrder: stage.stageOrder,
                isRequired: s.isRequired
              })
              .run()
          }
        }
      }
    }
  }
  console.log(`✅ Đã đồng bộ ${seededCurricula.length} khung đào tạo kèm các giai đoạn và môn học.`)

  // 6. Seed Học viên (Students tiếng Việt chuẩn)
  const vietnameseStudents = [
    'Nguyễn Văn An',
    'Trần Thị Bích Ngọc',
    'Lê Hoàng Long',
    'Phạm Minh Tuấn',
    'Vũ Phương Linh',
    'Đặng Quốc Hưng',
    'Hoàng Mai Anh',
    'Đỗ Tiến Đạt',
    'Bùi Khánh Vy',
    'Ngô Gia Huy',
    'Phan Thanh Tùng',
    'Nguyễn Thị Thu Hà'
  ]

  const seededStudents: schema.Student[] = []
  for (const studentName of vietnameseStudents) {
    const existing = db
      .select()
      .from(schema.students)
      .where(eq(schema.students.name, studentName))
      .get()

    if (!existing) {
      const id = crypto.randomUUID()
      db.insert(schema.students)
        .values({
          id,
          name: studentName
        })
        .run()
      const created = db.select().from(schema.students).where(eq(schema.students.id, id)).get()!
      seededStudents.push(created)
    } else {
      seededStudents.push(existing)
    }
  }
  console.log(`✅ Đã đồng bộ ${seededStudents.length} học viên tiếng Việt.`)

  // 7. Seed Ghi danh học viên theo kỳ (Semester Enrollments)
  const activeSemester = seededSemesters.find((s) => s.status === 'active') || seededSemesters[0]
  const continuousSemester = seededSemesters.find((s) => s.status === 'continuous')
  const feCurriculum = seededCurricula.find((c) => c.code === 'FE-PRO')
  const fsCurriculum = seededCurricula.find((c) => c.code === 'FULLSTACK')

  if (activeSemester && seededStudents.length > 0) {
    const enrollmentsToSeed = [
      { studentIdx: 0, semester: activeSemester, curr: feCurriculum, status: 'active' as const },
      { studentIdx: 1, semester: activeSemester, curr: feCurriculum, status: 'active' as const },
      { studentIdx: 2, semester: activeSemester, curr: fsCurriculum, status: 'active' as const },
      { studentIdx: 3, semester: activeSemester, curr: fsCurriculum, status: 'active' as const },
      { studentIdx: 4, semester: activeSemester, curr: null, status: 'active' as const },
      { studentIdx: 5, semester: activeSemester, curr: feCurriculum, status: 'paused' as const },
      { studentIdx: 6, semester: activeSemester, curr: fsCurriculum, status: 'completed' as const }
    ]

    if (continuousSemester) {
      enrollmentsToSeed.push(
        { studentIdx: 7, semester: continuousSemester, curr: feCurriculum, status: 'active' as const },
        { studentIdx: 8, semester: continuousSemester, curr: null, status: 'active' as const },
        { studentIdx: 9, semester: continuousSemester, curr: fsCurriculum, status: 'active' as const }
      )
    }

    let enrolledCount = 0
    for (const item of enrollmentsToSeed) {
      const student = seededStudents[item.studentIdx]
      if (student) {
        const existingEnrollment = db
          .select()
          .from(schema.semesterEnrollments)
          .where(eq(schema.semesterEnrollments.studentId, student.id))
          .all()
          .find((e) => e.semesterId === item.semester.id)

        if (!existingEnrollment) {
          db.insert(schema.semesterEnrollments)
            .values({
              id: crypto.randomUUID(),
              studentId: student.id,
              semesterId: item.semester.id,
              curriculumId: item.curr ? item.curr.id : null,
              status: item.status
            })
            .run()
          enrolledCount++
        }
      }
    }
    console.log(`✅ Đã đồng bộ ${enrolledCount} lượt ghi danh học viên vào các kỳ học.`)
  }

  // 8. Seed Lớp học (Classes)
  const cs101 = seededSubjects.find((s) => s.code === 'CS101') || seededSubjects[0]
  const cs102 = seededSubjects.find((s) => s.code === 'CS102') || seededSubjects[1]
  const cs201 = seededSubjects.find((s) => s.code === 'CS201') || seededSubjects[2]
  const ui101 = seededSubjects.find((s) => s.code === 'UI101') || seededSubjects[3]

  const sampleClasses = [
    {
      code: 'REACT-K01',
      name: 'Lớp ReactJS & TypeScript Khóa 01',
      curriculumId: feCurriculum?.id || null,
      subjectId: cs102.id,
      semesterId: activeSemester.id,
      room: 'Phòng 201',
      color: 'blue',
      scheduleRule: JSON.stringify([
        { dayOfWeek: 2, startTime: '18:00', endTime: '20:00' },
        { dayOfWeek: 4, startTime: '18:00', endTime: '20:00' }
      ]),
      status: 'active' as const
    },
    {
      code: 'NODE-K02',
      name: 'Lớp NodeJS & Express Khóa 02',
      curriculumId: fsCurriculum?.id || null,
      subjectId: cs201.id,
      semesterId: activeSemester.id,
      room: 'Lab 01',
      color: 'emerald',
      scheduleRule: JSON.stringify([
        { dayOfWeek: 3, startTime: '19:00', endTime: '21:00' },
        { dayOfWeek: 5, startTime: '19:00', endTime: '21:00' }
      ]),
      status: 'active' as const
    },
    {
      code: 'UIUX-K01',
      name: 'Lớp Thiết Kế UI/UX với Figma',
      curriculumId: feCurriculum?.id || null,
      subjectId: ui101.id,
      semesterId: activeSemester.id,
      room: 'Phòng 302',
      color: 'purple',
      scheduleRule: JSON.stringify([
        { dayOfWeek: 6, startTime: '09:00', endTime: '11:30' }
      ]),
      status: 'active' as const
    }
  ]

  const seededClasses: schema.Class[] = []
  for (const c of sampleClasses) {
    const existing = db.select().from(schema.classes).where(eq(schema.classes.code, c.code)).get()
    if (!existing) {
      const id = crypto.randomUUID()
      db.insert(schema.classes)
        .values({
          id,
          code: c.code,
          name: c.name,
          curriculumId: c.curriculumId,
          subjectId: c.subjectId,
          semesterId: c.semesterId,
          room: c.room,
          color: c.color,
          scheduleRule: c.scheduleRule,
          status: c.status
        })
        .run()
      const created = db.select().from(schema.classes).where(eq(schema.classes.id, id)).get()!
      seededClasses.push(created)
    } else {
      // Update curriculumId if not set
      if (!existing.curriculumId && c.curriculumId) {
        db.update(schema.classes).set({ curriculumId: c.curriculumId }).where(eq(schema.classes.id, existing.id)).run()
      }
      seededClasses.push(existing)
    }
  }
  console.log(`✅ Đã đồng bộ ${seededClasses.length} lớp học gắn với khung chương trình đào tạo.`)

  // 9. Seed Bài học (Lessons) và Buổi dạy mẫu (Template Sessions) cho các môn học
  const sampleLessonsData = [
    // CS101: Lập trình cơ bản
    {
      subject: cs101,
      lessons: [
        {
          order: 1,
          title: 'Nhập môn Lập trình Web & HTML/CSS Semantic',
          type: 'theory' as const,
          sessionCount: 2,
          description: 'Cấu trúc tài liệu web, semantic tags và mô hình hộp CSS'
        },
        {
          order: 2,
          title: 'Layout Responsive hiện đại với Flexbox & CSS Grid',
          type: 'practice' as const,
          sessionCount: 2,
          description: 'Thực hành dàn trang đáp ứng các kích thước màn hình'
        },
        {
          order: 3,
          title: 'Kiểm tra kiến thức Frontend nền tảng',
          type: 'exam' as const,
          sessionCount: 1,
          description: 'Làm bài kiểm tra trắc nghiệm và xây dựng mini landing page'
        }
      ]
    },
    // CS102: Lập trình Frontend React
    {
      subject: cs102,
      lessons: [
        {
          order: 1,
          title: 'React Core Concepts, JSX & Component Architecture',
          type: 'theory' as const,
          sessionCount: 2,
          description: 'Kiến trúc component một chiều, JSX và props'
        },
        {
          order: 2,
          title: 'React State Management, Hooks & Side Effects',
          type: 'practice' as const,
          sessionCount: 3,
          description: 'useState, useEffect, useMemo, custom hooks'
        },
        {
          order: 3,
          title: 'Đồ án Thực hành: Xây dựng React SPA hoàn chỉnh',
          type: 'exam' as const,
          sessionCount: 1,
          description: 'Đánh giá đồ án ứng dụng React SPA tương tác API'
        }
      ]
    },
    // CS201: Lập trình Backend NodeJS
    {
      subject: cs201,
      lessons: [
        {
          order: 1,
          title: 'Kiến trúc NodeJS, Event Loop & Khởi tạo Express Server',
          type: 'theory' as const,
          sessionCount: 2,
          description: 'Cơ chế non-blocking I/O và router middleware'
        },
        {
          order: 2,
          title: 'Thiết kế RESTful API với SQLite & Drizzle ORM',
          type: 'practice' as const,
          sessionCount: 2,
          description: 'CRUD operations, migrations và schema design'
        },
        {
          order: 3,
          title: 'Kiểm tra Thực hành: Xây dựng Auth API & JWT Token',
          type: 'exam' as const,
          sessionCount: 1,
          description: 'Bài kiểm tra xây dựng hệ thống phân quyền đăng nhập'
        }
      ]
    },
    // UI101: Thiết kế Giao diện UI/UX
    {
      subject: ui101,
      lessons: [
        {
          order: 1,
          title: 'Nguyên lý Thiết kế UI/UX & Giới thiệu Figma Core',
          type: 'theory' as const,
          sessionCount: 1,
          description: 'Quy tắc thị giác, hierarchy, lưới và typography'
        },
        {
          order: 2,
          title: 'Xây dựng Design System & Interactive Prototype trong Figma',
          type: 'practice' as const,
          sessionCount: 2,
          description: 'Auto layout, variants, components và prototype flows'
        }
      ]
    }
  ]

  let seededLessonsCount = 0
  let seededTemplateSessionsCount = 0

  for (const item of sampleLessonsData) {
    if (!item.subject) continue

    for (const lData of item.lessons) {
      let existingLesson = db
        .select()
        .from(schema.lessons)
        .where(
          and(
            eq(schema.lessons.subjectId, item.subject.id),
            eq(schema.lessons.title, lData.title)
          )
        )
        .get()

      const now = new Date().toISOString()
      let lessonId = existingLesson?.id

      if (!existingLesson) {
        lessonId = crypto.randomUUID()
        db.insert(schema.lessons)
          .values({
            id: lessonId,
            subjectId: item.subject.id,
            order: lData.order,
            title: lData.title,
            type: lData.type,
            sessionCount: lData.sessionCount,
            description: lData.description,
            createdAt: now,
            updatedAt: now
          })
          .run()
        seededLessonsCount++
      }

      // Ensure template sessions exist for this lesson
      const currentSessions = db
        .select()
        .from(schema.sessions)
        .where(eq(schema.sessions.lessonId, lessonId!))
        .all()

      if (currentSessions.length === 0) {
        for (let i = 1; i <= lData.sessionCount; i++) {
          const sessionTitle =
            lData.sessionCount > 1
              ? `${lData.title} (Buổi ${i}/${lData.sessionCount})`
              : lData.title

          db.insert(schema.sessions)
            .values({
              id: crypto.randomUUID(),
              lessonId: lessonId!,
              subjectId: item.subject.id,
              sessionIndex: i,
              title: sessionTitle,
              type: lData.type,
              description: lData.description,
              createdAt: now,
              updatedAt: now
            })
            .run()
          seededTemplateSessionsCount++
        }
      }
    }
  }
  console.log(
    `✅ Đã đồng bộ bài học môn học (${seededLessonsCount} bài mới) & buổi dạy mẫu (${seededTemplateSessionsCount} buổi mới).`
  )

  // 10. Seed Lịch học thực tế trên Calendar (Session Schedules)
  if (seededClasses.length > 0) {
    const reactClass = seededClasses.find((c) => c.code === 'REACT-K01') || seededClasses[0]
    const nodeClass = seededClasses.find((c) => c.code === 'NODE-K02') || seededClasses[1]
    const uiClass = seededClasses.find((c) => c.code === 'UIUX-K01') || seededClasses[2]

    // Create dates relative to today
    const now = new Date()
    const formatDate = (d: Date): string => {
      const yyyy = d.getFullYear()
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      return `${yyyy}-${mm}-${dd}`
    }

    const addDays = (days: number): string => {
      const d = new Date(now)
      d.setDate(d.getDate() + days)
      return formatDate(d)
    }

    // Retrieve template sessions for each subject
    const reactSessions = db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.subjectId, cs102.id))
      .all()

    const nodeSessions = db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.subjectId, cs201.id))
      .all()

    const uiSessions = db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.subjectId, ui101.id))
      .all()

    const sampleSchedules = [
      // React Class sessions
      ...(reactSessions.length > 0
        ? [
            {
              sessionId: reactSessions[0].id,
              classId: reactClass.id,
              semesterId: activeSemester.id,
              subjectId: cs102.id,
              curriculumId: feCurriculum?.id || null,
              date: addDays(-4),
              startTime: '18:00',
              endTime: '20:00',
              room: reactClass.room || 'Phòng 201',
              status: 'completed' as const,
              notes: 'Học viên nắm vững JSX và props'
            },
            ...(reactSessions.length > 1
              ? [
                  {
                    sessionId: reactSessions[1].id,
                    classId: reactClass.id,
                    semesterId: activeSemester.id,
                    subjectId: cs102.id,
                    curriculumId: feCurriculum?.id || null,
                    date: addDays(-2),
                    startTime: '18:00',
                    endTime: '20:00',
                    room: reactClass.room || 'Phòng 201',
                    status: 'completed' as const,
                    notes: 'Hoàn thành bài tập component tree'
                  }
                ]
              : []),
            ...(reactSessions.length > 2
              ? [
                  {
                    sessionId: reactSessions[2].id,
                    classId: reactClass.id,
                    semesterId: activeSemester.id,
                    subjectId: cs102.id,
                    curriculumId: feCurriculum?.id || null,
                    date: addDays(2),
                    startTime: '18:00',
                    endTime: '20:00',
                    room: reactClass.room || 'Phòng 201',
                    status: 'scheduled' as const,
                    notes: 'Thực hành useState và useEffect'
                  }
                ]
              : [])
          ]
        : []),

      // Node Class sessions
      ...(nodeSessions.length > 0
        ? [
            {
              sessionId: nodeSessions[0].id,
              classId: nodeClass.id,
              semesterId: activeSemester.id,
              subjectId: cs201.id,
              curriculumId: fsCurriculum?.id || null,
              date: addDays(-1),
              startTime: '19:00',
              endTime: '21:00',
              room: nodeClass.room || 'Lab 01',
              status: 'completed' as const,
              notes: 'Cài đặt xong server Express'
            },
            ...(nodeSessions.length > 1
              ? [
                  {
                    sessionId: nodeSessions[1].id,
                    classId: nodeClass.id,
                    semesterId: activeSemester.id,
                    subjectId: cs201.id,
                    curriculumId: fsCurriculum?.id || null,
                    date: addDays(3),
                    startTime: '19:00',
                    endTime: '21:00',
                    room: nodeClass.room || 'Lab 01',
                    status: 'scheduled' as const,
                    notes: 'Thực hành ORM Drizzle và SQLite'
                  }
                ]
              : [])
          ]
        : []),

      // UI Class sessions
      ...(uiSessions.length > 0
        ? [
            {
              sessionId: uiSessions[0].id,
              classId: uiClass.id,
              semesterId: activeSemester.id,
              subjectId: ui101.id,
              curriculumId: feCurriculum?.id || null,
              date: addDays(0), // Today
              startTime: '09:00',
              endTime: '11:30',
              room: uiClass.room || 'Phòng 302',
              status: 'scheduled' as const,
              notes: 'Mang theo laptop cài Figma'
            },
            ...(uiSessions.length > 1
              ? [
                  {
                    sessionId: uiSessions[1].id,
                    classId: uiClass.id,
                    semesterId: activeSemester.id,
                    subjectId: ui101.id,
                    curriculumId: feCurriculum?.id || null,
                    date: addDays(5),
                    startTime: '09:00',
                    endTime: '11:30',
                    room: uiClass.room || 'Phòng 302',
                    status: 'scheduled' as const,
                    notes: 'Thực hành auto layout và component design'
                  }
                ]
              : [])
          ]
        : [])
    ]

    let scheduleCount = 0
    for (const sc of sampleSchedules) {
      const existing = db
        .select()
        .from(schema.sessionSchedules)
        .where(
          and(
            eq(schema.sessionSchedules.classId, sc.classId),
            eq(schema.sessionSchedules.sessionId, sc.sessionId),
            eq(schema.sessionSchedules.date, sc.date)
          )
        )
        .get()

      if (!existing) {
        db.insert(schema.sessionSchedules)
          .values({
            id: crypto.randomUUID(),
            sessionId: sc.sessionId,
            classId: sc.classId,
            semesterId: sc.semesterId,
            curriculumId: sc.curriculumId,
            subjectId: sc.subjectId,
            date: sc.date,
            startTime: sc.startTime,
            endTime: sc.endTime,
            room: sc.room,
            status: sc.status,
            notes: sc.notes
          })
          .run()
        scheduleCount++
      }
    }
    console.log(`✅ Đã đồng bộ ${scheduleCount} ca học vào bảng session_schedules trên lịch.`)
  }

  sqlite.close()
  console.log(`✨ Hoàn tất seed dữ liệu cho: ${dbPath}\n`)
}

async function run(): Promise<void> {
  const targetPaths = getCandidateDbPaths()

  console.log(`🚀 Bắt đầu quá trình seed dữ liệu hệ thống...`)
  console.log(`📋 Các đường dẫn được tìm thấy:`)
  targetPaths.forEach((p, idx) => console.log(`   ${idx + 1}. ${p}`))

  for (const dbPath of targetPaths) {
    try {
      await seedDatabase(dbPath)
    } catch (err) {
      console.error(`❌ Thất bại khi seed dữ liệu cho: ${dbPath}`, err)
    }
  }

  console.log(`🎉 Tất cả cơ sở dữ liệu đã được nạp dữ liệu mẫu thành công!`)
}

run().catch((err) => {
  console.error('Fatal error during seed:', err)
  process.exit(1)
})
