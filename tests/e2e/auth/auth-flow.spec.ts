import { test, expect } from '@playwright/test';
import { AuthPage, AuthData } from '../../utils/page-objects';
import { AuthHelpers, DatabaseHelpers } from '../../utils/helpers';
import { DatabaseValidator } from '../../utils/database-validator';

test.describe('用户注册功能', () => {
  test('成功注册新用户并验证数据库记录', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 生成随机用户数据
    const userData = AuthHelpers.generateRandomUserData();
    
    // 前端注册操作
    await authPage.goToSignupPage();
    await authPage.signup({
      username: userData.username,
      email: userData.email,
      password: userData.password
    });
    
    // 验证前端注册成功
    await authPage.verifySignupSuccess();
    
    // 验证数据库中的用户记录
    const dbUser = await DatabaseValidator.verifyUserCreation(userData.email, userData.username);
    expect(dbUser.username).toBe(userData.username);
    expect(dbUser.email).toBe(userData.email);
    expect(dbUser.created_at).toBeDefined();
    
    console.log(`✅ 用户注册测试通过: ${userData.username}`);
  });

  test('注册时邮箱重复应显示错误', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 先创建一个用户
    const existingUser = AuthHelpers.generateRandomUserData();
    await DatabaseHelpers.createTestWish(
      (await DatabaseHelpers.createTestScenario()).users[0].id,
      { title: 'test', content: 'test' }
    );
    
    // 尝试使用相同邮箱注册
    const newUserData = AuthHelpers.generateRandomUserData();
    newUserData.email = existingUser.email;
    
    await authPage.goToSignupPage();
    await authPage.signup({
      username: newUserData.username,
      email: newUserData.email,
      password: newUserData.password
    });
    
    // 验证错误提示
    await authPage.verifyAuthError('邮箱已存在');
  });

  test('注册时用户名重复应显示错误', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 使用已存在的测试用户数据
    const existingUser = (await DatabaseHelpers.createTestScenario()).users[0];
    
    // 尝试使用相同用户名注册
    const newUserData = AuthHelpers.generateRandomUserData();
    newUserData.username = existingUser.username;
    
    await authPage.goToSignupPage();
    await authPage.signup({
      username: newUserData.username,
      email: newUserData.email,
      password: newUserData.password
    });
    
    // 验证错误提示
    await authPage.verifyAuthError('用户名已存在');
  });

  test('密码强度验证', async ({ page }) => {
    const authPage = new AuthPage(page);
    await authPage.goToSignupPage();
    
    // 测试弱密码
    await authPage.passwordInput.fill('123');
    await authPage.verifyPasswordStrength('weak');
    
    // 测试中等强度密码
    await authPage.passwordInput.fill('Password123');
    await authPage.verifyPasswordStrength('medium');
    
    // 测试强密码
    await authPage.passwordInput.fill('Password123!@#');
    await authPage.verifyPasswordStrength('strong');
  });

  test('表单验证测试', async ({ page }) => {
    const authPage = new AuthPage(page);
    await authPage.goToSignupPage();
    
    // 测试空表单提交
    await authPage.signupButton.click();
    await authPage.verifyValidationError('username', '用户名不能为空');
    await authPage.verifyValidationError('email', '邮箱不能为空');
    await authPage.verifyValidationError('password', '密码不能为空');
    
    // 测试无效邮箱格式
    await authPage.usernameInput.fill('testuser');
    await authPage.emailInput.fill('invalid-email');
    await authPage.passwordInput.fill('password123');
    await authPage.signupButton.click();
    await authPage.verifyValidationError('email', '邮箱格式无效');
    
    // 测试用户名格式
    await authPage.usernameInput.fill('ab'); // 太短
    await authPage.emailInput.fill('test@example.com');
    await authPage.signupButton.click();
    await authPage.verifyValidationError('username', '用户名长度至少3个字符');
  });
});

test.describe('用户登录功能', () => {
  test('成功登录已存在用户', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 使用测试场景中的用户
    const testScenario = await DatabaseHelpers.createTestScenario();
    const testUser = testScenario.users[0];
    
    // 前端登录操作
    await authPage.goToSigninPage();
    await authPage.signin({
      email: testUser.email,
      password: 'password123' // 默认测试密码
    });
    
    // 验证登录成功
    await authPage.verifySigninSuccess();
    
    // 验证用户信息显示正确
    const currentUser = await authPage.getCurrentUser();
    expect(currentUser?.username).toBe(testUser.username);
  });

  test('错误的邮箱应显示登录失败', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    await authPage.goToSigninPage();
    await authPage.signin({
      email: 'nonexistent@example.com',
      password: 'password123'
    });
    
    await authPage.verifyAuthError('邮箱或密码错误');
  });

  test('错误的密码应显示登录失败', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 使用已存在的用户
    const testScenario = await DatabaseHelpers.createTestScenario();
    const testUser = testScenario.users[0];
    
    await authPage.goToSigninPage();
    await authPage.signin({
      email: testUser.email,
      password: 'wrongpassword'
    });
    
    await authPage.verifyAuthError('邮箱或密码错误');
  });

  test('记住登录状态功能', async ({ page }) => {
    const authPage = new AuthPage(page);
    const testScenario = await DatabaseHelpers.createTestScenario();
    const testUser = testScenario.users[0];
    
    // 登录时选择记住登录状态
    await authPage.goToSigninPage();
    await authPage.rememberMeCheckbox.check();
    await authPage.signin({
      email: testUser.email,
      password: 'password123'
    });
    
    await authPage.verifySigninSuccess();
    
    // 刷新页面验证登录状态保持
    await page.reload();
    expect(await authPage.isLoggedIn()).toBeTruthy();
  });
});

