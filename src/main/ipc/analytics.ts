import { ipcMain } from 'electron'
import { eq, and, gte, lte, sql, or, inArray } from 'drizzle-orm'
import { getDb } from '../db'
import {
  sessionSchedules,
  lessons,
  subjects,
  classes,
  profiles
} from '../db/schema'

// 45-minute period configuration
export const PERIOD_MINUTES = 45
export const NIGHT_START_TIME = '18:00'

// Workload Multiplier Rules:
// - Theory: Day 1.0, Night 1.2
// - Practice: Day 1.2, Night 1.5
// - Exam: 0.3
export const WORKLOAD_CONFIG = {
  theory: {
    label: 'Lý thuyết',
    subLabel: 'Concept',
    dayMultiplier: 1.0,
    nightMultiplier: 1.2,
    color: '#3b82f6' // Blue
  },
  practice: {
    label: 'Thực hành',
    subLabel: 'Practice',
    dayMultiplier: 1.2,
    nightMultiplier: 1.5,
    color: '#10b981' // Emerald
  },
  exam: {
    label: 'Kiểm tra',
    subLabel: 'Exam / Example',
    dayMultiplier: 0.3,
    nightMultiplier: 0.3,
    color: '#f59e0b' // Amber
  }
} as const

export interface WorkloadFilters {
  teacherId?: string
  semesterId?: string
  classId?: string
  status?: 'all' | 'completed' | 'scheduled'
  startDate?: string // YYYY-MM-DD
  endDate?: string // YYYY-MM-DD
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
          endDate
        } = filters

        // Build query conditions
        const conditions = []

        if (teacherId) {
          // Resolve teacherId whether it was passed as profile.id or account.id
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

        // Query session schedules joined with lessons, subjects, classes, profiles
        const query = db
          .select({
            scheduleId: sessionSchedules.id,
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
            teacherId: sessionSchedules.teacherId,
            teacherName: sessionSchedules.teacherName
          })
          .from(sessionSchedules)
          .innerJoin(lessons, eq(sessionSchedules.lessonId, lessons.id))
          .innerJoin(subjects, eq(sessionSchedules.subjectId, subjects.id))
          .innerJoin(classes, eq(sessionSchedules.classId, classes.id))

        const rows = whereClause ? query.where(whereClause).all() : query.all()

        // Aggregation structures
        let totalRawMinutes = 0
        let totalSessions = 0
        let completedSessions = 0
        let scheduledSessions = 0
        let nonStandardCount = 0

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

        for (const row of rows) {
          totalSessions += 1
          if (row.status === 'completed') completedSessions += 1
          if (row.status === 'scheduled') scheduledSessions += 1

          const startM = parseTimeToMinutes(row.startTime)
          const endM = parseTimeToMinutes(row.endTime)
          const durationMinutes = Math.max(0, endM - startM)

          if (durationMinutes % PERIOD_MINUTES !== 0) {
            nonStandardCount += 1
          }

          totalRawMinutes += durationMinutes

          const isNight = row.startTime >= NIGHT_START_TIME
          const lType = (row.lessonType as 'theory' | 'practice' | 'exam') || 'theory'
          const config = WORKLOAD_CONFIG[lType] || WORKLOAD_CONFIG.theory
          const multiplier = isNight ? config.nightMultiplier : config.dayMultiplier

          const rawHours = durationMinutes / 60
          const periods = durationMinutes / PERIOD_MINUTES
          const convertedHours = rawHours * multiplier
          const convertedPeriods = periods * multiplier

          // Update type breakdown
          const cat = typeBreakdown[lType] || typeBreakdown.theory
          cat.count += 1
          cat.rawMinutes += durationMinutes
          if (isNight) {
            cat.nightMinutes += durationMinutes
            cat.nightHours += rawHours
            cat.nightPeriods += periods
          } else {
            cat.dayMinutes += durationMinutes
            cat.dayHours += rawHours
            cat.dayPeriods += periods
          }
          cat.convertedHours += convertedHours
          cat.convertedPeriods += convertedPeriods

          // Update subject breakdown
          if (!subjectMap.has(row.subjectId)) {
            subjectMap.set(row.subjectId, {
              subjectId: row.subjectId,
              subjectCode: row.subjectCode,
              subjectName: row.subjectName,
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
          subj.convertedHours += convertedHours
          subj.convertedPeriods += convertedPeriods

          if (lType === 'theory') {
            subj.theoryMinutes += durationMinutes
            subj.theoryConvertedHours += convertedHours
          } else if (lType === 'practice') {
            subj.practiceMinutes += durationMinutes
            subj.practiceConvertedHours += convertedHours
          } else if (lType === 'exam') {
            subj.examMinutes += durationMinutes
            subj.examConvertedHours += convertedHours
          }
        }

        // Summary calculations
        const totalRawHours = Math.round((totalRawMinutes / 60) * 10) / 10
        const totalPeriods = Math.round((totalRawMinutes / PERIOD_MINUTES) * 10) / 10

        const totalConvertedHours =
          Math.round(
            (typeBreakdown.theory.convertedHours +
              typeBreakdown.practice.convertedHours +
              typeBreakdown.exam.convertedHours) *
              10
          ) / 10

        const totalConvertedPeriods =
          Math.round(
            (typeBreakdown.theory.convertedPeriods +
              typeBreakdown.practice.convertedPeriods +
              typeBreakdown.exam.convertedPeriods) *
              10
          ) / 10

        const averageMultiplier =
          totalRawHours > 0
            ? Math.round((totalConvertedHours / totalRawHours) * 100) / 100
            : 1.0

        // Calculate percentage for type breakdown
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
            nonStandardCount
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
          subjects: subjectWorkloads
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
