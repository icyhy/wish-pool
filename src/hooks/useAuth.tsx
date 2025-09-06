'use client'

import React from 'react'
import { createSupabaseClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, username: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined)

/**
 * 认证状态提供者组件
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null)
  const [loading, setLoading] = React.useState(true)
  const supabase = createSupabaseClient()

  /**
   * 初始化认证状态
   */
  React.useEffect(() => {
    // 获取初始会话
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        setUser(session?.user ?? null)
      } catch (error) {
        console.error('获取初始会话失败:', error)
      } finally {
        setLoading(false)
      }
    }

    getInitialSession()

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null)
        setLoading(false)
        
        // 处理不同的认证事件
        switch (event) {
          case 'SIGNED_IN':
            console.log('用户已登录')
            break
          case 'SIGNED_OUT':
            console.log('用户已登出')
            break
          case 'TOKEN_REFRESHED':
            console.log('令牌已刷新')
            break
          case 'USER_UPDATED':
            console.log('用户信息已更新')
            break
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase.auth])

  /**
   * 用户登录
   */
  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        return { error: error.message }
      }

      return { error: undefined }
    } catch (error: any) {
      return { error: error.message || '登录失败' }
    }
  }

  /**
   * 用户注册
   */
  const signUp = async (email: string, password: string, username: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username
          }
        }
      })

      if (error) {
        return { error: error.message }
      }

      // 创建用户资料
      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: data.user.id,
              username,
              email,
              avatar_url: null
            }
          ])

        if (profileError) {
          console.error('创建用户资料失败:', profileError)
          // 不抛出错误，因为主要注册已成功
        }
      }

      return { error: undefined }
    } catch (error: any) {
      return { error: error.message || '注册失败' }
    }
  }

  /**
   * 用户登出
   */
  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (error) {
      console.error('登出失败:', error)
    }
  }

  /**
   * 刷新用户信息
   */
  const refreshUser = async () => {
    try {
      const { data: { user: refreshedUser } } = await supabase.auth.getUser()
      setUser(refreshedUser)
    } catch (error) {
      console.error('刷新用户信息失败:', error)
    }
  }

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    refreshUser
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * 使用认证状态的 Hook
 */
export function useAuth() {
  const context = React.useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

/**
 * 获取用户资料的 Hook
 */
export function useProfile() {
  const { user } = useAuth()
  const [profile, setProfile] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const supabase = createSupabaseClient()

  React.useEffect(() => {
    if (!user) {
      setProfile(null)
      setLoading(false)
      return
    }

    const fetchProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (error) {
          console.error('获取用户资料失败:', error)
        } else {
          setProfile(data)
        }
      } catch (error) {
        console.error('获取用户资料失败:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [user, supabase])

  return { profile, loading }
}