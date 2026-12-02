import { ipcMain } from 'electron'
import { eq, and, gte, lte, sql, or, inArray, ne } from 'drizzle-orm'
import { getDb } from '../db'
import {
  sessionSchedules,
  lessons,
  subjects,
  classes,
  profiles
} from '../db/schema'
import { getCurrentActor } from './auth'
import { getTeacherAssignedFootprint } from '../domain/visibility'
import { getTeacherAssignments } from '../repositories/scopedQueries'
import {
  TEACHER_ANNUAL_STANDARD_QUOTA,
  TEACHER_ANNUAL_RESEARCH_QUOTA,
  PERIOD_MINUTES,
  NIGHT_START_TIME,
  getActivityById,
  getTeachingMultiplier,
  WORKLOAD_CATEGORIES,
  ScheduleCategoryType,
  LocationType
} from '../utils/workloadRules'

// Legacy Workload Multiplier Rules (for backward compatibility in UI):
export const WORKLOAD_CONFIG = {
  theory: {
    label: 'Lý thuyết',
    subLabel: 'Concept',
    dayMultiplier: 1.0,
    nightMultiplier: 1.2,
    color: '#3b82f6'
  },
  practice: {
    label: 'Thực hành',
    subLabel: 'Practice',
    dayMultiplier: 1.2,
    nightMultiplier: 1.5,
    color: '#10b981'
  },
  exam: {
    label: 'Kiểm tra',
    subLabel: 'Exam / Example',
    dayMultiplier: 0.3,
    nightMultiplier: 0.3,
    color: '#f59e0b'
  }
} as const

export interface WorkloadFilters {
  teacherId?: string
  semesterId?: string
  classId?: string
  status?: 'all' | 'completed' | 'scheduled'
  startDate?: string // YYYY-MM-DD
  endDate?: string // YYYY-MM-DD
  type?: string
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0
  const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10) || 0)
  return h * 60 + m
}

