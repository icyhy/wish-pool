// 许愿可见性
export type Visibility = 'PUBLIC' | 'PRIVATE'

// 许愿状态
export type WishStatus = 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED'

// 用户反应类型
export type ReactionType = 'LIKE' | 'FAVORITE' | 'FOLLOW'

// 用户资料
export interface Profile {
  id: string
  username: string
  email: string
  avatar_url?: string
  created_at: string
}

// 许愿
export interface Wish {
  id: string
  user_id: string
  title: string
  content: string
  deadline: string
  visibility: Visibility
  status: WishStatus
  created_at: string
  updated_at: string
  // 关联数据
  user?: Profile
  tags?: Tag[]
  reactions?: Reaction[]
  comments?: Comment[]
  _count?: {
    reactions: number
    comments: number
  }
}

// 标签
export interface Tag {
  id: string
  name: string
  slug: string
  color: string
  created_at: string
  _count?: {
    wishes: number
  }
}

// 评论
export interface Comment {
  id: string
  wish_id: string
  user_id: string
  content: string
  parent_id?: string
  created_at: string
  // 关联数据
  user?: Profile
  replies?: Comment[]
}

// 用户反应
export interface Reaction {
  id: string
  wish_id: string
  user_id: string
  type: ReactionType
  created_at: string
  // 关联数据
  user?: Profile
}

// 热度快照
export interface HeatSnapshot {
  id: string
  wish_id: string
  score: number
  captured_at: string
}

// API响应类型
export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

// 分页参数
export interface PaginationParams {
  page?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}

// 分页响应
export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// 排行榜查询参数
export interface LeaderboardParams extends PaginationParams {
  sort?: 'hot' | 'recent' | 'expiring'
  tags?: string[]
}

// 搜索参数
export interface SearchParams extends PaginationParams {
  q?: string
  tags?: string[]
  status?: WishStatus[]
  visibility?: Visibility
}