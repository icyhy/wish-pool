import { Page, expect } from '@playwright/test';
import { AuthPage, AuthData } from '../page-objects';
import { TestDataManager, CreateUserData } from '../test-data-manager';

/**
 * 认证辅助工具
 * 提供常用的认证相关操作
 */
export class AuthHelpers {
  
  /**
   * 创建并登录测试用户
   */
  static async createAndLoginTestUser(
    page: Page, 
    userData: CreateUserData & { password: string }
  ) {
    // 创建测试用户数据
    const user = await TestDataManager.createTestUser({
      username: userData.username,
      email: userData.email,
      avatar_url: userData.avatar_url
    });

    // 使用 AuthPage 进行登录
    const authPage = new AuthPage(page);
    await authPage.signin({
      email: userData.email,
      password: userData.password
    });

    await authPage.verifySigninSuccess();
    return user;
  }

  /**
   * 快速登录已存在的测试用户
   */
  static async loginTestUser(page: Page, authData: AuthData) {
    const authPage = new AuthPage(page);
    await authPage.signin(authData);
    await authPage.verifySigninSuccess();
  }

  /**
   * 登录默认测试用户
   */
  static async loginDefaultTestUser(page: Page) {
    const defaultUser = {
      email: 'testuser@example.com',
      password: 'password123'
    };

    await this.loginTestUser(page, defaultUser);
  }

  /**
   * 登出当前用户
   */
  static async logout(page: Page) {
    const authPage = new AuthPage(page);
    
    if (await authPage.isLoggedIn()) {
      await authPage.logout();
      await authPage.verifyLogoutSuccess();
    }
  }

  /**
   * 确保用户已登录，如果未登录则登录默认用户
   */
  static async ensureLoggedIn(page: Page) {
    const authPage = new AuthPage(page);
    
    if (!(await authPage.isLoggedIn())) {
      await this.loginDefaultTestUser(page);
    }
  }

  /**
   * 检查用户登录状态
   */
  static async isLoggedIn(page: Page): Promise<boolean> {
    const authPage = new AuthPage(page);
    return await authPage.isLoggedIn();
  }

  /**
   * 获取当前登录用户信息
   */
  static async getCurrentUser(page: Page) {
    const authPage = new AuthPage(page);
    return await authPage.getCurrentUser();
  }

  /**
   * 创建多个测试用户
   */
  static async createMultipleTestUsers(count: number) {
    const users = [];
    
    for (let i = 0; i < count; i++) {
      const user = await TestDataManager.createTestUser({
        username: `testuser${i + 1}`,
        email: `testuser${i + 1}@test.com`
      });
      users.push(user);
    }
    
    return users;
  }

  /**
   * 使用不同用户执行操作
   */
  static async withUser<T>(
    page: Page,
    userData: AuthData,
    action: () => Promise<T>
  ): Promise<T> {
    // 保存当前登录状态
    const wasLoggedIn = await this.isLoggedIn(page);
    const currentUser = wasLoggedIn ? await this.getCurrentUser(page) : null;

    try {
      // 登录指定用户
      await this.loginTestUser(page, userData);
      
      // 执行操作
      const result = await action();
      
      return result;
    } finally {
      // 恢复原始登录状态
      await this.logout(page);
      
      if (wasLoggedIn && currentUser) {
        // 重新登录原用户
        await this.loginTestUser(page, {
          email: currentUser.username + '@test.com', // 需要根据实际情况调整
          password: 'password123'
        });
      }
    }
  }

  /**
   * 验证用户权限
   */
  static async verifyUserPermissions(
    page: Page,
    expectedPermissions: string[]
  ) {
    // 这里可以添加权限检查逻辑
    // 例如检查用户是否可以访问特定页面或执行特定操作
    
    for (const permission of expectedPermissions) {
      switch (permission) {
        case 'create_wish':
          await page.goto('/new');
          await expect(page.locator('[data-testid=wish-title]')).toBeVisible();
          break;
        case 'edit_profile':
          await page.goto('/profile/edit');
          await expect(page.locator('[data-testid=profile-form]')).toBeVisible();
          break;
        // 添加更多权限检查...
      }
    }
  }

  /**
   * 模拟用户会话过期
   */
  static async simulateSessionExpiry(page: Page) {
    // 清除会话存储
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    
    // 清除 cookies
    await page.context().clearCookies();
    
    // 刷新页面触发重新认证
    await page.reload();
  }

  /**
   * 验证密码强度
   */
  static validatePasswordStrength(password: string): {
    isValid: boolean;
    strength: 'weak' | 'medium' | 'strong';
    issues: string[];
  } {
    const issues: string[] = [];
    
    if (password.length < 8) {
      issues.push('密码长度至少8位');
    }
    
    if (!/[A-Z]/.test(password)) {
      issues.push('至少包含一个大写字母');
    }
    
    if (!/[a-z]/.test(password)) {
      issues.push('至少包含一个小写字母');
    }
    
    if (!/\d/.test(password)) {
      issues.push('至少包含一个数字');
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      issues.push('至少包含一个特殊字符');
    }
    
    let strength: 'weak' | 'medium' | 'strong' = 'weak';
    
    if (issues.length === 0) {
      strength = 'strong';
    } else if (issues.length <= 2) {
      strength = 'medium';
    }
    
    return {
      isValid: issues.length === 0,
      strength,
      issues
    };
  }

  /**
   * 生成随机用户数据
   */
  static generateRandomUserData(): CreateUserData & { password: string } {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    
    return {
      username: `testuser_${timestamp}_${random}`,
      email: `testuser_${timestamp}_${random}@test.com`,
      password: 'TestPassword123!',
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${timestamp}_${random}`
    };
  }

  /**
   * 验证邮箱格式
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * 验证用户名格式
   */
  static isValidUsername(username: string): boolean {
    // 用户名规则：3-20字符，只能包含字母、数字、下划线
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    return usernameRegex.test(username);
  }

  /**
   * 等待认证状态变化
   */
  static async waitForAuthStateChange(
    page: Page,
    expectedState: 'logged-in' | 'logged-out',
    timeout: number = 5000
  ) {
    const authPage = new AuthPage(page);
    
    await page.waitForFunction(
      (expectedState) => {
        const avatar = document.querySelector('[data-testid=user-avatar]');
        const isLoggedIn = avatar && avatar.style.display !== 'none';
        
        return expectedState === 'logged-in' ? isLoggedIn : !isLoggedIn;
      },
      expectedState,
      { timeout }
    );
  }
}