'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { WishForm } from '@/components/wish/wish-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Visibility } from '@/types'

export default function NewWishPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [error, setError] = React.useState('')
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // 如果用户未登录，重定向到登录页面
  React.useEffect(() => {
    if (!user) {
      router.push('/auth/login?redirect=/new')
    }
  }, [user, router])

  /**
   * 处理许愿创建提交
   */
  const handleSubmit = async (data: {
    title: string
    content: string
    deadline: string
    visibility: Visibility
    tags: string[]
  }) => {
    if (!user) {
      setError('请先登录')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      console.log('开始创建许愿:', { userId: user.id, title: data.title })
      
      // 使用Supabase客户端直接创建许愿，确保认证信息正确传递
      const response = await fetch('/api/wishes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // 确保包含cookies
        body: JSON.stringify({
          title: data.title,
          content: data.content,
          deadline: data.deadline,
          visibility: data.visibility,
          tags: data.tags
        })
      })

      console.log('API请求响应:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      })

      const result = await response.json()
      console.log('API响应数据:', result)

      if (!response.ok) {
        if (response.status === 401) {
          // 认证失败，可能需要重新登录
          setError('登录状态已过期，请重新登录')
          router.push('/auth/login?redirect=/new')
          return
        }
        throw new Error(result.error || '创建许愿失败')
      }

      console.log('许愿创建成功:', result.data)

      // 创建成功，跳转到许愿详情页
      if (result.data?.id) {
        router.push(`/wish/${result.data.id}`)
      } else {
        // 如果没有详情页，跳转到首页
        router.push('/')
      }
    } catch (error: any) {
      console.error('创建许愿失败:', error)
      setError(error.message || '创建许愿失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    router.back()
  }

  // 如果用户未登录，不渲染页面内容
  if (!user) {
    return null
  }

  return (
    <div className="container max-w-4xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">创建新许愿</h1>
        <p className="text-muted-foreground">
          分享你的梦想，让更多人见证你的成长之路
        </p>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="mb-6">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      <WishForm
        mode="create"
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}