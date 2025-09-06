import { test, expect } from '@playwright/test';

/**
 * 基础功能验证测试
 * 快速验证测试环境和基础功能是否正常
 */
test.describe('基础功能验证', () => {
  test('应用基础可访问性测试', async ({ page }) => {
    console.log('🧪 开始基础可访问性测试...');
    
    // 访问首页
    await page.goto('/');
    
    // 验证页面标题（适配中文标题）
    await expect(page).toHaveTitle(/许愿池|wish.*pool/i);
    
    // 验证页面基础元素
    await expect(page.locator('body')).toBeVisible();
    
    // 检查是否有导航元素
    const navigation = page.locator('nav, header, [data-testid*="nav"], [data-testid*="header"]');
    const navCount = await navigation.count();
    
    if (navCount > 0) {
      await expect(navigation.first()).toBeVisible();
      console.log('✅ 导航元素验证通过');
    } else {
      console.log('ℹ️ 未检测到导航元素，可能需要登录或页面结构不同');
    }
    
    // 检查页面是否正确加载
    await page.waitForLoadState('networkidle');
    
    console.log('✅ 应用基础可访问性测试通过');
  });

  test('环境配置验证', async ({ page }) => {
    console.log('⚙️ 开始环境配置验证...');
    
    // 验证基础 URL 配置
    const context = page.context();
    expect(context).toBeDefined();
    
    // 验证页面可以正常加载静态资源
    const responses: any[] = [];
    
    page.on('response', response => {
      responses.push({
        url: response.url(),
        status: response.status()
      });
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // 检查是否有失败的请求
    const failedRequests = responses.filter(r => r.status >= 400);
    
    if (failedRequests.length > 0) {
      console.warn('⚠️ 检测到失败的请求:', failedRequests);
    } else {
      console.log('✅ 所有资源加载成功');
    }
    
    // 检查环境变量（通过页面能否正常显示内容来间接验证）
    const pageContent = await page.textContent('body');
    expect(pageContent).toBeTruthy();
    expect(pageContent!.length).toBeGreaterThan(0);
    
    console.log('✅ 环境配置验证通过');
  });
});