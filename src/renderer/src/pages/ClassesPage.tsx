import React, { useState } from 'react'
import { Card, Button, Input } from '@heroui/react'

interface ClassItem {
  id: string
  name: string
  code: string
  schedule: string
  studentsCount: number
  color: string
  updatedAtText: string
  tag: string
}

const mockClasses: ClassItem[] = [
  {
    id: '1',
    name: 'Toán Học 12 - Luyện Thi Đại Học',
    code: 'MATH12-01',
    schedule: 'Thứ 2, 4, 6 (18:00 - 20:00)',
    studentsCount: 28,
    color: 'from-blue-600 to-indigo-700',
    updatedAtText: 'Chỉnh sửa 2 giờ trước',
    tag: 'Đang hoạt động'
  },
  {
    id: '2',
    name: 'Vật Lý 11 - Nâng Cao Chuyên Sâu',
    code: 'PHYS11-02',
    schedule: 'Thứ 3, 5, 7 (19:30 - 21:00)',
    studentsCount: 22,
    color: 'from-emerald-600 to-teal-700',
    updatedAtText: 'Chỉnh sửa hôm qua',
    tag: 'Đang hoạt động'
  },
  {
    id: '3',
    name: 'Tiếng Anh Giao Tiếp & IELTS',
    code: 'ENG-IELTS',
    schedule: 'Thứ 7, CN (08:30 - 10:30)',
    studentsCount: 16,
    color: 'from-rose-500 to-pink-600',
    updatedAtText: 'Chỉnh sửa 3 ngày trước',
    tag: 'Sắp khai giảng'
  },
  {
    id: '4',
    name: 'Hóa Học 10 - Ôn Tập & Bài Tập',
    code: 'CHEM10-01',
    schedule: 'Thứ 3, 6 (17:30 - 19:00)',
    studentsCount: 19,
    color: 'from-amber-500 to-orange-600',
    updatedAtText: 'Chỉnh sửa 5 ngày trước',
    tag: 'Đang hoạt động'
  }
]

export const ClassesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'archived'>('overview')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [searchQuery, setSearchQuery] = useState('')

  const filteredClasses = mockClasses.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto">
      {/* Top Header & Toolbar Area matching reference UI */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              Lớp học
            </h1>
            <p className="text-sm text-default-500">
              Quản lý danh sách các lớp học và khóa đào tạo
            </p>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="w-56">
              <Input
                placeholder="Tìm kiếm lớp học..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
              />
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center rounded-xl bg-default-100 p-0.5 border border-default-200/60">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white shadow-xs text-foreground font-semibold'
                    : 'text-default-500 hover:text-foreground'
                }`}
                title="Dạng lưới"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="size-4"
                >
                  <rect width="7" height="7" x="3" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="14" rx="1" />
                  <rect width="7" height="7" x="3" y="14" rx="1" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white shadow-xs text-foreground font-semibold'
                    : 'text-default-500 hover:text-foreground'
                }`}
                title="Dạng danh sách"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="size-4"
                >
                  <line x1="8" x2="21" y1="6" y2="6" />
                  <line x1="8" x2="21" y1="12" y2="12" />
                  <line x1="8" x2="21" y1="18" y2="18" />
                  <line x1="3" x2="3.01" y1="6" y2="6" />
                  <line x1="3" x2="3.01" y1="12" y2="12" />
                  <line x1="3" x2="3.01" y1="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Primary Action Button (Flodesk pill style) */}
            <Button
              variant="primary"
              className="rounded-full px-5 font-semibold text-xs h-9 bg-black text-white hover:bg-neutral-800"
            >
              + Tạo lớp học
            </Button>
          </div>
        </div>

        {/* Filter Pills: Overview vs Folders / Archived */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'overview'
                ? 'bg-default-200/80 text-foreground shadow-xs'
                : 'text-default-500 hover:text-foreground hover:bg-default-100'
            }`}
          >
            Tổng quan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archived')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'archived'
                ? 'bg-default-200/80 text-foreground shadow-xs'
                : 'text-default-500 hover:text-foreground hover:bg-default-100'
            }`}
          >
            Lưu trữ
          </button>
        </div>
      </div>

      {/* Classes Grid View matching the reference card design */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredClasses.map((item) => (
            <Card
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-default-200/70 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
            >
              {/* Card Banner Preview */}
              <div
                className={`h-48 w-full bg-linear-to-br ${item.color} p-5 flex flex-col justify-between text-white relative`}
              >
                <div className="flex justify-between items-start">
                  <span className="rounded-full bg-white/20 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-medium tracking-wide">
                    {item.code}
                  </span>
                  <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-semibold">
                    {item.tag}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-lg leading-tight line-clamp-2 drop-shadow-xs">
                    {item.name}
                  </h3>
                </div>
              </div>

              {/* Card Bottom Details */}
              <Card.Content className="flex flex-col gap-2 p-5 bg-white">
                <div className="flex items-center justify-between text-xs text-default-500">
                  <span className="font-medium text-foreground">{item.studentsCount} học viên</span>
                  <span>{item.updatedAtText}</span>
                </div>
                <p className="text-xs text-default-400 truncate">{item.schedule}</p>
              </Card.Content>
            </Card>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="flex flex-col gap-3">
          {filteredClasses.map((item) => (
            <Card
              key={item.id}
              className="flex flex-row items-center justify-between p-4 rounded-2xl border border-default-200/70 bg-white hover:bg-default-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`size-10 rounded-xl bg-linear-to-br ${item.color} shrink-0`}
                />
                <div>
                  <h3 className="font-bold text-sm text-foreground">{item.name}</h3>
                  <p className="text-xs text-default-500">{item.code} • {item.schedule}</p>
                </div>
              </div>
              <div className="flex items-center gap-6 text-xs text-default-500">
                <span className="font-semibold text-foreground">{item.studentsCount} học viên</span>
                <span>{item.updatedAtText}</span>
                <Button size="sm" variant="outline" className="rounded-full">
                  Xem chi tiết
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
