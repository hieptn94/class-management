import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import path from 'path'
import os from 'os'
import fs from 'fs'
import crypto from 'node:crypto'
import * as schema from '../src/main/db/schema'

// Hash secret using scrypt matching src/main/utils/crypto.ts
function hashSecret(secret: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex')
    crypto.scrypt(secret, salt, 64, (err, derivedKey) => {
      if (err) return reject(err)
      resolve(`${salt}:${derivedKey.toString('hex')}`)
    })
  })
}

async function seedDatabase(targetPath: string): Promise<void> {
  console.log(`\n========================================`)
  console.log(`Bắt đầu khởi tạo dữ liệu cho: ${targetPath}`)
  console.log(`========================================`)

  const dir = path.dirname(targetPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  const sqlite = new Database(targetPath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  const db = drizzle(sqlite, { schema })
  const migrationsFolder = path.join(process.cwd(), 'drizzle')
  try {
    migrate(db, { migrationsFolder })
  } catch (e: any) {
    console.warn('Migration note:', e.message)
  }

  // 1. Reset tables cleanly using drizzle-seed
  console.log('1. Đang dọn dẹp các bảng bằng drizzle-seed reset(db, schema)...')
  await reset(db, schema)
  console.log('✓ Dọn dẹp hoàn tất.')

  const now = new Date().toISOString()

  // 2. Accounts & Profiles
  console.log('2. Đang tạo tài khoản Quản trị viên & Giáo viên thay thế...')
  const passwordHash = await hashSecret('Password123@')
  const secretRecoveryHash = await hashSecret('SEC-ROOT-2026')

  // Root Admin (Giáo viên mặc định)
  const rootAccountId = crypto.randomUUID()
  const rootProfileId = crypto.randomUUID()
  db.insert(schema.accounts)
    .values({
      id: rootAccountId,
      username: '0987654321',
      passwordHash,
      recoveryCodeHash: secretRecoveryHash,
      role: 'admin',
      isRoot: true,
      createdAt: now,
      updatedAt: now
    })
    .run()

  db.insert(schema.profiles)
    .values({
      id: rootProfileId,
      accountId: rootAccountId,
      fullName: 'Quản trị viên Hệ thống',
      phone: '0987654321',
      email: 'admin@military-academy.vn',
      notes: 'Giáo viên phụ trách chính của đơn vị',
      createdAt: now,
      updatedAt: now
    })
    .run()

  // Second Instructor (Dùng để test Đổi giáo viên)
  const secondAccountId = crypto.randomUUID()
  const secondProfileId = crypto.randomUUID()
  db.insert(schema.accounts)
    .values({
      id: secondAccountId,
      username: '0912345678',
      passwordHash,
      recoveryCodeHash: secretRecoveryHash,
      role: 'teacher',
      isRoot: false,
      createdAt: now,
      updatedAt: now
    })
    .run()

  db.insert(schema.profiles)
    .values({
      id: secondProfileId,
      accountId: secondAccountId,
      fullName: 'Đại úy Trần Văn Nam',
      phone: '0912345678',
      email: 'namtv@military-academy.vn',
      notes: 'Giáo viên Quân sự - Chiến thuật bộ binh',
      createdAt: now,
      updatedAt: now
    })
    .run()
  console.log('✓ Đã tạo tài khoản quản trị (0987654321) và giáo viên thay thế (0912345678).')

  // 3. Khóa học (Courses / Semesters)
  console.log('3. Đang tạo các khóa học...')
  const semesterMainId = crypto.randomUUID()
  const semesterNewbieId = crypto.randomUUID()
  const semesterReserveId = crypto.randomUUID()

  db.insert(schema.semesters)
    .values([
      {
        id: semesterMainId,
        name: 'Khóa Huấn luyện Chiến đấu 2026',
        year: '2026',
        startDate: '2026-09-01',
        endDate: '2027-01-15',
        status: 'active',
        color: 'emerald',
        createdAt: now,
        updatedAt: now
      },
      {
        id: semesterNewbieId,
        name: 'Khóa Huấn luyện Chiến sĩ mới 2026',
        year: '2026',
        startDate: '2026-03-01',
        endDate: '2026-06-30',
        status: 'continuous',
        color: 'blue',
        createdAt: now,
        updatedAt: now
      },
      {
        id: semesterReserveId,
        name: 'Khóa Đào tạo Sĩ quan Dự bị 2026',
        year: '2026',
        startDate: '2026-10-01',
        endDate: '2027-04-30',
        status: 'upcoming',
        color: 'purple',
        createdAt: now,
        updatedAt: now
      }
    ])
    .run()
  console.log('✓ Đã tạo 3 khóa học chuẩn.')

  // 4. Đối tượng đào tạo (Curricula)
  console.log('4. Đang tạo Đối tượng đào tạo: [TDT-BB] Tiểu đội trưởng bộ binh...')
  const curriculumId = crypto.randomUUID()
  db.insert(schema.curricula)
    .values({
      id: curriculumId,
      code: 'TDT-BB',
      name: 'Tiểu đội trưởng bộ binh',
      description: 'Chương trình huấn luyện chỉ huy tiểu đội, tổ bộ binh và phân đội chiến thuật',
      stagesCount: 2,
      createdAt: now,
      updatedAt: now
    })
    .run()

  // 5. 12 Môn học quân sự chuẩn (Subjects)
  console.log('5. Đang nạp 12 môn học quân sự BB-01 đến BB-12...')
  const subjectConfigs = [
    { code: 'BB-01', name: 'Tổ bộ binh trong chiến đấu tiến công', periods: 16, stage: 1, color: 'emerald' },
    { code: 'BB-02', name: 'Tổ bộ binh trong chiến đấu phòng ngự', periods: 16, stage: 1, color: 'teal' },
    { code: 'BB-03', name: 'Từng người trong chiến đấu tấn công', periods: 12, stage: 1, color: 'green' },
    { code: 'BB-04', name: 'Từng người trong chiến đấu phòng ngự', periods: 12, stage: 1, color: 'lime' },
    { code: 'BB-05', name: 'Từng người làm nhiệm vụ cảnh giới', periods: 8, stage: 1, color: 'cyan' },
    { code: 'BB-06', name: 'Tổ đội bộ binh làm một số nhiệm vụ khác', periods: 12, stage: 1, color: 'blue' },
    { code: 'BB-07', name: 'Tổ đội bộ binh đánh một số mục tiêu địch trong công sự', periods: 16, stage: 1, color: 'indigo' },
    { code: 'BB-08', name: 'Tổ đội bộ binh đánh một số mục tiêu địch ngoài công sự', periods: 16, stage: 1, color: 'violet' },
    { code: 'BB-09', name: 'Tổ đội bộ binh hành, trú quân chiến đấu', periods: 12, stage: 1, color: 'purple' },
    { code: 'BB-10', name: 'Trung đội bộ binh làm nhiệm vụ mở cửa đánh chiếm đầu cầu', periods: 20, stage: 2, color: 'amber' },
    { code: 'BB-11', name: 'Trung đội bộ binh làm nhiệm vụ đột kích', periods: 20, stage: 2, color: 'orange' },
    { code: 'BB-12', name: 'Trung đội bộ binh phòng ngự', periods: 20, stage: 2, color: 'rose' }
  ]

  const createdSubjects: Record<string, { id: string; name: string; code: string }> = {}

  for (const s of subjectConfigs) {
    const subjectId = crypto.randomUUID()
    createdSubjects[s.code] = { id: subjectId, name: s.name, code: s.code }

    db.insert(schema.subjects)
      .values({
        id: subjectId,
        code: s.code,
        name: s.name,
        description: `Môn học kỹ chiến thuật phân đội: ${s.name}`,
        periods: s.periods,
        color: s.color,
        createdAt: now,
        updatedAt: now
      })
      .run()

    // Link subject to curriculum stage
    db.insert(schema.curriculumSubjects)
      .values({
        id: crypto.randomUUID(),
        curriculumId,
        subjectId,
        stageOrder: s.stage,
        isRequired: true,
        createdAt: now
      })
      .run()

    // Create 3 standard syllabus lessons for each subject
    db.insert(schema.lessons)
      .values([
        {
          id: crypto.randomUUID(),
          subjectId,
          order: 1,
          title: `Nguyên tắc cơ bản & Nhiệm vụ của ${s.name.toLowerCase()}`,
          type: 'theory',
          sessionCount: 1,
          description: `Nắm vững ý định, nguyên tắc tổ chức đội hình và xử trí tình huống cơ bản của môn ${s.name}`,
          createdAt: now,
          updatedAt: now
        },
        {
          id: crypto.randomUUID(),
          subjectId,
          order: 2,
          title: `Động tác chiến thuật & Thực hành hiệp đồng phân đội`,
          type: 'practice',
          sessionCount: 2,
          description: `Thực hành động tác kỹ chiến thuật trên thao trường, phối hợp nhịp nhàng giữa các tổ viên`,
          createdAt: now,
          updatedAt: now
        },
        {
          id: crypto.randomUUID(),
          subjectId,
          order: 3,
          title: `Diễn tập thực binh & Kiểm tra kết thúc môn`,
          type: 'exam',
          sessionCount: 1,
          description: `Đánh giá khả năng chỉ huy của tiểu đội trưởng và sự hiệp đồng của phân đội trong tình huống thực tế`,
          createdAt: now,
          updatedAt: now
        }
      ])
      .run()
  }
  console.log('✓ Đã tạo 12 môn học và 36 bài học giáo trình.')

  // 6. Lớp học (Classes với mã CLASS-XXXX)
  console.log('6. Đang tạo các lớp học huấn luyện...')
  const class1Id = crypto.randomUUID()
  const class2Id = crypto.randomUUID()

  db.insert(schema.classes)
    .values([
      {
        id: class1Id,
        code: 'CLASS-4821',
        name: 'Lớp BB-01 (Tổ bộ binh tiến công)',
        semesterId: semesterMainId,
        subjectId: createdSubjects['BB-01'].id,
        curriculumId,
        room: 'Thao trường 1',
        color: 'emerald',
        status: 'active',
        createdAt: now,
        updatedAt: now
      },
      {
        id: class2Id,
        code: 'CLASS-7935',
        name: 'Lớp BB-02 (Tổ bộ binh phòng ngự)',
        semesterId: semesterMainId,
        subjectId: createdSubjects['BB-02'].id,
        curriculumId,
        room: 'Thao trường 2',
        color: 'teal',
        status: 'active',
        createdAt: now,
        updatedAt: now
      }
    ])
    .run()
  console.log('✓ Đã tạo 2 lớp học huấn luyện: CLASS-4821 và CLASS-7935.')

  // Phân công giáo viên (Teacher, Class, Semester)
  db.insert(schema.teacherClassAssignments)
    .values([
      {
        id: crypto.randomUUID(),
        teacherId: secondProfileId,
        classId: class2Id,
        semesterId: semesterMainId,
        createdAt: now
      }
    ])
    .run()
  console.log('✓ Đã phân công giáo viên Trần Văn Nam phụ trách lớp CLASS-7935.')

  // 7. Học viên & Ghi danh (Trainees & Enrollments)
  console.log('7. Đang tạo danh sách 8 học viên phân đội...')
  const traineeNames = [
    'Nguyễn Văn An',
    'Trần Văn Bình',
    'Lê Hoàng Cường',
    'Phạm Minh Đức',
    'Hoàng Văn Em',
    'Đỗ Xuân Giang',
    'Vũ Hải Hà',
    'Bùi Công Khánh'
  ]

  const createdStudents: { id: string; name: string }[] = []

  for (const name of traineeNames) {
    const studentId = crypto.randomUUID()
    createdStudents.push({ id: studentId, name })

    db.insert(schema.students)
      .values({
        id: studentId,
        name,
        createdAt: now,
        updatedAt: now
      })
      .run()

    // Ghi danh vào Khóa chính và Đối tượng TDT-BB
    db.insert(schema.semesterEnrollments)
      .values({
        id: crypto.randomUUID(),
        studentId,
        semesterId: semesterMainId,
        curriculumId,
        status: 'active',
        enrolledAt: now
      })
      .run()
  }
  console.log('✓ Đã tạo và ghi danh 8 học viên vào Khóa Huấn luyện 2026.')

  // 8. Buổi học trên lịch (Session Schedules)
  console.log('8. Đang tạo 4 ca học trên macOS Calendar với các kịch bản kiểm thử...')
  const bb01Lessons = db
    .select()
    .from(schema.lessons)
    .where(eq(schema.lessons.subjectId, createdSubjects['BB-01'].id))
    .orderBy(schema.lessons.order)
    .all()

  const bb02Lessons = db
    .select()
    .from(schema.lessons)
    .where(eq(schema.lessons.subjectId, createdSubjects['BB-02'].id))
    .orderBy(schema.lessons.order)
    .all()

  const session1Id = crypto.randomUUID()
  const session2Id = crypto.randomUUID()
  const session3Id = crypto.randomUUID()
  const session4Id = crypto.randomUUID()

  // Buổi 1: Quá khứ (20/11/2026) - Đã hoàn thành, đánh giá Good
  db.insert(schema.sessionSchedules)
    .values({
      id: session1Id,
      classId: class1Id,
      lessonId: bb01Lessons[0].id,
      sessionIndex: 1,
      semesterId: semesterMainId,
      subjectId: createdSubjects['BB-01'].id,
      curriculumId,
      teacherId: rootProfileId,
      teacherName: 'Quản trị viên Hệ thống',
      date: '2026-11-20',
      startTime: '07:30',
      endTime: '11:00',
      room: 'Thao trường 1',
      status: 'completed',
      evaluation: 'good',
      notes: '100% quân số đúng giờ, chấp hành tốt kỷ luật thao trường, bảo đảm an toàn tuyệt đối.',
      createdAt: now,
      updatedAt: now
    })
    .run()

  // Buổi 2: Quá khứ (21/11/2026) - Đã hoàn thành, đánh giá Pass (7 có mặt, 1 vắng có lý do)
  db.insert(schema.sessionSchedules)
    .values({
      id: session2Id,
      classId: class1Id,
      lessonId: bb01Lessons[1].id,
      sessionIndex: 1,
      semesterId: semesterMainId,
      subjectId: createdSubjects['BB-01'].id,
      curriculumId,
      teacherId: rootProfileId,
      teacherName: 'Quản trị viên Hệ thống',
      date: '2026-11-21',
      startTime: '13:30',
      endTime: '17:00',
      room: 'Thao trường 1',
      status: 'completed',
      evaluation: 'pass',
      notes: 'Phân đội thực hành động tác chiến thuật tương đối thuần thục, đạt yêu cầu giáo trình.',
      createdAt: now,
      updatedAt: now
    })
    .run()

  // Buổi 3: Hiện tại (23/11/2026 - Hôm nay) - Đang lên lịch, sẵn sàng để test Điểm danh
  db.insert(schema.sessionSchedules)
    .values({
      id: session3Id,
      classId: class1Id,
      lessonId: bb01Lessons[1].id,
      sessionIndex: 2,
      semesterId: semesterMainId,
      subjectId: createdSubjects['BB-01'].id,
      curriculumId,
      teacherId: rootProfileId,
      teacherName: 'Quản trị viên Hệ thống',
      date: '2026-11-23',
      startTime: '07:30',
      endTime: '11:00',
      room: 'Thao trường 1',
      status: 'scheduled',
      evaluation: null,
      notes: null,
      createdAt: now,
      updatedAt: now
    })
    .run()

  // Buổi 4: Tương lai (25/11/2026) - Đang lên lịch, sẵn sàng để test Đổi giáo viên
  db.insert(schema.sessionSchedules)
    .values({
      id: session4Id,
      classId: class2Id,
      lessonId: bb02Lessons[0].id,
      sessionIndex: 1,
      semesterId: semesterMainId,
      subjectId: createdSubjects['BB-02'].id,
      curriculumId,
      teacherId: rootProfileId,
      teacherName: 'Quản trị viên Hệ thống',
      date: '2026-11-25',
      startTime: '07:30',
      endTime: '11:00',
      room: 'Thao trường 2',
      status: 'scheduled',
      evaluation: null,
      notes: null,
      createdAt: now,
      updatedAt: now
    })
    .run()
  console.log('✓ Đã tạo 4 ca học trên Calendar.')

  // 9. Điểm danh & Nhận xét mẫu (Attendances)
  console.log('9. Đang nạp dữ liệu điểm danh mẫu cho các buổi đã hoàn thành...')
  // Điểm danh Buổi 1: 8/8 có mặt, đánh giá tốt & đạt
  for (let i = 0; i < createdStudents.length; i++) {
    const st = createdStudents[i]
    db.insert(schema.attendances)
      .values({
        id: crypto.randomUUID(),
        scheduleId: session1Id,
        studentId: st.id,
        status: 'present',
        evaluation: i < 4 ? 'good' : 'pass',
        remarks: i < 4 ? 'Nắm chắc lý thuyết và động tác tổ bộ binh' : 'Đạt yêu cầu bài học',
        createdAt: now,
        updatedAt: now
      })
      .run()
  }

  // Điểm danh Buổi 2: 7 có mặt, 1 vắng có lý do (Bùi Công Khánh)
  for (let i = 0; i < createdStudents.length; i++) {
    const st = createdStudents[i]
    const isAbsent = st.name === 'Bùi Công Khánh'
    db.insert(schema.attendances)
      .values({
        id: crypto.randomUUID(),
        scheduleId: session2Id,
        studentId: st.id,
        status: isAbsent ? 'absent' : 'present',
        evaluation: isAbsent ? 'pass' : (i < 3 ? 'good' : 'pass'),
        remarks: isAbsent ? 'Trực ban đơn vị' : 'Thực hành thao trường tích cực',
        createdAt: now,
        updatedAt: now
      })
      .run()
  }
  console.log('✓ Đã nạp dữ liệu điểm danh mẫu thành công.')

  sqlite.close()
  console.log(`✓ Đã hoàn tất khởi tạo dữ liệu cho: ${targetPath}`)
}

async function main(): Promise<void> {
  try {
    const runtimeDb = path.join(os.homedir(), 'Library/Application Support/class-management/class_management.db')
    const localDb = path.join(process.cwd(), 'class_management.db')

    // Seed local DB
    await seedDatabase(localDb)

    // Seed runtime DB
    await seedDatabase(runtimeDb)

    console.log('\n======================================================')
    console.log('🎉 TẤT CẢ DỮ LIỆU ĐÃ ĐƯỢC KHỞI TẠO THÀNH CÔNG!')
    console.log('======================================================')
    console.log('Tài khoản đăng nhập:')
    console.log('  - Root Admin:        0987654321  /  Password123@')
    console.log('  - Giáo viên thay thế: 0912345678  /  Password123@')
    console.log('======================================================\n')
  } catch (err) {
    console.error('Lỗi khi khởi tạo dữ liệu:', err)
    process.exit(1)
  }
}

main()