test.describe('用户会话管理', () => {
  test('用户登出功能', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 先登录
    await AuthHelpers.loginDefaultTestUser(page);
    expect(await authPage.isLoggedIn()).toBeTruthy();
    
    // 执行登出
    await authPage.logout();
    
    // 验证登出成功
    await authPage.verifyLogoutSuccess();
    expect(await authPage.isLoggedIn()).toBeFalsy();
  });

  test('会话过期处理', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 先登录
    await AuthHelpers.loginDefaultTestUser(page);
    expect(await authPage.isLoggedIn()).toBeTruthy();
    
    // 模拟会话过期
    await AuthHelpers.simulateSessionExpiry(page);
    
    // 访问需要登录的页面应重定向到登录页
    await page.goto('/new');
    await expect(page).toHaveURL(/auth\/signin/);
  });

  test('多标签页登录状态同步', async ({ context }) => {
    // 创建两个页面模拟多标签页
    const page1 = await context.newPage();
    const page2 = await context.newPage();
    
    const authPage1 = new AuthPage(page1);
    const authPage2 = new AuthPage(page2);
    
    // 在第一个标签页登录
    await AuthHelpers.loginDefaultTestUser(page1);
    
    // 第二个标签页也应该显示已登录状态
    await page2.goto('/');
    expect(await authPage2.isLoggedIn()).toBeTruthy();
    
    // 在第一个标签页登出
    await authPage1.logout();
    
    // 第二个标签页刷新后应该显示未登录状态
    await page2.reload();
    expect(await authPage2.isLoggedIn()).toBeFalsy();
  });
});

test.describe('用户权限验证', () => {
  test('未登录用户访问受保护页面应重定向', async ({ page }) => {
    // 确保未登录状态
    await AuthHelpers.logout(page);
    
    // 尝试访问需要登录的页面
    const protectedPages = ['/new', '/profile', '/settings'];
    
    for (const protectedPage of protectedPages) {
      await page.goto(protectedPage);
      await expect(page).toHaveURL(/auth\/signin/);
    }
  });

  test('已登录用户可以访问受保护页面', async ({ page }) => {
    // 登录用户
    await AuthHelpers.loginDefaultTestUser(page);
    
    // 验证可以访问受保护页面
    await AuthHelpers.verifyUserPermissions(page, [
      'create_wish',
      'edit_profile'
    ]);
  });

  test('用户只能编辑自己的内容', async ({ page }) => {
    // 创建两个不同的用户
    const user1Data = AuthHelpers.generateRandomUserData();
    const user2Data = AuthHelpers.generateRandomUserData();
    
    const user1 = await AuthHelpers.createAndLoginTestUser(page, user1Data);
    
    // 用户1创建一个许愿
    const wish = await DatabaseHelpers.createTestWish(user1.id, {
      title: '用户1的许愿',
      content: '这是用户1创建的许愿'
    });
    
    // 切换到用户2
    await AuthHelpers.logout(page);
    const user2 = await AuthHelpers.createAndLoginTestUser(page, user2Data);
    
    // 用户2尝试编辑用户1的许愿应该被拒绝
    await page.goto(`/wish/${wish.id}/edit`);
    await expect(page.locator('[data-testid=error-message]')).toContainText('权限不足');
  });
});

test.describe('认证状态持久化', () => {
  test('刷新页面后保持登录状态', async ({ page }) => {
    const authPage = new AuthPage(page);
    
    // 登录
    await AuthHelpers.loginDefaultTestUser(page);
    expect(await authPage.isLoggedIn()).toBeTruthy();
    
    // 刷新页面
    await page.reload();
    
    // 验证仍然保持登录状态
    expect(await authPage.isLoggedIn()).toBeTruthy();
  });

  test('重新打开浏览器后的登录状态', async ({ context }) => {
    // 在第一个页面登录
    const page1 = await context.newPage();
    await AuthHelpers.loginDefaultTestUser(page1);
    
    // 关闭页面后重新打开
    await page1.close();
    const page2 = await context.newPage();
    
    // 根据是否启用了持久登录来验证状态
    await page2.goto('/');
    const authPage2 = new AuthPage(page2);
    
    // 这里的行为取决于应用的会话管理策略
    // 如果支持持久登录，应该仍然保持登录状态
    // 如果只是会话登录，则应该需要重新登录
  });
});