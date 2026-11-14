import React from 'react'
import { Card } from '@heroui/react'

export const GradesPage: React.FC = () => {
  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Bảng điểm</h1>
        <p className="text-sm text-default-500">Quản lý bài kiểm tra và điểm số học viên</p>
      </div>

      <Card className="p-8 rounded-3xl border border-default-200/70 bg-white">
        <p className="text-sm text-default-600">
          Chức năng bảng điểm ma trận và xuất báo cáo sẽ sẵn sàng trong Phase tiếp theo.
        </p>
      </Card>
    </div>
  )
}
