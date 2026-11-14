import React, { useState } from 'react'
import { Card, TextField, Label, Input, FieldError, Button } from '@heroui/react'
import { useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { useAuth } from '../../context/AuthContext'
import { InputPassword } from '../../components/InputPassword'

const phoneValidator = z.string().min(1, 'Vui lòng nhập số điện thoại')
const passwordValidator = z.string().min(1, 'Vui lòng nhập mật khẩu')

export const SignInPage: React.FC = () => {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      phone: '',
      password: ''
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      const res = await signIn(value.phone, value.password)
      if (res.success) {
        navigate({ to: '/dashboard' })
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
            <Card.Title className="text-xl font-bold">Quản Lý Lớp Học</Card.Title>
            <Card.Description className="text-sm text-default-500">
              Đăng nhập để vào không gian làm việc cục bộ.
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
                      autoFocus
                    />
                    {errorMessage && <FieldError>{errorMessage}</FieldError>}
                  </TextField>
                )
              }}
            </form.Field>

            <form.Field
              name="password"
              validators={{
                onChange: passwordValidator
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

            {submitError && (
              <p className="text-danger text-sm font-medium mt-1">{submitError}</p>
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
                  Đăng Nhập
                </Button>
              )}
            </form.Subscribe>

            <div className="flex justify-end w-full">
              <Button
                size="sm"
                variant="ghost"
                onPress={() => navigate({ to: '/auth/reset-password' })}
              >
                Quên mật khẩu?
              </Button>
            </div>
          </Card.Footer>
        </form>
      </Card>
    </div>
  )
}
