import React, { useState } from 'react'
import { Card, Button, Input } from '@heroui/react'

export const StudentsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('')

  const mockStudents = [
    { id: '1', name: 'Nguyễn Văn An', phone: '0901234567', email: 'an.nv@gmail.com', class: 'MATH12-01', status: 'Đang học' },
    { id: '2', name: 'Trần Thị Bình', phone: '0912345678', email: 'binh.tt@gmail.com', class: 'PHYS11-02', status: 'Đang học' },
    { id: '3', name: 'Lê Hoàng Cúc', phone: '0923456789', email: 'cuc.lh@gmail.com', class: 'ENG-IELTS', status: 'Đang học' },
    { id: '4', name: 'Phạm Đức Dũng', phone: '0934567890', email: 'dung.pd@gmail.com', class: 'CHEM10-01', status: 'Bảo lưu' }
  ]

  const filtered = mockStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery)
  )

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Học viên</h1>
          <p className="text-sm text-default-500">Danh sách và thông tin học viên các lớp</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-56">
            <Input
              placeholder="Tìm kiếm học viên..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              size="sm"
            />
          </div>
          <Button variant="primary" className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800">
            + Thêm học viên
          </Button>
        </div>
      </div>

      <Card className="rounded-3xl border border-default-200/70 overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-default-50 border-b border-default-200/70 text-default-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-3.5">Họ và tên</th>
                <th className="px-6 py-3.5">Số điện thoại</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Lớp học</th>
                <th className="px-6 py-3.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-default-100">
              {filtered.map((student) => (
                <tr key={student.id} className="hover:bg-default-50/60 transition-colors">
                  <td className="px-6 py-4 font-semibold text-foreground">{student.name}</td>
                  <td className="px-6 py-4 text-default-600">{student.phone}</td>
                  <td className="px-6 py-4 text-default-500">{student.email}</td>
                  <td className="px-6 py-4 font-medium text-foreground">{student.class}</td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      student.status === 'Đang học'
                        ? 'bg-success-50 text-success-700'
                        : 'bg-warning-50 text-warning-700'
                    }`}>
                      {student.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
