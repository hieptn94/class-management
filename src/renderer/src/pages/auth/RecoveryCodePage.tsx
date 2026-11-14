import React, { useState } from 'react'
import { Card, Button, Alert } from '@heroui/react'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '../../context/AuthContext'

export const RecoveryCodePage: React.FC = () => {
  const { recoveryCode, setRecoveryCode } = useAuth()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)

  const handleCopy = async (): Promise<void> => {
    if (recoveryCode) {
      await navigator.clipboard.writeText(recoveryCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const handleContinue = (): void => {
    setRecoveryCode(null)
    navigate({ to: '/dashboard' })
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <Card.Header className="flex flex-col gap-1 items-start px-6 pt-6 pb-2">
          <Card.Title className="text-xl font-bold text-success flex items-center gap-2">
            <span>✓</span> Tạo Tài Khoản Thành Công
          </Card.Title>
          <Card.Description className="text-sm text-default-500">
            Vui lòng lưu lại mã khôi phục bí mật trước khi tiếp tục vào hệ thống.
          </Card.Description>
        </Card.Header>

        <Card.Content className="flex flex-col gap-4 px-6 py-4">
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Lưu ý quan trọng: Hãy lưu trữ mã này cẩn thận</Alert.Title>
              <Alert.Description>
                Mã khôi phục này chỉ hiển thị duy nhất một lần. Nếu bạn quên mật khẩu đăng nhập, bạn
                bắt buộc phải có mã này để thiết lập lại mật khẩu mới.
              </Alert.Description>
            </Alert.Content>
          </Alert>

          <div className="flex flex-col items-center justify-center p-5 rounded-lg bg-default-100 border border-default-200 gap-3">
            <span className="text-xs uppercase text-default-500 tracking-wider font-semibold">
              Mã Khôi Phục Bí Mật
            </span>
            <span className="font-mono text-2xl font-bold tracking-widest text-primary select-all">
              {recoveryCode || 'Chưa có mã'}
            </span>
            <Button
              size="sm"
              variant={copied ? 'secondary' : 'outline'}
              onPress={handleCopy}
            >
              {copied ? 'Đã sao chép vào bộ nhớ tạm!' : 'Sao chép mã'}
            </Button>
          </div>
        </Card.Content>

        <Card.Footer className="px-6 pb-6 pt-2">
          <Button
            fullWidth
            variant="primary"
            onPress={handleContinue}
          >
            Tôi đã lưu mã an toàn - Tiếp tục vào ứng dụng
          </Button>
        </Card.Footer>
      </Card>
    </div>
  )
}