export function registerAnalyticsIpcHandlers(): void {
  ipcMain.handle(
    'analytics:get-teaching-workload',
    async (_event, filters: WorkloadFilters = {}) => {
      try {
        const db = getDb()
        const {
          teacherId,
          semesterId,
          classId,
          status = 'all',
          startDate,
          endDate,
          type = 'all'
        } = filters

        const actor = getCurrentActor()

        // Build query conditions
        const conditions: any[] = []

        if (actor?.kind === 'teacher') {
          const assignments = getTeacherAssignments(db, actor.profileId)
          const footprint = getTeacherAssignedFootprint(actor.profileId, assignments)
          const classIds = [...footprint.classIds]
          const semesterIds = [...footprint.semesterIds]

          if (semesterIds.length === 0) {
            return {
              success: true,
              summary: {
                totalSessions: 0,
                completedSessions: 0,
                scheduledSessions: 0,
                totalRawMinutes: 0,
                totalRawHours: 0,
                totalPeriods: 0,
                totalConvertedHours: 0,
                totalConvertedPeriods: 0,
                averageMultiplier: 1.0,
                nonStandardCount: 0,
                annualQuota: TEACHER_ANNUAL_STANDARD_QUOTA,
                quotaProgress: 0,
                remainingQuota: TEACHER_ANNUAL_STANDARD_QUOTA,
                researchQuota: TEACHER_ANNUAL_RESEARCH_QUOTA
              },
              categories: {
                teaching: { count: 0, rawHours: 0, convertedHours: 0, dayHours: 0, nightHours: 0, hallHours: 0, fieldHours: 0 },
                exam_module: { count: 0, rawHours: 0, convertedHours: 0, compileHours: 0, proctorHours: 0, gradeHours: 0 },
                exam_graduation: { count: 0, rawHours: 0, convertedHours: 0, compileHours: 0, proctorHours: 0, gradeHours: 0 },
                other_duty: { count: 0, rawHours: 0, convertedHours: 0 }
              },
              breakdown: {
                theory: { count: 0, rawMinutes: 0, rawHours: 0, periods: 0, dayMinutes: 0, nightMinutes: 0, dayHours: 0, nightHours: 0, dayPeriods: 0, nightPeriods: 0, convertedHours: 0, convertedPeriods: 0, percentage: 0 },
                practice: { count: 0, rawMinutes: 0, rawHours: 0, periods: 0, dayMinutes: 0, nightMinutes: 0, dayHours: 0, nightHours: 0, dayPeriods: 0, nightPeriods: 0, convertedHours: 0, convertedPeriods: 0, percentage: 0 },
                exam: { count: 0, rawMinutes: 0, rawHours: 0, periods: 0, dayMinutes: 0, nightMinutes: 0, dayHours: 0, nightHours: 0, dayPeriods: 0, nightPeriods: 0, convertedHours: 0, convertedPeriods: 0, percentage: 0 }
              },
              subjects: [],
              activities: []
            }
          }

          const customOwnCond = and(
            ne(sessionSchedules.type, 'teaching'),
            eq(sessionSchedules.teacherId, actor.profileId),
            inArray(sessionSchedules.semesterId, semesterIds)
          )

          if (classIds.length > 0) {
            conditions.push(
              or(
                and(
                  eq(sessionSchedules.type, 'teaching'),
                  inArray(sessionSchedules.classId, classIds),
                  inArray(sessionSchedules.semesterId, semesterIds)
                ),
                customOwnCond
              )
            )
          } else {
            conditions.push(customOwnCond)
          }
        } else if (teacherId) {
          const matchingProfiles = db
            .select({ id: profiles.id })
            .from(profiles)
            .where(or(eq(profiles.id, teacherId), eq(profiles.accountId, teacherId)))
            .all()

          const candidateIds = new Set<string>([teacherId])
          for (const p of matchingProfiles) {
            candidateIds.add(p.id)
          }
          conditions.push(inArray(sessionSchedules.teacherId, Array.from(candidateIds)))
        }

        if (type && type !== 'all') {
          conditions.push(eq(sessionSchedules.type, type as any))
        }

        if (semesterId && semesterId !== 'all') {
          conditions.push(eq(sessionSchedules.semesterId, semesterId))
        }

        if (classId && classId !== 'all') {
          conditions.push(eq(sessionSchedules.classId, classId))
        }

        if (status && status !== 'all') {
          conditions.push(eq(sessionSchedules.status, status))
        }

        if (startDate) {
          conditions.push(gte(sessionSchedules.date, startDate))
        }

        if (endDate) {
          conditions.push(lte(sessionSchedules.date, endDate))
        }

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined

        // Query session schedules joined with lessons, subjects, classes
        const query = db
          .select({
            scheduleId: sessionSchedules.id,
            type: sessionSchedules.type,
            title: sessionSchedules.title,
            activityType: sessionSchedules.activityType,
            locationType: sessionSchedules.locationType,
            quantity: sessionSchedules.quantity,
            standardHours: sessionSchedules.standardHours,
            rawHours: sessionSchedules.rawHours,
            classId: sessionSchedules.classId,
            className: classes.name,
            classCode: classes.code,
            subjectId: sessionSchedules.subjectId,
            subjectName: subjects.name,
            subjectCode: subjects.code,
            subjectColor: subjects.color,
            lessonId: sessionSchedules.lessonId,
            lessonTitle: lessons.title,
            lessonOrder: lessons.order,
            lessonType: lessons.type,
            date: sessionSchedules.date,
            startTime: sessionSchedules.startTime,
            endTime: sessionSchedules.endTime,
            status: sessionSchedules.status,
            room: sessionSchedules.room,
            teacherId: sessionSchedules.teacherId,
            teacherName: sessionSchedules.teacherName
          })
          .from(sessionSchedules)
          .leftJoin(lessons, eq(sessionSchedules.lessonId, lessons.id))
          .leftJoin(subjects, eq(sessionSchedules.subjectId, subjects.id))
          .leftJoin(classes, eq(sessionSchedules.classId, classes.id))

        const rows = whereClause ? query.where(whereClause).all() : query.all()

        // Aggregation structures
        let totalRawMinutes = 0
        let totalSessions = 0
        let completedSessions = 0
        let scheduledSessions = 0
        let nonStandardCount = 0

        // Categories Breakdown: Teaching, Module Exam, Graduation Exam, Other Duties
        const categoriesBreakdown = {
          teaching: {
            count: 0,
            rawHours: 0,
            convertedHours: 0,
            dayHours: 0,
            nightHours: 0,
            hallHours: 0,
            fieldHours: 0
          },
          exam_module: {
            count: 0,
            rawHours: 0,
            convertedHours: 0,
            compileHours: 0,
            proctorHours: 0,
            gradeHours: 0
          },
          exam_graduation: {
            count: 0,
            rawHours: 0,
            convertedHours: 0,
            compileHours: 0,
            proctorHours: 0,
            gradeHours: 0
          },
          other_duty: {
            count: 0,
            rawHours: 0,
            convertedHours: 0
          }
        }

        // Backward-compatible type breakdown
        const typeBreakdown = {
          theory: {
            count: 0,
            rawMinutes: 0,
            dayMinutes: 0,
            nightMinutes: 0,
            dayHours: 0,
            nightHours: 0,
            dayPeriods: 0,
            nightPeriods: 0,
            convertedHours: 0,
            convertedPeriods: 0,
            percentage: 0
          },
          practice: {
            count: 0,
            rawMinutes: 0,
            dayMinutes: 0,
            nightMinutes: 0,
            dayHours: 0,
            nightHours: 0,
            dayPeriods: 0,
            nightPeriods: 0,
            convertedHours: 0,
            convertedPeriods: 0,
            percentage: 0
          },
          exam: {
            count: 0,
            rawMinutes: 0,
            dayMinutes: 0,
            nightMinutes: 0,
            dayHours: 0,
            nightHours: 0,
            dayPeriods: 0,
            nightPeriods: 0,
            convertedHours: 0,
            convertedPeriods: 0,
            percentage: 0
          }
        }

        interface SubjectAccumulator {
          subjectId: string
          subjectCode: string
          subjectName: string
          subjectColor: string
          sessionCount: number
          rawMinutes: number
          convertedHours: number
          convertedPeriods: number
          theoryMinutes: number
          theoryConvertedHours: number
          practiceMinutes: number
          practiceConvertedHours: number
          examMinutes: number
          examConvertedHours: number
        }

        const subjectMap = new Map<string, SubjectAccumulator>()
        const activitiesList: any[] = []

        let overallRawHours = 0
        let overallConvertedHours = 0

        for (const row of rows) {
          totalSessions += 1
          if (row.status === 'completed') completedSessions += 1
          if (row.status === 'scheduled') scheduledSessions += 1

          const startM = parseTimeToMinutes(row.startTime)
          const endM = parseTimeToMinutes(row.endTime)
          const durationMinutes = Math.max(0, endM - startM)
          totalRawMinutes += durationMinutes

          if (durationMinutes % PERIOD_MINUTES !== 0) {
            nonStandardCount += 1
          }

          const isNight = row.startTime >= NIGHT_START_TIME
          const itemType = (row.type as ScheduleCategoryType) || 'teaching'

          let itemRawHours = 0
          let itemConvertedHours = 0
          let itemCoefficient = 1.0
          let itemUnit = 'tiết'
          let activityTitle = row.title || ''
          let itemGroup = 'teaching'

          if (itemType === 'teaching') {
            // Class Teaching
            const locType: LocationType =
              (row.locationType as LocationType) ||
              (row.room?.toLowerCase().includes('thao trường') ||
              row.room?.toLowerCase().includes('bãi tập')
                ? 'field'
                : 'hall')

            itemCoefficient = getTeachingMultiplier(locType, isNight)
            itemRawHours =
              row.rawHours !== null && row.rawHours !== undefined
                ? row.rawHours
                : Math.round((durationMinutes / PERIOD_MINUTES) * 10) / 10

            itemConvertedHours =
              row.standardHours !== null && row.standardHours !== undefined
                ? row.standardHours
                : Math.round(itemRawHours * itemCoefficient * 10) / 10

            activityTitle =
              row.lessonTitle
                ? `${row.lessonTitle} (${row.className || 'Lớp'})`
                : row.title || 'Buổi giảng'

            // Accumulate teaching category breakdown
            categoriesBreakdown.teaching.count += 1
            categoriesBreakdown.teaching.rawHours += itemRawHours
            categoriesBreakdown.teaching.convertedHours += itemConvertedHours
            if (isNight) {
              categoriesBreakdown.teaching.nightHours += itemRawHours
            } else {
              categoriesBreakdown.teaching.dayHours += itemRawHours
            }
            if (locType === 'field') {
              categoriesBreakdown.teaching.fieldHours += itemRawHours
            } else {
              categoriesBreakdown.teaching.hallHours += itemRawHours
            }

            // Legacy breakdown
            const lType = (row.lessonType as 'theory' | 'practice' | 'exam') || 'theory'
            const cat = typeBreakdown[lType] || typeBreakdown.theory
            cat.count += 1
            cat.rawMinutes += durationMinutes
            if (isNight) {
              cat.nightMinutes += durationMinutes
              cat.nightHours += itemRawHours
              cat.nightPeriods += itemRawHours
            } else {
              cat.dayMinutes += durationMinutes
              cat.dayHours += itemRawHours
              cat.dayPeriods += itemRawHours
            }
            cat.convertedHours += itemConvertedHours
            cat.convertedPeriods += itemConvertedHours

            // Subject breakdown
            if (row.subjectId) {
              if (!subjectMap.has(row.subjectId)) {
                subjectMap.set(row.subjectId, {
                  subjectId: row.subjectId,
                  subjectCode: row.subjectCode || 'HP',
                  subjectName: row.subjectName || 'Học phần',
                  subjectColor: row.subjectColor || '#3b82f6',
                  sessionCount: 0,
                  rawMinutes: 0,
                  convertedHours: 0,
                  convertedPeriods: 0,
                  theoryMinutes: 0,
                  theoryConvertedHours: 0,
                  practiceMinutes: 0,
                  practiceConvertedHours: 0,
                  examMinutes: 0,
                  examConvertedHours: 0
                })
              }
              const subj = subjectMap.get(row.subjectId)!
              subj.sessionCount += 1
              subj.rawMinutes += durationMinutes
              subj.convertedHours += itemConvertedHours
              subj.convertedPeriods += itemConvertedHours
              if (lType === 'theory') {
                subj.theoryMinutes += durationMinutes
                subj.theoryConvertedHours += itemConvertedHours
              } else if (lType === 'practice') {
                subj.practiceMinutes += durationMinutes
                subj.practiceConvertedHours += itemConvertedHours
              } else if (lType === 'exam') {
                subj.examMinutes += durationMinutes
                subj.examConvertedHours += itemConvertedHours
              }
            }
          } else {
            // Non-class events (exam_module, exam_graduation, other_duty)
            const activity = getActivityById(row.activityType)
            itemCoefficient = activity?.coefficient || 1.0
            itemUnit = activity?.unit || 'tiết'
            itemGroup = activity?.group || 'duty'

            itemRawHours =
              row.rawHours !== null && row.rawHours !== undefined
                ? row.rawHours
                : (row.quantity ?? (activity?.unit === 'tiết' ? Math.round(durationMinutes / PERIOD_MINUTES) : 1))

            itemConvertedHours =
              row.standardHours !== null && row.standardHours !== undefined
                ? row.standardHours
                : Math.round(itemRawHours * itemCoefficient * 100) / 100

            activityTitle = row.title || activity?.label || 'Nhiệm vụ chuyên môn'

            if (itemType === 'exam_module') {
              categoriesBreakdown.exam_module.count += 1
              categoriesBreakdown.exam_module.rawHours += itemRawHours
              categoriesBreakdown.exam_module.convertedHours += itemConvertedHours
              if (itemGroup === 'compile') categoriesBreakdown.exam_module.compileHours += itemConvertedHours
              else if (itemGroup === 'proctor') categoriesBreakdown.exam_module.proctorHours += itemConvertedHours
              else if (itemGroup === 'grade') categoriesBreakdown.exam_module.gradeHours += itemConvertedHours
            } else if (itemType === 'exam_graduation') {
              categoriesBreakdown.exam_graduation.count += 1
              categoriesBreakdown.exam_graduation.rawHours += itemRawHours
              categoriesBreakdown.exam_graduation.convertedHours += itemConvertedHours
              if (itemGroup === 'compile') categoriesBreakdown.exam_graduation.compileHours += itemConvertedHours
              else if (itemGroup === 'proctor') categoriesBreakdown.exam_graduation.proctorHours += itemConvertedHours
              else if (itemGroup === 'grade') categoriesBreakdown.exam_graduation.gradeHours += itemConvertedHours
            } else if (itemType === 'other_duty') {
              categoriesBreakdown.other_duty.count += 1
              categoriesBreakdown.other_duty.rawHours += itemRawHours
              categoriesBreakdown.other_duty.convertedHours += itemConvertedHours
            }
          }

          overallRawHours += itemRawHours
          overallConvertedHours += itemConvertedHours

          activitiesList.push({
            id: row.scheduleId,
            date: row.date,
            startTime: row.startTime,
            endTime: row.endTime,
            type: itemType,
            categoryLabel: WORKLOAD_CATEGORIES[itemType]?.label || 'Khác',
            group: itemGroup,
            title: activityTitle,
            activityType: row.activityType,
            locationType: row.locationType || 'hall',
            quantity: row.quantity ?? itemRawHours,
            unit: itemUnit,
            coefficient: itemCoefficient,
            rawHours: Math.round(itemRawHours * 10) / 10,
            standardHours: Math.round(itemConvertedHours * 10) / 10,
            status: row.status,
            room: row.room,
            className: row.className,
            subjectName: row.subjectName
          })
        }

        // Summary calculations
        const totalRawHours = Math.round(overallRawHours * 10) / 10
        const totalPeriods = Math.round((totalRawMinutes / PERIOD_MINUTES) * 10) / 10
        const totalConvertedHours = Math.round(overallConvertedHours * 10) / 10
        const totalConvertedPeriods = totalConvertedHours

        const averageMultiplier =
          totalRawHours > 0
            ? Math.round((totalConvertedHours / totalRawHours) * 100) / 100
            : 1.0

        const quotaProgress = Math.min(
          100,
          Math.round((totalConvertedHours / TEACHER_ANNUAL_STANDARD_QUOTA) * 100)
        )
        const remainingQuota = Math.max(
          0,
          Math.round((TEACHER_ANNUAL_STANDARD_QUOTA - totalConvertedHours) * 10) / 10
        )

        // Calculate legacy percentage for type breakdown
        const totalConvertedSum =
          typeBreakdown.theory.convertedHours +
          typeBreakdown.practice.convertedHours +
          typeBreakdown.exam.convertedHours

        if (totalConvertedSum > 0) {
          typeBreakdown.theory.percentage = Math.round(
            (typeBreakdown.theory.convertedHours / totalConvertedSum) * 100
          )
          typeBreakdown.practice.percentage = Math.round(
            (typeBreakdown.practice.convertedHours / totalConvertedSum) * 100
          )
          typeBreakdown.exam.percentage = Math.max(
            0,
            100 - (typeBreakdown.theory.percentage + typeBreakdown.practice.percentage)
          )
        }

        // Format subject workloads
        const subjectWorkloads = Array.from(subjectMap.values())
          .map((s) => ({
            subjectId: s.subjectId,
            subjectCode: s.subjectCode,
            subjectName: s.subjectName,
            subjectColor: s.subjectColor,
            sessionCount: s.sessionCount,
            rawHours: Math.round((s.rawMinutes / 60) * 10) / 10,
            periods: Math.round((s.rawMinutes / PERIOD_MINUTES) * 10) / 10,
            convertedHours: Math.round(s.convertedHours * 10) / 10,
            convertedPeriods: Math.round(s.convertedPeriods * 10) / 10,
            theoryHours: Math.round((s.theoryMinutes / 60) * 10) / 10,
            theoryConvertedHours: Math.round(s.theoryConvertedHours * 10) / 10,
            practiceHours: Math.round((s.practiceMinutes / 60) * 10) / 10,
            practiceConvertedHours: Math.round(s.practiceConvertedHours * 10) / 10,
            examHours: Math.round((s.examMinutes / 60) * 10) / 10,
            examConvertedHours: Math.round(s.examConvertedHours * 10) / 10
          }))
          .sort((a, b) => b.convertedHours - a.convertedHours)

        return {
          success: true,
          summary: {
            totalSessions,
            completedSessions,
            scheduledSessions,
            totalRawMinutes,
            totalRawHours,
            totalPeriods,
            totalConvertedHours,
            totalConvertedPeriods,
            averageMultiplier,
            nonStandardCount,
            annualQuota: TEACHER_ANNUAL_STANDARD_QUOTA,
            quotaProgress,
            remainingQuota,
            researchQuota: TEACHER_ANNUAL_RESEARCH_QUOTA
          },
          categories: {
            teaching: {
              ...categoriesBreakdown.teaching,
              rawHours: Math.round(categoriesBreakdown.teaching.rawHours * 10) / 10,
              convertedHours: Math.round(categoriesBreakdown.teaching.convertedHours * 10) / 10
            },
            exam_module: {
              ...categoriesBreakdown.exam_module,
              rawHours: Math.round(categoriesBreakdown.exam_module.rawHours * 10) / 10,
              convertedHours: Math.round(categoriesBreakdown.exam_module.convertedHours * 10) / 10
            },
            exam_graduation: {
              ...categoriesBreakdown.exam_graduation,
              rawHours: Math.round(categoriesBreakdown.exam_graduation.rawHours * 10) / 10,
              convertedHours: Math.round(categoriesBreakdown.exam_graduation.convertedHours * 10) / 10
            },
            other_duty: {
              ...categoriesBreakdown.other_duty,
              rawHours: Math.round(categoriesBreakdown.other_duty.rawHours * 10) / 10,
              convertedHours: Math.round(categoriesBreakdown.other_duty.convertedHours * 10) / 10
            }
          },
          breakdown: {
            theory: {
              ...typeBreakdown.theory,
              rawHours: Math.round((typeBreakdown.theory.rawMinutes / 60) * 10) / 10,
              periods: Math.round((typeBreakdown.theory.rawMinutes / PERIOD_MINUTES) * 10) / 10,
              convertedHours: Math.round(typeBreakdown.theory.convertedHours * 10) / 10,
              convertedPeriods: Math.round(typeBreakdown.theory.convertedPeriods * 10) / 10,
              dayHours: Math.round(typeBreakdown.theory.dayHours * 10) / 10,
              nightHours: Math.round(typeBreakdown.theory.nightHours * 10) / 10
            },
            practice: {
              ...typeBreakdown.practice,
              rawHours: Math.round((typeBreakdown.practice.rawMinutes / 60) * 10) / 10,
              periods: Math.round((typeBreakdown.practice.rawMinutes / PERIOD_MINUTES) * 10) / 10,
              convertedHours: Math.round(typeBreakdown.practice.convertedHours * 10) / 10,
              convertedPeriods: Math.round(typeBreakdown.practice.convertedPeriods * 10) / 10,
              dayHours: Math.round(typeBreakdown.practice.dayHours * 10) / 10,
              nightHours: Math.round(typeBreakdown.practice.nightHours * 10) / 10
            },
            exam: {
              ...typeBreakdown.exam,
              rawHours: Math.round((typeBreakdown.exam.rawMinutes / 60) * 10) / 10,
              periods: Math.round((typeBreakdown.exam.rawMinutes / PERIOD_MINUTES) * 10) / 10,
              convertedHours: Math.round(typeBreakdown.exam.convertedHours * 10) / 10,
              convertedPeriods: Math.round(typeBreakdown.exam.convertedPeriods * 10) / 10,
              dayHours: Math.round(typeBreakdown.exam.dayHours * 10) / 10,
              nightHours: Math.round(typeBreakdown.exam.nightHours * 10) / 10
            }
          },
          subjects: subjectWorkloads,
          activities: activitiesList.sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))
        }
      } catch (error) {
        console.error('Error in analytics:get-teaching-workload:', error)
        return {
          success: false,
          error: (error as Error).message
        }
      }
    }
  )
}
