/**
 * 认证状态调试脚本
 * 用于诊断创建许愿时的认证问题
 */

// 这个脚本在浏览器控制台中运行
const debugAuth = () => {
  console.log('🔍 开始认证状态调试...')
  
  // 1. 检查localStorage中的Supabase会话信息
  console.log('📱 localStorage中的认证信息:')
  const keys = Object.keys(localStorage).filter(key => key.includes('supabase'))
  keys.forEach(key => {
    console.log(`  ${key}:`, localStorage.getItem(key))
  })
  
  // 2. 检查cookies中的认证信息
  console.log('🍪 Cookies中的认证信息:')
  const cookies = document.cookie.split(';').filter(cookie => cookie.includes('sb-'))
  cookies.forEach(cookie => {
    console.log(`  ${cookie.trim()}`)
  })
  
  // 3. 检查当前用户状态
  console.log('👤 当前用户状态:')
  const userInfo = document.querySelector('[data-testid="user-info"]')
  if (userInfo) {
    console.log('  用户已登录，显示用户信息')
  } else {
    const loginButton = document.querySelector('a[href="/auth/login"]')
    if (loginButton) {
      console.log('  用户未登录，显示登录按钮')
    } else {
      console.log('  无法确定用户状态')
    }
  }
  
  // 4. 测试API调用
  console.log('🌐 测试API调用:')
  fetch('/api/wishes', {
    method: 'GET',
    credentials: 'include'
  })
  .then(response => {
    console.log(`  GET /api/wishes: ${response.status}`)
    return response.json()
  })
  .then(data => {
    console.log('  响应数据:', data)
  })
  .catch(error => {
    console.error('  API调用错误:', error)
  })
  
  // 5. 检查React开发工具中的认证Context
  console.log('⚛️ 检查React认证状态:')
  setTimeout(() => {
    const reactRoot = document.querySelector('#__next')
    if (reactRoot && reactRoot._reactInternalFiber) {
      console.log('  React应用已加载，请在React DevTools中检查AuthProvider状态')
    }
  }, 1000)
}

// 创建调试按钮
const createDebugButton = () => {
  if (document.getElementById('auth-debug-btn')) return
  
  const button = document.createElement('button')
  button.id = 'auth-debug-btn'
  button.textContent = '🔍 调试认证'
  button.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    z-index: 9999;
    background: #007acc;
    color: white;
    border: none;
    padding: 8px 12px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
  `
  button.onclick = debugAuth
  document.body.appendChild(button)
}

// 自动执行调试
debugAuth()

// 添加调试按钮
if (typeof window !== 'undefined') {
  createDebugButton()
}

console.log(`
📋 认证问题诊断清单：

1. ✅ 检查用户是否成功登录
2. ✅ 验证localStorage/cookies中的会话信息
3. ✅ 测试API端点的认证状态
4. ❓ 检查useAuth Hook的状态管理
5. ❓ 验证API路由中的认证逻辑

🔧 如果API返回401：
- 检查cookies是否正确设置
- 验证Supabase配置
- 确认API路由使用正确的认证方法

💡 调试提示：
- 在浏览器控制台运行 debugAuth() 
- 查看Network面板中的请求头
- 检查Application面板中的Storage
`)

module.exports = { debugAuth }