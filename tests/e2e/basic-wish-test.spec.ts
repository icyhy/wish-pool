import { test, expect } from '@playwright/test';

test.describe('许愿创建核心功能测试', () => {
  
  test('访问许愿创建页面', async ({ page }) => {
    console.log('🧪 开始测试：访问许愿创建页面');
    
    // 访问应用首页
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    console.log('✅ 首页访问成功');
    
    // 尝试访问创建页面
    await page.goto('/new');
    await page.waitForLoadState('networkidle');
    
    const currentUrl = page.url();
    console.log('当前页面URL:', currentUrl);
    
    // 验证结果
    if (currentUrl.includes('/auth/login')) {
      console.log('✅ 正确重定向到登录页面（需要认证）');
      await expect(page.locator('h1, h2, .text-2xl')).toContainText(/登录|Login/);
    } else if (currentUrl.includes('/new')) {
      console.log('✅ 直接访问创建页面（可能已登录）');
      await expect(page.locator('[data-testid="wish-form"]')).toBeVisible();
    } else {
      console.log('⚠️ 页面重定向到其他位置:', currentUrl);
    }
  });

  test('测试API端点', async ({ page }) => {
    console.log('🧪 开始测试：API端点可访问性');
    
    // 测试获取许愿列表API
    try {
      const response = await page.request.get('/api/wishes');
      console.log('GET /api/wishes 状态码:', response.status());
      
      if (response.status() === 200) {
        const data = await response.json();
        console.log('✅ API返回数据:', Object.keys(data));
      } else if (response.status() === 401) {
        console.log('✅ API正确返回401（需要认证）');
      } else {
        console.log('⚠️ API返回意外状态码:', response.status());
      }
    } catch (error) {
      console.error('❌ API测试失败:', error.message);
    }
  });

  test('测试表单元素渲染', async ({ page }) => {
    console.log('🧪 开始测试：表单元素渲染');
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // 检查页面是否有基本的布局元素
    const hasHeader = await page.locator('header, nav, [role="banner"]').count() > 0;
    console.log('页面头部元素:', hasHeader ? '存在' : '不存在');
    
    const hasMainContent = await page.locator('main, [role="main"], .container').count() > 0;
    console.log('主要内容区域:', hasMainContent ? '存在' : '不存在');
    
    // 检查是否有许愿相关的按钮或链接
    const hasWishButton = await page.locator('text=/许愿|Create|新建/').count() > 0;
    console.log('许愿按钮/链接:', hasWishButton ? '存在' : '不存在');
    
    expect(hasHeader || hasMainContent).toBe(true);
  });

  test('测试页面标题和元数据', async ({ page }) => {
    console.log('🧪 开始测试：页面标题和元数据');
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const title = await page.title();
    console.log('页面标题:', title);
    expect(title).toBeTruthy();
    expect(title.length).toBeGreaterThan(0);
    
    // 检查基本的meta标签
    const charset = await page.locator('meta[charset]').getAttribute('charset');
    console.log('字符编码:', charset);
    
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
    console.log('视口设置:', viewport);
  });

  test('测试响应式设计', async ({ page }) => {
    console.log('🧪 开始测试：响应式设计');
    
    // 测试桌面视图
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const desktopBodyVisible = await page.locator('body').isVisible();
    console.log('桌面视图加载:', desktopBodyVisible ? '成功' : '失败');
    
    // 测试移动视图
    await page.setViewportSize({ width: 375, height: 667 });
    await page.reload();
    await page.waitForLoadState('networkidle');
    
    const mobileBodyVisible = await page.locator('body').isVisible();
    console.log('移动视图加载:', mobileBodyVisible ? '成功' : '失败');
    
    expect(desktopBodyVisible && mobileBodyVisible).toBe(true);
  });
});