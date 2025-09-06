'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createSupabaseClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Eye, EyeOff, Mail, Lock, User, Heart, CheckCircle } from 'lucide-react'

/**
 * 密码强度检查函数
 */
const checkPasswordStrength = (password: string) => {
  if (password.length < 6) return { strength: 'weak', text: '密码太弱', color: 'text-red-500' }
  if (password.length < 8) return { strength: 'medium', text: '密码强度一般', color: 'text-yellow-500' }
  
  const hasNumber = /\d/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasUpper = /[A-Z]/.test(password)
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password)
  
  const strengthScore = [hasNumber, hasLower, hasUpper, hasSpecial].filter(Boolean).length
  
  if (strengthScore >= 3 && password.length >= 8) {
    return { strength: 'strong', text: '密码强度良好', color: 'text-green-500' }
  }
  
  return { strength: 'medium', text: '密码强度一般', color: 'text-yellow-500' }
}

/**
 * 用户注册页面
 */
export default function RegisterPage() {
  const router = useRouter()
  const supabase = createSupabaseClient()
  
  const [formData, setFormData] = React.useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [autoLogin, setAutoLogin] = React.useState(false)
  const [passwordStrength, setPasswordStrength] = React.useState<any>(null)

  /**
   * 处理表单输入变化
   */
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // 清除对应字段的错误信息
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }

    // 实时检查密码强度
    if (name === 'password') {
      setPasswordStrength(checkPasswordStrength(value))
    }
  }

  /**
   * 表单验证
   */
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    // 用户名验证
    if (!formData.username.trim()) {
      newErrors.username = '请输入用户名'
    } else if (formData.username.length < 3 || formData.username.length > 20) {
      newErrors.username = '用户名长度应在3-20个字符之间'
    }

    // 邮箱验证
    if (!formData.email.trim()) {
      newErrors.email = '请输入邮箱'
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.email)) {
        newErrors.email = '请输入有效的邮箱地址'
      }
    }

    // 密码验证
    if (!formData.password) {
      newErrors.password = '请输入密码'
    } else if (formData.password.length < 6) {
      newErrors.password = '密码长度至少6个字符'
    }

    // 确认密码验证
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = '请确认密码'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = '两次输入的密码不一致'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /**
   * 处理注册提交
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setLoading(true)

    try {
      // 使用 Supabase Auth 注册
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            username: formData.username
          }
        }
      })

      if (signUpError) {
        throw signUpError
      }

      if (data.user) {
        // 创建用户资料
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: data.user.id,
              username: formData.username,
              email: formData.email,
              avatar_url: null
            }
          ])

        if (profileError) {
          console.error('创建用户资料失败:', profileError)
        }

        if (autoLogin && data.session) {
          // 自动登录，跳转到首页
          router.push('/')
          router.refresh()
        } else {
          // 跳转到登录页面，显示成功消息
          router.push('/auth/login?message=注册成功，请登录')
        }
      }

    } catch (err: any) {
      let errorMessage = '注册失败，请稍后重试'
      
      if (err.message.includes('email')) {
        if (err.message.includes('already')) {
          errorMessage = '邮箱已存在'
        } else {
          errorMessage = '邮箱格式错误'
        }
      } else if (err.message.includes('username')) {
        errorMessage = '用户名已存在'
      }
      
      setErrors({ general: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-100 px-4 py-8">
      <div className="max-w-md w-full space-y-8">
        {/* 页面标题 */}
        <div className="text-center">
          <div className="flex justify-center items-center mb-4">
            <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full">
              <Heart className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">注册</h1>
          <p className="mt-2 text-gray-600">
            加入许愿池，开始您的许愿之旅
          </p>
        </div>

        {/* 注册表单 */}
        <Card className="shadow-lg">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">注册账户</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 通用错误提示 */}
              {errors.general && (
                <Alert variant="destructive" data-testid="error-message">
                  <AlertDescription>{errors.general}</AlertDescription>
                </Alert>
              )}

              {/* 用户名输入 */}
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium text-gray-700">
                  用户名
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    value={formData.username}
                    onChange={handleInputChange}
                    placeholder="输入用户名（3-20个字符）"
                    className="pl-10"
                    data-testid="username-input"
                    required
                  />
                </div>
                {errors.username && (
                  <p className="text-sm text-red-500" data-testid="username-error">
                    {errors.username}
                  </p>
                )}
              </div>

              {/* 邮箱输入 */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-gray-700">
                  邮箱地址
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="输入您的邮箱"
                    className="pl-10"
                    data-testid="email-input"
                    required
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-red-500" data-testid="email-error">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* 密码输入 */}
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-gray-700">
                  密码
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="输入密码（至少6个字符）"
                    className="pl-10 pr-10"
                    data-testid="password-input"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm text-red-500" data-testid="password-error">
                    {errors.password}
                  </p>
                )}
                {/* 密码强度指示器 */}
                {passwordStrength && formData.password && (
                  <p className={`text-sm ${passwordStrength.color}`} data-testid="password-strength">
                    {passwordStrength.text}
                  </p>
                )}
              </div>

              {/* 确认密码输入 */}
              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
                  确认密码
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="再次输入密码"
                    className="pl-10 pr-10"
                    data-testid="confirm-password-input"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-sm text-red-500" data-testid="confirm-password-error">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* 自动登录选项 */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={autoLogin}
                  onChange={(e) => setAutoLogin(e.target.checked)}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  data-testid="auto-login-checkbox"
                />
                <span className="ml-2 text-sm text-gray-600">注册成功后自动登录</span>
              </div>

              {/* 注册按钮 */}
              <Button
                type="submit"
                disabled={loading || (passwordStrength && passwordStrength.strength === 'weak')}
                className="w-full"
                data-testid="register-button"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" data-testid="loading-spinner" />
                    注册中...
                  </>
                ) : (
                  '注册'
                )}
              </Button>
            </form>

            {/* 登录链接 */}
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                已有账户？{' '}
                <Link
                  href="/auth/login"
                  className="font-medium text-purple-600 hover:text-purple-500"
                  data-testid="login-link"
                >
                  立即登录
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 服务条款 */}
        <div className="text-center text-xs text-gray-500">
          <p>
            注册即表示您同意我们的{' '}
            <Link href="/terms" className="text-purple-600 hover:underline">
              服务条款
            </Link>{' '}
            和{' '}
            <Link href="/privacy" className="text-purple-600 hover:underline">
              隐私政策
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}