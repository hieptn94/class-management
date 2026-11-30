export interface SchoolPeriod {
  period: number // 1 to 11
  session: 'morning' | 'afternoon' | 'night'
  sessionLabel: string // 'Sáng', 'Chiều', 'Tối'
  name: string // 'Tiết 1', 'Tiết 2', ...
  startTime: string // 'HH:MM'
  endTime: string // 'HH:MM'
  startMinutes: number // minutes from 00:00
  endMinutes: number // minutes from 00:00
}

export const SCHOOL_PERIODS: SchoolPeriod[] = [
  // Buổi Sáng (AM): 5 tiết - Bắt đầu từ 07:00, mỗi tiết 45p, nghỉ 5p
  {
    period: 1,
    session: 'morning',
    sessionLabel: 'Sáng',
    name: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    startMinutes: 7 * 60, // 420
    endMinutes: 7 * 60 + 45 // 465
  },
  {
    period: 2,
    session: 'morning',
    sessionLabel: 'Sáng',
    name: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    startMinutes: 7 * 60 + 50, // 470
    endMinutes: 8 * 60 + 35 // 515
  },
  {
    period: 3,
    session: 'morning',
    sessionLabel: 'Sáng',
    name: 'Tiết 3',
    startTime: '08:40',
    endTime: '09:25',
    startMinutes: 8 * 60 + 40, // 520
    endMinutes: 9 * 60 + 25 // 565
  },
  {
    period: 4,
    session: 'morning',
    sessionLabel: 'Sáng',
    name: 'Tiết 4',
    startTime: '09:30',
    endTime: '10:15',
    startMinutes: 9 * 60 + 30, // 570
    endMinutes: 10 * 60 + 15 // 615
  },
  {
    period: 5,
    session: 'morning',
    sessionLabel: 'Sáng',
    name: 'Tiết 5',
    startTime: '10:20',
    endTime: '11:05',
    startMinutes: 10 * 60 + 20, // 620
    endMinutes: 11 * 60 + 5 // 665
  },

  // Buổi Chiều (PM): 3 tiết - Bắt đầu từ 13:30 (1:30 PM), mỗi tiết 45p, nghỉ 5p
  {
    period: 6,
    session: 'afternoon',
    sessionLabel: 'Chiều',
    name: 'Tiết 6',
    startTime: '13:30',
    endTime: '14:15',
    startMinutes: 13 * 60 + 30, // 810
    endMinutes: 14 * 60 + 15 // 855
  },
  {
    period: 7,
    session: 'afternoon',
    sessionLabel: 'Chiều',
    name: 'Tiết 7',
    startTime: '14:20',
    endTime: '15:05',
    startMinutes: 14 * 60 + 20, // 860
    endMinutes: 15 * 60 + 5 // 905
  },
  {
    period: 8,
    session: 'afternoon',
    sessionLabel: 'Chiều',
    name: 'Tiết 8',
    startTime: '15:10',
    endTime: '15:55',
    startMinutes: 15 * 60 + 10, // 910
    endMinutes: 15 * 60 + 55 // 955
  },

  // Buổi Tối (Night): 3 tiết - Bắt đầu từ 18:15 (6:15 PM), mỗi tiết 45p, nghỉ 5p
  {
    period: 9,
    session: 'night',
    sessionLabel: 'Tối',
    name: 'Tiết 9',
    startTime: '18:15',
    endTime: '19:00',
    startMinutes: 18 * 60 + 15, // 1095
    endMinutes: 19 * 60 // 1140
  },
  {
    period: 10,
    session: 'night',
    sessionLabel: 'Tối',
    name: 'Tiết 10',
    startTime: '19:05',
    endTime: '19:50',
    startMinutes: 19 * 60 + 5, // 1145
    endMinutes: 19 * 60 + 50 // 1190
  },
  {
    period: 11,
    session: 'night',
    sessionLabel: 'Tối',
    name: 'Tiết 11',
    startTime: '19:55',
    endTime: '20:40',
    startMinutes: 19 * 60 + 55, // 1195
    endMinutes: 20 * 60 + 40 // 1240
  }
]

/**
 * Lấy số tiết tối đa có thể chọn tính từ tiết bắt đầu
 * (Không vượt quá phạm vi buổi Sáng / Chiều / Tối)
 */
export function getMaxPeriodsAvailable(startPeriodNumber: number): number {
  if (startPeriodNumber >= 1 && startPeriodNumber <= 5) {
    return 5 - startPeriodNumber + 1
  }
  if (startPeriodNumber >= 6 && startPeriodNumber <= 8) {
    return 8 - startPeriodNumber + 1
  }
  if (startPeriodNumber >= 9 && startPeriodNumber <= 11) {
    return 11 - startPeriodNumber + 1
  }
  return 1
}

/**
 * Tính toán thời gian bắt đầu và kết thúc khi chọn Tiết bắt đầu & Số tiết
 */
export function calculatePeriodTime(
  startPeriodNumber: number,
  periodCount: number
): {
  startTime: string
  endTime: string
  endPeriodNumber: number
  sessionLabel: string
  label: string
} {
  const startPeriod = SCHOOL_PERIODS.find((p) => p.period === startPeriodNumber) || SCHOOL_PERIODS[0]
  const maxAvailable = getMaxPeriodsAvailable(startPeriod.period)
  const safeCount = Math.min(Math.max(1, periodCount), maxAvailable)
  const endPeriodNumber = startPeriod.period + safeCount - 1
  const endPeriod = SCHOOL_PERIODS.find((p) => p.period === endPeriodNumber) || startPeriod

  const label =
    safeCount === 1
      ? `${startPeriod.name} (${startPeriod.startTime} - ${startPeriod.endTime})`
      : `${startPeriod.name} - Tiết ${endPeriodNumber} (${startPeriod.startTime} - ${endPeriod.endTime})`

  return {
    startTime: startPeriod.startTime,
    endTime: endPeriod.endTime,
    endPeriodNumber,
    sessionLabel: startPeriod.sessionLabel,
    label
  }
}

/**
 * Chuyển đổi khoảng thời gian (startTime - endTime) thành nhãn tiết học hiển thị
 * Ví dụ: "07:00" - "09:25" -> "Tiết 1 - 3"
 */
export function formatPeriodDisplay(startTime?: string, endTime?: string): string | null {
  if (!startTime) return null

  // Tìm tiết có startTime khớp nhất (hoặc gần nhất)
  const startP = SCHOOL_PERIODS.find((p) => p.startTime === startTime)
  if (!startP) return null

  if (!endTime) return startP.name

  const endP = SCHOOL_PERIODS.find((p) => p.endTime === endTime)
  if (endP && endP.period >= startP.period) {
    return startP.period === endP.period
      ? startP.name
      : `${startP.name} - ${endP.period}`
  }

  return startP.name
}
