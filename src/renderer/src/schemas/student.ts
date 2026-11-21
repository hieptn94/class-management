import { z } from 'zod'

export const studentNameSchema = z
  .string()
  .min(1, 'Vui lòng nhập họ và tên học viên')
  .min(2, 'Họ và tên học viên phải có ít nhất 2 ký tự')

export const createStudentSchema = z.object({
  name: studentNameSchema
})
