import { z } from 'zod'

export const semesterSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên khóa học'),
  year: z.string().optional(),
  status: z.enum(['active', 'upcoming', 'completed', 'continuous']).default('active'),
  color: z.string().default('blue')
})

export const subjectSchema = z.object({
  code: z
    .string()
    .min(1, 'Vui lòng nhập mã môn')
    .min(2, 'Mã môn phải có ít nhất 2 ký tự')
    .transform((val) => val.toUpperCase()),
  name: z.string().min(1, 'Vui lòng nhập tên môn học').min(2, 'Tên môn phải có ít nhất 2 ký tự'),
  periods: z.number().min(1, 'Số buổi tối thiểu là 1').default(30),
  color: z.string().default('emerald')
})

export const curriculumSchema = z.object({
  code: z
    .string()
    .min(1, 'Vui lòng nhập mã đối tượng đào tạo')
    .min(2, 'Mã phải có ít nhất 2 ký tự')
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .min(1, 'Vui lòng nhập tên đối tượng đào tạo')
    .min(2, 'Tên phải có ít nhất 2 ký tự'),
  description: z.string().optional(),
  stagesCount: z.number().min(1, 'Số giai đoạn tối thiểu là 1').default(2)
})
