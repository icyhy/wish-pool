import { createClient } from '@supabase/supabase-js'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// 服务端使用的客户端
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// 客户端组件使用的客户端
export const createSupabaseClient = () => createClientComponentClient()

// 数据库类型定义
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          email: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          username: string
          email: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          email?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      wishes: {
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          deadline: string
          visibility: 'PUBLIC' | 'PRIVATE'
          status: 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          content: string
          deadline: string
          visibility?: 'PUBLIC' | 'PRIVATE'
          status?: 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          content?: string
          deadline?: string
          visibility?: 'PUBLIC' | 'PRIVATE'
          status?: 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED'
          created_at?: string
          updated_at?: string
        }
      }
      tags: {
        Row: {
          id: string
          name: string
          slug: string
          color: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          color: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          color?: string
          created_at?: string
        }
      }
      wish_tags: {
        Row: {
          wish_id: string
          tag_id: string
        }
        Insert: {
          wish_id: string
          tag_id: string
        }
        Update: {
          wish_id?: string
          tag_id?: string
        }
      }
      comments: {
        Row: {
          id: string
          wish_id: string
          user_id: string
          content: string
          parent_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          wish_id: string
          user_id: string
          content: string
          parent_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          wish_id?: string
          user_id?: string
          content?: string
          parent_id?: string | null
          created_at?: string
        }
      }
      reactions: {
        Row: {
          id: string
          wish_id: string
          user_id: string
          type: 'LIKE' | 'FAVORITE' | 'FOLLOW'
          created_at: string
        }
        Insert: {
          id?: string
          wish_id: string
          user_id: string
          type: 'LIKE' | 'FAVORITE' | 'FOLLOW'
          created_at?: string
        }
        Update: {
          id?: string
          wish_id?: string
          user_id?: string
          type?: 'LIKE' | 'FAVORITE' | 'FOLLOW'
          created_at?: string
        }
      }
      heat_snapshots: {
        Row: {
          id: string
          wish_id: string
          score: number
          captured_at: string
        }
        Insert: {
          id?: string
          wish_id: string
          score: number
          captured_at?: string
        }
        Update: {
          id?: string
          wish_id?: string
          score?: number
          captured_at?: string
        }
      }
    }
  }
}