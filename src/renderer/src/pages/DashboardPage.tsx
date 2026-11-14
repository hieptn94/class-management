import React from 'react'
import { Card, Button } from '@heroui/react'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '../context/AuthContext'

export const DashboardPage: React.FC = () => {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async (): Promise<void> => {
    await signOut()
    navigate({ to: '/auth/sign-in' })
  }

  return (
    <div className="min-h-screen bg-default-50 p-6">
      <header className="flex justify-between items-center mb-8 pb-4 border-b border-default-200">
        <div>
          <h1 className="text-2xl font-bold">Quản Lý Lớp Học</h1>
          <p className="text-sm text-default-500">Không gian làm việc cục bộ</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-semibold text-sm">{user?.fullName}</p>
            <p className="text-xs text-default-500">{user?.phone}</p>
          </div>
          <Button
            size="sm"
            variant="danger"
            onPress={handleSignOut}
          >
            Đăng xuất
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto">
        <Card>
          <Card.Header className="px-6 pt-6 pb-2">
            <Card.Title className="text-lg font-bold">Xin chào, {user?.fullName}!</Card.Title>
          </Card.Header>
          <Card.Content className="px-6 pb-6 text-default-600">
            <p className="mb-4">
              Tài khoản quản trị viên của bạn đang hoạt động trên máy tính này.
            </p>
            <div className="p-4 rounded-lg bg-default-100 border border-default-200 space-y-2 text-sm">
              <p>
                <strong>Số điện thoại quản trị:</strong> {user?.phone}
              </p>
              <p>
                <strong>Cơ sở dữ liệu:</strong> SQLite cục bộ (chế độ WAL an toàn)
              </p>
              <p>
                <strong>Trạng thái Giai đoạn 0:</strong> Đăng nhập, thiết lập tài khoản ban đầu và
                khôi phục mật khẩu đã hoàn tất.
              </p>
            </div>
          </Card.Content>
        </Card>
      </main>
    </div>
  )
}
