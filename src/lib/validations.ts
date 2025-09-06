import { z } from 'zod'

// 用户资料验证
export const profileSchema = z.object({
  username: z.string()
    .min(2, '用户名至少需要2个字符')
    .max(20, '用户名不能超过20个字符')
    .regex(/^[a-zA-Z0-9_\u4e00-\u9fff]+$/, '用户名只能包含字母、数字、下划线和中文'),
  email: z.string()
    .email('请输入有效的邮箱地址'),
  avatar_url: z.string().url().optional()
})

// 许愿创建验证
export const createWishSchema = z.object({
  title: z.string()
    .min(1, '标题不能为空')
    .max(100, '标题不能超过100个字符'),
  content: z.string()
    .min(10, '内容至少需要10个字符')
    .max(2000, '内容不能超过2000个字符'),
  deadline: z.string()
    .datetime('请输入有效的日期时间'),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  tags: z.array(z.string()).max(5, '最多只能选择5个标签').optional()
})

// 许愿更新验证
export const updateWishSchema = z.object({
  title: z.string()
    .min(1, '标题不能为空')
    .max(100, '标题不能超过100个字符')
    .optional(),
  content: z.string()
    .min(10, '内容至少需要10个字符')
    .max(2000, '内容不能超过2000个字符')
    .optional(),
  deadline: z.string()
    .datetime('请输入有效的日期时间')
    .optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
  status: z.enum(['ACTIVE', 'REALIZED', 'ABANDONED', 'EXPIRED']).optional(),
  tags: z.array(z.string()).max(5, '最多只能选择5个标签').optional()
})

// 评论验证
export const commentSchema = z.object({
  content: z.string()
    .min(1, '评论内容不能为空')
    .max(500, '评论内容不能超过500个字符'),
  parent_id: z.string().uuid().optional()
})

// 标签验证
export const tagSchema = z.object({
  name: z.string()
    .min(1, '标签名称不能为空')
    .max(20, '标签名称不能超过20个字符')
    .regex(/^[a-zA-Z0-9_\u4e00-\u9fff]+$/, '标签名称只能包含字母、数字、下划线和中文'),
  color: z.string()
    .regex(/^#[0-9a-fA-F]{6}$/, '请输入有效的颜色值')
})

// 反应验证
export const reactionSchema = z.object({
  type: z.enum(['LIKE', 'FAVORITE', 'FOLLOW'])
})

// 查询参数验证
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc')
})

// 排行榜查询验证
export const leaderboardQuerySchema = paginationSchema.extend({
  sort: z.enum(['hot', 'recent', 'expiring']).default('hot'),
  tags: z.array(z.string()).optional()
})

// 搜索查询验证
export const searchQuerySchema = paginationSchema.extend({
  q: z.string().min(1, '搜索关键词不能为空').optional(),
  tags: z.array(z.string()).optional(),
  status: z.array(z.enum(['ACTIVE', 'REALIZED', 'ABANDONED', 'EXPIRED'])).optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional()
})

// API通用响应验证
export const apiResponseSchema = <T>(dataSchema: z.ZodSchema<T>) =>
  z.object({
    data: dataSchema.optional(),
    error: z.string().optional(),
    message: z.string().optional()
  })

// 分页响应验证
export const paginatedResponseSchema = <T>(dataSchema: z.ZodSchema<T>) =>
  z.object({
    data: z.array(dataSchema),
    pagination: z.object({
      page: z.number(),
      limit: z.number(),
      total: z.number(),
      totalPages: z.number()
    })
  })