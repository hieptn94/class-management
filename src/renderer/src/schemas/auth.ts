import { z } from 'zod'

export const phoneSchema = z
  .string()
  .min(1, 'Vui lòng nhập số điện thoại')
  .regex(/(84|0[3|5|7|8|9])+([0-9]{8})\b/, 'Số điện thoại không hợp lệ (ví dụ: 0912345678)')

export const fullNameSchema = z
  .string()
  .min(1, 'Vui lòng nhập họ và tên')
  .min(2, 'Họ và tên tối thiểu 2 ký tự')

export const passwordSchema = z
  .string()
  .min(1, 'Vui lòng nhập mật khẩu')
  .min(6, 'Mật khẩu phải có ít nhất 6 ký tự')

export const secretCodeSchema = z
  .string()
  .min(1, 'Vui lòng nhập mã khôi phục bí mật')
  .regex(
    /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i,
    'Mã khôi phục phải có định dạng XXXX-XXXX-XXXX-XXXX'
  )

export const registerRootSchema = z
  .object({
    phone: phoneSchema,
    fullName: fullNameSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu')
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword']
  })

export const signInSchema = z.object({
  phone: z.string().min(1, 'Vui lòng nhập số điện thoại'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu')
})

export const resetPasswordSchema = z
  .object({
    phone: z.string().min(1, 'Vui lòng nhập số điện thoại'),
    secretCode: secretCodeSchema,
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới')
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword']
  })
