'use client'

import React from 'react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

/**
 * 认证状态调试页面
 * 用于诊断创建许愿时的认证问题
 */
export default function AuthDebugPage() {
  const { user, loading } = useAuth()
  const [logs, setLogs] = React.useState<string[]>([])
  const [apiResult, setApiResult] = React.useState<any>(null)

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev])
  }

  const testApiCall = async () => {
    addLog('开始测试API调用')
    setApiResult(null)

    try {
      const response = await fetch('/api/wishes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: '测试许愿 - ' + Date.now(),
          content: '这是一个测试许愿，用于验证认证状态',
          deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          visibility: 'PUBLIC',
          tags: ['测试']
        })
      })

      const result = await response.json()
      
      addLog(`API响应状态: ${response.status} ${response.statusText}`)
      addLog(`API响应数据: ${JSON.stringify(result, null, 2)}`)
      
      setApiResult({
        status: response.status,
        statusText: response.statusText,
        data: result
      })

    } catch (error: any) {
      addLog(`API调用错误: ${error.message}`)
      setApiResult({
        error: error.message
      })
    }
  }

  const checkAuthStatus = () => {
    addLog('检查认证状态')
    addLog(`用户登录状态: ${!!user}`)
    if (user) {
      addLog(`用户ID: ${user.id}`)
      addLog(`用户邮箱: ${user.email}`)
    }
    addLog(`加载状态: ${loading}`)
    
    // 检查localStorage
    const supabaseKeys = Object.keys(localStorage).filter(key => key.includes('supabase'))
    addLog(`localStorage中的Supabase键: ${supabaseKeys.length}个`)
    
    // 检查cookies
    const supabaseCookies = document.cookie.split(';').filter(cookie => cookie.includes('sb-'))
    addLog(`Cookies中的Supabase认证: ${supabaseCookies.length}个`)
  }

  const clearLogs = () => {
    setLogs([])
    setApiResult(null)
  }

  React.useEffect(() => {
    addLog('页面加载完成')
    checkAuthStatus()
  }, [user, loading])

  if (loading) {
    return (
      <div className=\"container max-w-4xl mx-auto py-8\">
        <div className=\"text-center\">加载中...</div>
      </div>
    )
  }

  return (
    <div className=\"container max-w-4xl mx-auto py-8 space-y-6\">
      <div className=\"mb-8\">
        <h1 className=\"text-3xl font-bold mb-2\">认证状态调试</h1>
        <p className=\"text-muted-foreground\">
          用于诊断创建许愿时的认证问题
        </p>
      </div>

      {/* 用户状态 */}
      <Card>
        <CardHeader>
          <CardTitle>用户状态</CardTitle>
        </CardHeader>
        <CardContent>
          {user ? (
            <div className=\"space-y-2\">
              <Alert>
                <AlertDescription>
                  ✅ 用户已登录: {user.email} (ID: {user.id})
                </AlertDescription>
              </Alert>
            </div>
          ) : (
            <Alert variant=\"destructive\">
              <AlertDescription>
                ❌ 用户未登录
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      <Card>
        <CardHeader>
          <CardTitle>测试操作</CardTitle>
        </CardHeader>
        <CardContent className=\"space-y-4\">
          <div className=\"flex gap-4\">
            <Button onClick={checkAuthStatus}>检查认证状态</Button>
            <Button onClick={testApiCall} disabled={!user}>
              测试创建许愿API
            </Button>
            <Button onClick={clearLogs} variant=\"outline\">
              清除日志
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* API测试结果 */}
      {apiResult && (
        <Card>
          <CardHeader>
            <CardTitle>API测试结果</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className=\"bg-muted p-4 rounded-md text-sm overflow-auto\">
              {JSON.stringify(apiResult, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* 调试日志 */}
      <Card>
        <CardHeader>
          <CardTitle>调试日志</CardTitle>
        </CardHeader>
        <CardContent>
          <div className=\"bg-muted p-4 rounded-md max-h-96 overflow-auto\">
            {logs.length === 0 ? (
              <p className=\"text-muted-foreground\">暂无日志</p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className=\"text-sm font-mono mb-1\">
                  {log}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* 导航链接 */}
      <Card>
        <CardContent className=\"p-4\">
          <div className=\"flex gap-4\">
            <a href=\"/\" className=\"text-blue-600 hover:underline\">
              返回首页
            </a>
            <a href=\"/auth/login\" className=\"text-blue-600 hover:underline\">
              登录页面
            </a>
            <a href=\"/new\" className=\"text-blue-600 hover:underline\">
              创建许愿
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}"