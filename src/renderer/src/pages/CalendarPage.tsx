import React from 'react'
import { Card, Button } from '@heroui/react'

export const CalendarPage: React.FC = () => {
  const daysOfWeek = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật']

  const mockSessions = [
    { day: 'Thứ 2', time: '18:00 - 20:00', class: 'MATH12-01', title: 'Khảo sát hàm số nâng cao', room: 'Phòng 201' },
    { day: 'Thứ 3', time: '17:30 - 19:00', class: 'CHEM10-01', title: 'Cân bằng phản ứng oxi hóa khử', room: 'Phòng 102' },
    { day: 'Thứ 3', time: '19:30 - 21:00', class: 'PHYS11-02', title: 'Định luật Cu-lông và điện trường', room: 'Phòng 204' },
    { day: 'Thứ 4', time: '18:00 - 20:00', class: 'MATH12-01', title: 'Luyện đề hàm số & tích phân', room: 'Phòng 201' },
    { day: 'Thứ 6', time: '18:00 - 20:00', class: 'MATH12-01', title: 'Chữa bài tập tổng hợp tuần', room: 'Phòng 201' },
    { day: 'Thứ 7', time: '08:30 - 10:30', class: 'ENG-IELTS', title: 'IELTS Writing Task 2 - Essay Structure', room: 'Phòng 301' }
  ]

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Lịch học</h1>
          <p className="text-sm text-default-500">Lịch biểu các buổi giảng dạy và học tập trong tuần</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="primary" className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800">
            + Thêm buổi học
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {daysOfWeek.map((day) => {
          const sessions = mockSessions.filter((s) => s.day === day)
          return (
            <Card key={day} className="rounded-2xl border border-default-200/70 p-4 bg-white flex flex-col gap-3 min-h-64">
              <span className="font-bold text-xs uppercase tracking-wider text-default-500 pb-2 border-b border-default-100">
                {day}
              </span>
              <div className="flex flex-col gap-2">
                {sessions.map((session, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-default-50 border border-default-200/60 text-xs flex flex-col gap-1 hover:border-default-400 transition-colors"
                  >
                    <span className="font-bold text-foreground line-clamp-1">{session.title}</span>
                    <span className="text-primary font-semibold text-[11px]">{session.class}</span>
                    <span className="text-default-400 text-[10px]">{session.time}</span>
                    <span className="text-default-500 text-[10px]">{session.room}</span>
                  </div>
                ))}
                {sessions.length === 0 && (
                  <span className="text-[11px] text-default-300 italic py-4 text-center">Trống</span>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
