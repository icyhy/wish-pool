import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 用户注册功能测试套件
 * 测试用户注册流程的各种场景
 */
test.describe('用户注册功能测试', () => {
  let authPage: AuthPage;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    await authPage.navigateToRegister();
  });

  test.afterEach(async () => {
    // 清理测试数据
    await TestDataManager.cleanup();
  });

  /**
   * 测试成功注册场景
   */
  test('成功注册新用户', async ({ page }) => {
    const userData = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'Test123456'
    };

    // 填写注册表单
    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    // 验证页面跳转
    await expect(page).toHaveURL('/login');
    
    // 验证成功提示消息
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="success-message"]')).toContainText('注册成功');

    // 验证数据库记录
    const createdUser = await DatabaseValidator.verifyUserCreation(
      userData.email, 
      userData.username
    );
    
    expect(createdUser.email).toBe(userData.email);
    expect(createdUser.username).toBe(userData.username);
  });

  /**
   * 测试邮箱重复注册场景
   */
  test('邮箱已存在时显示错误', async ({ page }) => {
    // 先创建一个用户
    const existingUser = await TestDataManager.createTestUser({
      username: 'existinguser',
      email: 'existing@example.com'
    });

    const userData = {
      username: 'newuser',
      email: existingUser.email, // 使用已存在的邮箱
      password: 'Test123456'
    };

    // 尝试注册
    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    // 验证错误提示
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('邮箱已存在');
    
    // 确保页面停留在注册页
    await expect(page).toHaveURL(/register/);
  });

  /**
   * 测试用户名重复注册场景
   */
  test('用户名已存在时显示错误', async ({ page }) => {
    // 先创建一个用户
    const existingUser = await TestDataManager.createTestUser({
      username: 'uniqueuser',
      email: 'unique@example.com'
    });

    const userData = {
      username: existingUser.username, // 使用已存在的用户名
      email: 'newemail@example.com',
      password: 'Test123456'
    };

    // 尝试注册
    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    // 验证错误提示
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('用户名已存在');
    
    // 确保页面停留在注册页
    await expect(page).toHaveURL(/register/);
  });

  /**
   * 测试密码强度验证
   */
  test('弱密码时显示强度提示', async ({ page }) => {
    const userData = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: '123' // 弱密码
    };

    // 填写表单
    await authPage.fillRegistrationForm(userData);

    // 验证密码强度提示
    await expect(page.locator('[data-testid="password-strength"]')).toBeVisible();
    await expect(page.locator('[data-testid="password-strength"]')).toContainText('密码太弱');
    
    // 验证提交按钮被禁用
    await expect(page.locator('[data-testid="submit-button"]')).toBeDisabled();
  });

  /**
   * 测试强密码验证通过
   */
  test('强密码时显示强度良好', async ({ page }) => {
    const userData = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'StrongPassword123!' // 强密码
    };

    // 填写表单
    await authPage.fillRegistrationForm(userData);

    // 验证密码强度提示
    await expect(page.locator('[data-testid="password-strength"]')).toBeVisible();
    await expect(page.locator('[data-testid="password-strength"]')).toContainText('密码强度良好');
    
    // 验证提交按钮可用
    await expect(page.locator('[data-testid="submit-button"]')).toBeEnabled();
  });

  /**
   * 测试表单验证 - 必填字段
   */
  test('必填字段为空时显示验证错误', async ({ page }) => {
    // 不填写任何内容直接提交
    await authPage.submitRegistration();

    // 验证必填字段错误提示
    await expect(page.locator('[data-testid="username-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="username-error"]')).toContainText('请输入用户名');
    
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="email-error"]')).toContainText('请输入邮箱');
    
    await expect(page.locator('[data-testid="password-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="password-error"]')).toContainText('请输入密码');
  });

  /**
   * 测试邮箱格式验证
   */
  test('无效邮箱格式时显示验证错误', async ({ page }) => {
    const userData = {
      username: `testuser_${Date.now()}`,
      email: 'invalid-email-format', // 无效邮箱格式
      password: 'Test123456'
    };

    // 填写表单
    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    // 验证邮箱格式错误提示
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="email-error"]')).toContainText('请输入有效的邮箱地址');
  });

  /**
   * 测试用户名长度限制
   */
  test('用户名过短或过长时显示验证错误', async ({ page }) => {
    // 测试用户名过短
    let userData = {
      username: 'a', // 过短
      email: `test_${Date.now()}@example.com`,
      password: 'Test123456'
    };

    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    await expect(page.locator('[data-testid="username-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="username-error"]')).toContainText('用户名长度应在3-20个字符之间');

    // 清空表单
    await authPage.clearForm();

    // 测试用户名过长
    userData = {
      username: 'a'.repeat(25), // 过长
      email: `test_${Date.now()}@example.com`,
      password: 'Test123456'
    };

    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    await expect(page.locator('[data-testid="username-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="username-error"]')).toContainText('用户名长度应在3-20个字符之间');
  });

  /**
   * 测试密码确认功能
   */
  test('密码和确认密码不匹配时显示错误', async ({ page }) => {
    const userData = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'Test123456',
      confirmPassword: 'Different123456' // 不匹配的确认密码
    };

    // 填写表单包括确认密码
    await authPage.fillRegistrationFormWithConfirm(userData);
    await authPage.submitRegistration();

    // 验证密码不匹配错误提示
    await expect(page.locator('[data-testid="confirm-password-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="confirm-password-error"]')).toContainText('两次输入的密码不一致');
  });

  /**
   * 测试注册后自动登录功能
   */
  test('成功注册后可选择自动登录', async ({ page }) => {
    const userData = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'Test123456',
      autoLogin: true
    };

    // 勾选自动登录选项
    await authPage.fillRegistrationForm(userData);
    await page.locator('[data-testid="auto-login-checkbox"]').check();
    await authPage.submitRegistration();

    // 验证直接跳转到首页而不是登录页
    await expect(page).toHaveURL('/');
    
    // 验证用户已登录状态
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
    await expect(page.locator('[data-testid="username-display"]')).toContainText(userData.username);
  });
});