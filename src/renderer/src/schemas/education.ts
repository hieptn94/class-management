import { z } from 'zod'

export const semesterSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên kỳ học'),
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
    .min(1, 'Vui lòng nhập mã khung chương trình')
    .min(2, 'Mã chương trình phải có ít nhất 2 ký tự')
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .min(1, 'Vui lòng nhập tên khung chương trình')
    .min(2, 'Tên chương trình phải có ít nhất 2 ký tự'),
  description: z.string().optional(),
  stagesCount: z.number().min(1, 'Số giai đoạn tối thiểu là 1').default(2)
})
