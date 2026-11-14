import React, { useState } from 'react'
import { Card, TextField, Label, Input, FieldError, Button } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '../../context/AuthContext'
import { InputPassword } from '../../components/InputPassword'
import { phoneSchema, fullNameSchema, passwordSchema } from '../../schemas/auth'

export const RegisterRootPage: React.FC = () => {
  const { registerRoot } = useAuth()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      phone: '',
      fullName: '',
      password: '',
      confirmPassword: ''
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)

      if (value.password !== value.confirmPassword) {
        setSubmitError('Mật khẩu xác nhận không khớp.')
        return
      }

      const res = await registerRoot(value.phone, value.fullName, value.password)
      if (res.success) {
        navigate({ to: '/auth/recovery-code' })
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
            <Card.Title className="text-xl font-bold">Thiết Lập Ban Đầu</Card.Title>
            <Card.Description className="text-sm text-default-500">
              Tạo tài khoản quản trị viên cho máy tính này.
            </Card.Description>
          </Card.Header>

          <Card.Content className="flex flex-col gap-4 px-6 py-4">
            <form.Field
              name="phone"
              validators={{
                onChange: phoneSchema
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
              name="fullName"
              validators={{
                onChange: fullNameSchema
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
                    <Label>Họ và tên</Label>
                    <Input
                      placeholder="Ví dụ: Nguyễn Văn A"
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
              name="password"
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
                    <Label>Mật khẩu</Label>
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
                  if (!value) return 'Vui lòng xác nhận mật khẩu'
                  const passwordValue = fieldApi.form.getFieldValue('password')
                  if (value !== passwordValue) return 'Mật khẩu xác nhận không khớp'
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
                    <Label>Xác nhận mật khẩu</Label>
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
          </Card.Content>

          <Card.Footer className="px-6 pb-6 pt-2">
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
              {([canSubmit, isSubmitting]) => (
                <Button
                  fullWidth
                  variant="primary"
                  type="submit"
                  isDisabled={!canSubmit}
                  isPending={isSubmitting}
                >
                  Tạo Tài Khoản Quản Trị
                </Button>
              )}
            </form.Subscribe>
          </Card.Footer>
        </form>
      </Card>
    </div>
  )
}
