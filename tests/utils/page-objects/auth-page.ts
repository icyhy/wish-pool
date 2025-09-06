import { Page, expect } from '@playwright/test';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegistrationData {
  username: string;
  email: string;
  password: string;
  confirmPassword?: string;
  autoLogin?: boolean;
}

/**
 * 认证页面对象
 * 封装用户认证相关的页面操作
 */
export class AuthPage {
  constructor(private page: Page) {}

  /**
   * 导航到登录页面
   */
  async navigateToLogin() {
    await this.page.goto('/login');
    await expect(this.page.locator('h1')).toContainText('登录');
  }

  /**
   * 导航到注册页面
   */
  async navigateToRegister() {
    await this.page.goto('/register');
    await expect(this.page.locator('h1')).toContainText('注册');
  }

  /**
   * 填写登录表单
   */
  async fillLoginForm(credentials: LoginCredentials) {
    await this.page.fill('[data-testid="email-input"]', credentials.email);
    await this.page.fill('[data-testid="password-input"]', credentials.password);
    
    if (credentials.rememberMe) {
      await this.page.check('[data-testid="remember-me-checkbox"]');
    }
  }

  /**
   * 填写注册表单
   */
  async fillRegistrationForm(userData: RegistrationData) {
    await this.page.fill('[data-testid="username-input"]', userData.username);
    await this.page.fill('[data-testid="email-input"]', userData.email);
    await this.page.fill('[data-testid="password-input"]', userData.password);
    
    if (userData.confirmPassword) {
      await this.page.fill('[data-testid="confirm-password-input"]', userData.confirmPassword);
    }
    
    if (userData.autoLogin) {
      await this.page.check('[data-testid="auto-login-checkbox"]');
    }
  }

  /**
   * 填写注册表单包含确认密码
   */
  async fillRegistrationFormWithConfirm(userData: RegistrationData & { confirmPassword: string }) {
    await this.fillRegistrationForm(userData);
    await this.page.fill('[data-testid="confirm-password-input"]', userData.confirmPassword);
  }

  /**
   * 提交登录表单
   */
  async submitLogin() {
    await this.page.click('[data-testid="login-button"]');
  }

  /**
   * 提交注册表单
   */
  async submitRegistration() {
    await this.page.click('[data-testid="register-button"]');
  }

  /**
   * 清空登录表单
   */
  async clearLoginForm() {
    await this.page.fill('[data-testid="email-input"]', '');
    await this.page.fill('[data-testid="password-input"]', '');
  }

  /**
   * 清空注册表单
   */
  async clearForm() {
    await this.page.fill('[data-testid="username-input"]', '');
    await this.page.fill('[data-testid="email-input"]', '');
    await this.page.fill('[data-testid="password-input"]', '');
    
    // 如果存在确认密码字段也清空
    const confirmPasswordField = this.page.locator('[data-testid="confirm-password-input"]');
    if (await confirmPasswordField.isVisible()) {
      await confirmPasswordField.fill('');
    }
  }

  /**
   * 用户登出
   */
  async logout() {
    await this.page.click('[data-testid="user-menu"]');
    await this.page.click('[data-testid="logout-button"]');
  }

  /**
   * 验证用户已登录
   */
  async verifyLoggedIn(username: string) {
    await expect(this.page.locator('[data-testid="user-menu"]')).toBeVisible();
    await expect(this.page.locator('[data-testid="username-display"]')).toContainText(username);
  }

  /**
   * 验证用户已登出
   */
  async verifyLoggedOut() {
    await expect(this.page.locator('[data-testid="login-button"]')).toBeVisible();
    await expect(this.page.locator('[data-testid="user-menu"]')).not.toBeVisible();
  }

  /**
   * 等待登录加载完成
   */
  async waitForLoginComplete() {
    await this.page.waitForLoadState('networkidle');
    await expect(this.page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
  }

  /**
   * 等待注册加载完成
   */
  async waitForRegistrationComplete() {
    await this.page.waitForLoadState('networkidle');
    await expect(this.page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
  }
}