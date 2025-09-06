import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { WishPage } from '../../utils/page-objects/wish-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 权限验证和路由保护测试套件
 * 测试不同权限级别的用户访问控制
 */
test.describe('权限验证和路由保护测试', () => {
  let authPage: AuthPage;
  let wishPage: WishPage;
  let testUser: any;
  let testWish: any;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    wishPage = new WishPage(page);
    
    // 创建测试用户和许愿数据
    testUser = await TestDataManager.createTestUser({
      username: 'authtest',
      email: 'authtest@example.com'
    });
    
    testWish = await TestDataManager.createTestWish(testUser.id, {
      title: '测试许愿权限控制',
      content: '这是一个用于测试权限控制的许愿'
    });
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试未登录用户的访问限制
   */
  test('未登录用户只能浏览公开内容', async ({ page }) => {
    // 访问首页应该正常
    await page.goto('/');
    await expect(page).toHaveURL('/');
    await expect(page.locator('[data-testid="wish-list"]')).toBeVisible();
    
    // 但不应显示登录相关的功能
    await expect(page.locator('[data-testid="user-menu"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="create-wish-button"]')).not.toBeVisible();
  });

  /**
   * 测试未登录用户访问受保护页面会重定向到登录
   */
  test('未登录用户访问受保护页面重定向到登录', async ({ page }) => {
    // 尝试访问新建许愿页面
    await page.goto('/new');
    
    // 应该重定向到登录页
    await expect(page).toHaveURL(/login/);
    await expect(page.locator('[data-testid="redirect-notice"]')).toContainText('请先登录');
  });

  /**
   * 测试未登录用户尝试互动操作
   */
  test('未登录用户点击互动按钮提示登录', async ({ page }) => {
    // 访问许愿详情页
    await page.goto(`/wish/${testWish.id}`);
    
    // 尝试点赞
    await page.locator('[data-testid="like-button"]').click();
    
    // 应该显示登录提示
    await expect(page.locator('[data-testid="auth-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="auth-modal-message"]')).toContainText('请登录后进行操作');
    
    // 点击登录按钮跳转到登录页
    await page.locator('[data-testid="auth-modal-login-button"]').click();
    await expect(page).toHaveURL(/login/);
  });

  /**
   * 测试登录用户可以访问所有功能
   */
  test('登录用户可以访问完整功能', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 验证可以访问新建许愿页面
    await page.goto('/new');
    await expect(page).toHaveURL('/new');
    await expect(page.locator('[data-testid="wish-form"]')).toBeVisible();
    
    // 验证可以进行互动操作
    await page.goto(`/wish/${testWish.id}`);
    await page.locator('[data-testid="like-button"]').click();
    
    // 验证操作成功，没有权限错误
    await expect(page.locator('[data-testid="like-button"]')).toHaveAttribute('data-liked', 'true');
  });

  /**
   * 测试用户只能编辑自己的许愿
   */
  test('用户只能编辑自己创建的许愿', async ({ page }) => {
    // 创建另一个用户
    const otherUser = await TestDataManager.createTestUser({
      username: 'otheruser',
      email: 'other@example.com'
    });
    
    const otherWish = await TestDataManager.createTestWish(otherUser.id, {
      title: '其他用户的许愿',
      content: '这是其他用户创建的许愿'
    });
    
    // 使用第一个用户登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 访问自己的许愿，应该能看到编辑按钮
    await page.goto(`/wish/${testWish.id}`);
    await expect(page.locator('[data-testid="edit-wish-button"]')).toBeVisible();
    
    // 访问其他用户的许愿，不应该看到编辑按钮
    await page.goto(`/wish/${otherWish.id}`);
    await expect(page.locator('[data-testid="edit-wish-button"]')).not.toBeVisible();
  });

  /**
   * 测试API路由的权限保护
   */
  test('API路由正确验证用户权限', async ({ page }) => {
    // 测试未登录访问受保护API
    let response = await page.request.post('/api/wishes', {
      data: {
        title: '测试许愿',
        content: '测试内容'
      }
    });
    
    expect(response.status()).toBe(401);
    const responseData = await response.json();
    expect(responseData.error).toContain('未授权');
    
    // 登录后再次测试
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 现在API应该可以访问
    response = await page.request.post('/api/wishes', {
      data: {
        title: '授权后的许愿',
        content: '有权限的内容'
      }
    });
    
    expect(response.status()).toBe(201);
    const createdWish = await response.json();
    expect(createdWish.data.title).toBe('授权后的许愿');
  });

  /**
   * 测试用户无权删除他人许愿
   */
  test('用户无权删除其他用户的许愿', async ({ page }) => {
    // 创建另一个用户的许愿
    const otherUser = await TestDataManager.createTestUser({
      username: 'otherowner',
      email: 'otherowner@example.com'
    });
    
    const otherWish = await TestDataManager.createTestWish(otherUser.id, {
      title: '不可删除的许愿',
      content: '其他用户的许愿内容'
    });
    
    // 用第一个用户登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 尝试删除其他用户的许愿
    const response = await page.request.delete(`/api/wishes/${otherWish.id}`);
    
    expect(response.status()).toBe(403);
    const responseData = await response.json();
    expect(responseData.error).toContain('无权限');
    
    // 验证许愿仍然存在
    const stillExists = await DatabaseValidator.verifyWishCreation({
      title: otherWish.title,
      content: otherWish.content,
      visibility: otherWish.visibility,
      status: otherWish.status
    });
    expect(stillExists).toBeTruthy();
  });

  /**
   * 测试私有许愿的访问控制
   */
  test('私有许愿只对创建者可见', async ({ page }) => {
    // 创建私有许愿
    const privateWish = await TestDataManager.createTestWish(testUser.id, {
      title: '私有许愿',
      content: '这是私有内容',
      visibility: 'PRIVATE'
    });
    
    // 创建另一个用户
    const otherUser = await TestDataManager.createTestUser({
      username: 'viewer',
      email: 'viewer@example.com'
    });
    
    // 使用其他用户登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: otherUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 尝试访问私有许愿
    await page.goto(`/wish/${privateWish.id}`);
    
    // 应该显示无权限页面或404
    await expect(page.locator('[data-testid="access-denied"]')).toBeVisible();
    await expect(page.locator('[data-testid="access-denied"]')).toContainText('您无权查看此内容');
  });

  /**
   * 测试会话过期处理
   */
  test('会话过期后自动跳转到登录页', async ({ page, context }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    await expect(page).toHaveURL('/');
    
    // 模拟会话过期（清除认证相关的Cookie和Storage）
    await context.clearCookies();
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    
    // 尝试访问需要认证的页面
    await page.goto('/new');
    
    // 应该重定向到登录页
    await expect(page).toHaveURL(/login/);
    await expect(page.locator('[data-testid="session-expired-notice"]')).toContainText('会话已过期，请重新登录');
  });

  /**
   * 测试管理员权限（如果有的话）
   */
  test('管理员可以管理所有内容', async ({ page }) => {
    // 创建管理员用户（假设通过特定标识符）
    const adminUser = await TestDataManager.createTestUser({
      username: 'admin',
      email: 'admin@example.com'
    });
    
    // 使用管理员登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: adminUser.email,
      password: 'Admin123456'
    });
    await authPage.submitLogin();
    
    // 访问其他用户的许愿
    await page.goto(`/wish/${testWish.id}`);
    
    // 管理员应该能看到管理操作
    await expect(page.locator('[data-testid="admin-actions"]')).toBeVisible();
    await expect(page.locator('[data-testid="admin-delete-button"]')).toBeVisible();
    await expect(page.locator('[data-testid="admin-edit-button"]')).toBeVisible();
  });
});