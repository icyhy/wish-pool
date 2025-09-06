import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 用户登录功能测试套件
 * 测试用户登录流程的各种场景
 */
test.describe('用户登录功能测试', () => {
  let authPage: AuthPage;
  let testUser: any;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    
    // 创建测试用户用于登录测试
    testUser = await TestDataManager.createTestUser({
      username: 'logintest',
      email: 'logintest@example.com'
    });
    
    await authPage.navigateToLogin();
  });

  test.afterEach(async () => {
    // 清理测试数据
    await TestDataManager.cleanup();
  });

  /**
   * 测试成功登录场景
   */
  test('正确用户名密码成功登录', async ({ page }) => {
    const loginData = {
      email: testUser.email,
      password: 'Test123456' // 假设测试用户的密码
    };

    // 填写登录表单
    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();

    // 验证跳转到首页
    await expect(page).toHaveURL('/');
    
    // 验证用户登录状态
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
    await expect(page.locator('[data-testid="username-display"]')).toContainText(testUser.username);
    
    // 验证登录成功提示
    await expect(page.locator('[data-testid="toast-message"]')).toContainText('登录成功');
  });

  /**
   * 测试错误邮箱登录场景
   */
  test('不存在的邮箱显示错误提示', async ({ page }) => {
    const loginData = {
      email: 'nonexistent@example.com',
      password: 'Test123456'
    };

    // 尝试登录
    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();

    // 验证错误提示
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('邮箱或密码错误');
    
    // 验证停留在登录页
    await expect(page).toHaveURL(/login/);
  });

  /**
   * 测试错误密码登录场景
   */
  test('错误密码显示错误提示', async ({ page }) => {
    const loginData = {
      email: testUser.email,
      password: 'WrongPassword123'
    };

    // 尝试登录
    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();

    // 验证错误提示
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('邮箱或密码错误');
    
    // 验证停留在登录页
    await expect(page).toHaveURL(/login/);
  });

  /**
   * 测试记住登录功能
   */
  test('勾选记住登录后刷新页面保持登录状态', async ({ page }) => {
    const loginData = {
      email: testUser.email,
      password: 'Test123456',
      rememberMe: true
    };

    // 勾选记住登录
    await authPage.fillLoginForm(loginData);
    await page.locator('[data-testid="remember-me-checkbox"]').check();
    await authPage.submitLogin();

    // 验证登录成功
    await expect(page).toHaveURL('/');
    
    // 刷新页面
    await page.reload();
    
    // 验证仍然保持登录状态
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
    await expect(page.locator('[data-testid="username-display"]')).toContainText(testUser.username);
  });

  /**
   * 测试不记住登录的情况
   */
  test('未勾选记住登录的会话在关闭浏览器后失效', async ({ page, context }) => {
    const loginData = {
      email: testUser.email,
      password: 'Test123456'
    };

    // 不勾选记住登录
    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();

    // 验证登录成功
    await expect(page).toHaveURL('/');
    
    // 清除会话存储（模拟关闭浏览器）
    await context.clearCookies();
    await page.evaluate(() => {
      sessionStorage.clear();
      localStorage.removeItem('session');
    });
    
    // 刷新页面
    await page.reload();
    
    // 验证跳转到登录页
    await expect(page).toHaveURL(/login/);
  });

  /**
   * 测试表单验证 - 必填字段
   */
  test('必填字段为空时显示验证错误', async ({ page }) => {
    // 不填写任何内容直接提交
    await authPage.submitLogin();

    // 验证必填字段错误提示
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="email-error"]')).toContainText('请输入邮箱');
    
    await expect(page.locator('[data-testid="password-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="password-error"]')).toContainText('请输入密码');
  });

  /**
   * 测试邮箱格式验证
   */
  test('无效邮箱格式时显示验证错误', async ({ page }) => {
    const loginData = {
      email: 'invalid-email-format',
      password: 'Test123456'
    };

    // 填写无效邮箱
    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();

    // 验证邮箱格式错误提示
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="email-error"]')).toContainText('请输入有效的邮箱地址');
  });

  /**
   * 测试登录状态保护
   */
  test('已登录用户访问登录页自动跳转首页', async ({ page }) => {
    // 先登录
    const loginData = {
      email: testUser.email,
      password: 'Test123456'
    };

    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();
    await expect(page).toHaveURL('/');

    // 再次访问登录页
    await page.goto('/login');
    
    // 验证自动跳转到首页
    await expect(page).toHaveURL('/');
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });

  /**
   * 测试忘记密码链接
   */
  test('点击忘记密码链接跳转到密码重置页', async ({ page }) => {
    // 点击忘记密码链接
    await page.locator('[data-testid="forgot-password-link"]').click();
    
    // 验证跳转到密码重置页
    await expect(page).toHaveURL(/forgot-password/);
    await expect(page.locator('h1')).toContainText('重置密码');
  });

  /**
   * 测试注册链接
   */
  test('点击注册链接跳转到注册页', async ({ page }) => {
    // 点击注册链接
    await page.locator('[data-testid="register-link"]').click();
    
    // 验证跳转到注册页
    await expect(page).toHaveURL(/register/);
    await expect(page.locator('h1')).toContainText('注册账户');
  });

  /**
   * 测试多次登录失败的账户锁定
   */
  test('多次登录失败后临时锁定账户', async ({ page }) => {
    const loginData = {
      email: testUser.email,
      password: 'WrongPassword123'
    };

    // 连续5次错误登录尝试
    for (let i = 0; i < 5; i++) {
      await authPage.fillLoginForm(loginData);
      await authPage.submitLogin();
      
      // 等待错误提示消失
      await page.waitForTimeout(1000);
      await authPage.clearLoginForm();
    }

    // 第6次尝试应该显示账户锁定提示
    await authPage.fillLoginForm(loginData);
    await authPage.submitLogin();

    await expect(page.locator('[data-testid="error-message"]')).toContainText('账户暂时锁定，请稍后再试');
  });

  /**
   * 测试Loading状态
   */
  test('登录过程中显示Loading状态', async ({ page }) => {
    const loginData = {
      email: testUser.email,
      password: 'Test123456'
    };

    // 填写表单
    await authPage.fillLoginForm(loginData);
    
    // 点击登录按钮并立即检查Loading状态
    const submitPromise = authPage.submitLogin();
    
    // 验证Loading状态
    await expect(page.locator('[data-testid="submit-button"]')).toContainText('登录中...');
    await expect(page.locator('[data-testid="submit-button"]')).toBeDisabled();
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
    
    await submitPromise;
    
    // 验证Loading状态消失
    await expect(page).toHaveURL('/');
  });
});