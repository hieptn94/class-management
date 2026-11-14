import React, { useState } from 'react'
import { Card, TextField, Label, Input, FieldError, Button } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { useAuth } from '../../context/AuthContext'
import { InputPassword } from '../../components/InputPassword'
import { secretCodeSchema, passwordSchema } from '../../schemas/auth'

const phoneValidator = z.string().min(1, 'Vui lòng nhập số điện thoại')

export const ResetPasswordPage: React.FC = () => {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      phone: '',
      secretCode: '',
      newPassword: '',
      confirmPassword: ''
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      setSuccessMsg(null)

      if (value.newPassword !== value.confirmPassword) {
        setSubmitError('Mật khẩu xác nhận không khớp.')
        return
      }

      const res = await resetPassword(value.phone, value.secretCode, value.newPassword)
      if (res.success) {
        setSuccessMsg('Đặt lại mật khẩu thành công! Đang chuyển về trang đăng nhập...')
        setTimeout(() => {
          navigate({ to: '/auth/sign-in' })
        }, 1500)
      } else if (res.error) {
        setSubmitError(res.error)
      }
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            form.handleSubmit()
          }}
        >
          <Card.Header className="flex flex-col gap-1 items-start px-6 pt-6 pb-2">
            <Card.Title className="text-xl font-bold">Đặt Lại Mật Khẩu</Card.Title>
            <Card.Description className="text-sm text-default-500">
              Nhập số điện thoại và mã khôi phục bí mật của bạn.
            </Card.Description>
          </Card.Header>

          <Card.Content className="flex flex-col gap-4 px-6 py-4">
            <form.Field
              name="phone"
              validators={{
                onChange: phoneValidator
              }}
            >
              {(field) => {
                const errorMessage = field.state.meta.errors?.[0]
                  ? typeof field.state.meta.errors[0] === 'string'
                    ? field.state.meta.errors[0]
                    : (field.state.meta.errors[0] as any)?.message
                  : null

                return (
                  <TextField
                    isRequired
                    fullWidth
                    isInvalid={Boolean(errorMessage)}
                    name={field.name}
                  >
                    <Label>Số điện thoại</Label>
                    <Input
                      type="tel"
                      placeholder="Ví dụ: 0912345678"
                      value={field.state.value}
                      onChange={(e) => {
                        setSubmitError(null)
                        field.handleChange(e.target.value)
                      }}
                      onBlur={field.handleBlur}
                    />
                    {errorMessage && <FieldError>{errorMessage}</FieldError>}
                  </TextField>
                )
              }}
            </form.Field>

            <form.Field
              name="secretCode"
              validators={{
                onChange: secretCodeSchema
              }}
            >
              {(field) => {
                const errorMessage = field.state.meta.errors?.[0]
                  ? typeof field.state.meta.errors[0] === 'string'
                    ? field.state.meta.errors[0]
                    : (field.state.meta.errors[0] as any)?.message
                  : null

                return (
                  <TextField
                    isRequired
                    fullWidth
                    isInvalid={Boolean(errorMessage)}
                    name={field.name}
                  >
                    <Label>Mã khôi phục bí mật</Label>
                    <Input
                      placeholder="XXXX-XXXX-XXXX-XXXX"
                      value={field.state.value}
                      onChange={(e) => {
                        setSubmitError(null)
                        field.handleChange(e.target.value.toUpperCase())
                      }}
                      onBlur={field.handleBlur}
                    />
                    {errorMessage && <FieldError>{errorMessage}</FieldError>}
                  </TextField>
                )
              }}
            </form.Field>

            <form.Field
              name="newPassword"
              validators={{
                onChange: passwordSchema
              }}
            >
              {(field) => {
                const errorMessage = field.state.meta.errors?.[0]
                  ? typeof field.state.meta.errors[0] === 'string'
                    ? field.state.meta.errors[0]
                    : (field.state.meta.errors[0] as any)?.message
                  : null

                return (
                  <TextField
                    isRequired
                    fullWidth
                    isInvalid={Boolean(errorMessage)}
                    name={field.name}
                  >
                    <Label>Mật khẩu mới</Label>
                    <InputPassword
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => {
                        setSubmitError(null)
                        field.handleChange(e.target.value)
                      }}
                      onBlur={field.handleBlur}
                    />
                    {errorMessage && <FieldError>{errorMessage}</FieldError>}
                  </TextField>
                )
              }}
            </form.Field>

            <form.Field
              name="confirmPassword"
              validators={{
                onChange: ({ value, fieldApi }) => {
                  if (!value) return 'Vui lòng xác nhận mật khẩu mới'
                  const newPasswordVal = fieldApi.form.getFieldValue('newPassword')
                  if (value !== newPasswordVal) return 'Mật khẩu xác nhận không khớp'
                  return undefined
                }
              }}
            >
              {(field) => {
                const errorMessage = field.state.meta.errors?.[0]
                  ? typeof field.state.meta.errors[0] === 'string'
                    ? field.state.meta.errors[0]
                    : (field.state.meta.errors[0] as any)?.message
                  : null

                return (
                  <TextField
                    isRequired
                    fullWidth
                    isInvalid={Boolean(errorMessage)}
                    name={field.name}
                  >
                    <Label>Xác nhận mật khẩu mới</Label>
                    <InputPassword
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => {
                        setSubmitError(null)
                        field.handleChange(e.target.value)
                      }}
                      onBlur={field.handleBlur}
                    />
                    {errorMessage && <FieldError>{errorMessage}</FieldError>}
                  </TextField>
                )
              }}
            </form.Field>

            {submitError && (
              <p className="text-danger text-sm font-medium mt-1">{submitError}</p>
            )}

            {successMsg && (
              <p className="text-success text-sm font-medium mt-1">{successMsg}</p>
            )}
          </Card.Content>

          <Card.Footer className="flex flex-col gap-3 px-6 pb-6 pt-2">
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
              {([canSubmit, isSubmitting]) => (
                <Button
                  fullWidth
                  variant="primary"
                  type="submit"
                  isDisabled={!canSubmit}
                  isPending={isSubmitting}
                >
                  Đặt Lại Mật Khẩu
                </Button>
              )}
            </form.Subscribe>

            <Button
              fullWidth
              variant="outline"
              onPress={() => navigate({ to: '/auth/sign-in' })}
            >
              Quay lại Đăng nhập
            </Button>
          </Card.Footer>
        </form>
      </Card>
    </div>
  )
}
