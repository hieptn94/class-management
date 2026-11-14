import React from 'react'
import { Card } from '@heroui/react'

export const AnalyticsPage: React.FC = () => {
  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Thống kê</h1>
        <p className="text-sm text-default-500">Tổng quan chỉ số hoạt động, sĩ số và tỷ lệ chuyên cần</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6 rounded-3xl border border-default-200/70 bg-white">
          <span className="text-xs font-medium text-default-500">Tổng số lớp học</span>
          <p className="text-3xl font-extrabold mt-2 text-foreground">4</p>
          <span className="text-xs text-success-600 font-medium mt-1 inline-block">100% hoạt động</span>
        </Card>
        <Card className="p-6 rounded-3xl border border-default-200/70 bg-white">
          <span className="text-xs font-medium text-default-500">Tổng số học viên</span>
          <p className="text-3xl font-extrabold mt-2 text-foreground">85</p>
          <span className="text-xs text-success-600 font-medium mt-1 inline-block">+12 tháng này</span>
        </Card>
        <Card className="p-6 rounded-3xl border border-default-200/70 bg-white">
          <span className="text-xs font-medium text-default-500">Tỷ lệ chuyên cần</span>
          <p className="text-3xl font-extrabold mt-2 text-foreground">96.4%</p>
          <span className="text-xs text-success-600 font-medium mt-1 inline-block">Rất tích cực</span>
        </Card>
        <Card className="p-6 rounded-3xl border border-default-200/70 bg-white">
          <span className="text-xs font-medium text-default-500">Điểm trung bình</span>
          <p className="text-3xl font-extrabold mt-2 text-foreground">8.2 / 10</p>
          <span className="text-xs text-success-600 font-medium mt-1 inline-block">Tăng 0.4 điểm</span>
        </Card>
      </div>
    </div>
  )
}
