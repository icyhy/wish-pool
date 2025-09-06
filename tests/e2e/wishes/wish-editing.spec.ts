import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects/wish-page';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 许愿编辑功能测试套件
 * 测试许愿编辑和更新流程
 */
test.describe('许愿编辑功能测试', () => {
  let wishPage: WishPage;
  let authPage: AuthPage;
  let testUser: any;
  let testWish: any;

  test.beforeEach(async ({ page }) => {
    wishPage = new WishPage(page);
    authPage = new AuthPage(page);
    
    // 创建测试用户
    testUser = await TestDataManager.createTestUser({
      username: 'wisheditor',
      email: 'wisheditor@example.com'
    });
    
    // 创建测试许愿
    testWish = await TestDataManager.createTestWish(testUser.id, {
      title: '原始许愿标题',
      content: '原始许愿内容，准备进行编辑测试',
      tags: ['原始标签']
    });
    
    // 用户登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试成功编辑许愿
   */
  test('成功编辑现有许愿', async ({ page }) => {
    // 访问许愿详情页
    await page.goto(`/wish/${testWish.id}`);
    
    // 点击编辑按钮
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    // 验证跳转到编辑页面
    await expect(page).toHaveURL(`/wish/${testWish.id}/edit`);
    
    // 验证原有数据已填充
    await expect(page.locator('[data-testid=\"title-input\"]')).toHaveValue(testWish.title);
    await expect(page.locator('[data-testid=\"content-input\"]')).toHaveValue(testWish.content);
    
    const updatedData = {
      title: '更新后的许愿标题',
      content: '更新后的许愿内容，包含更多详细信息',
      tags: ['更新标签', '编辑测试']
    };
    
    // 修改许愿数据
    await wishPage.fillWishForm(updatedData);
    await wishPage.submitWish();
    
    // 验证跳转回详情页
    await expect(page).toHaveURL(`/wish/${testWish.id}`);
    
    // 验证更新内容显示
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText(updatedData.title);
    await expect(page.locator('[data-testid=\"wish-content\"]')).toContainText(updatedData.content);
    
    // 验证数据库更新
    const updatedWish = await DatabaseValidator.verifyWishUpdate(
      testWish.id,
      testWish,
      {
        title: updatedData.title,
        content: updatedData.content
      }
    );
    
    expect(updatedWish.title).toBe(updatedData.title);
    expect(updatedWish.content).toBe(updatedData.content);
  });

  /**
   * 测试许愿状态更新
   */
  test('更新许愿状态为已实现', async ({ page }) => {
    // 访问许愿详情页
    await page.goto(`/wish/${testWish.id}`);
    
    // 点击状态更新按钮
    await page.click('[data-testid=\"status-menu\"]');
    await page.click('[data-testid=\"mark-realized\"]');
    
    // 确认状态更新
    await expect(page.locator('[data-testid=\"confirm-dialog\"]')).toBeVisible();
    await page.click('[data-testid=\"confirm-button\"]');
    
    // 验证状态更新显示
    await expect(page.locator('[data-testid=\"wish-status\"]')).toContainText('已实现');
    await expect(page.locator('[data-testid=\"status-badge\"]')).toHaveAttribute('data-status', 'REALIZED');
    
    // 验证数据库状态更新
    const updatedWish = await DatabaseValidator.verifyWishUpdate(
      testWish.id,
      testWish,
      { status: 'REALIZED' }
    );
    
    expect(updatedWish.status).toBe('REALIZED');
  });

  /**
   * 测试许愿状态更新为已放弃
   */
  test('更新许愿状态为已放弃', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    
    await page.click('[data-testid=\"status-menu\"]');
    await page.click('[data-testid=\"mark-abandoned\"]');
    
    // 需要填写放弃原因
    await expect(page.locator('[data-testid=\"abandon-reason-dialog\"]')).toBeVisible();
    await page.fill('[data-testid=\"abandon-reason-input\"]', '发现这个目标不太现实');
    await page.click('[data-testid=\"confirm-abandon\"]');
    
    // 验证状态更新
    await expect(page.locator('[data-testid=\"wish-status\"]')).toContainText('已放弃');
    await expect(page.locator('[data-testid=\"status-badge\"]')).toHaveAttribute('data-status', 'ABANDONED');
    
    // 验证数据库更新
    const updatedWish = await DatabaseValidator.verifyWishUpdate(
      testWish.id,
      testWish,
      { status: 'ABANDONED' }
    );
    
    expect(updatedWish.status).toBe('ABANDONED');
  });

  /**
   * 测试许愿截止日期延期
   */
  test('延期许愿截止日期', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    
    // 点击延期按钮
    await page.click('[data-testid=\"extend-deadline-button\"]');
    
    // 选择新的截止日期
    const newDeadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60天后
    const formattedDate = newDeadline.toISOString().split('T')[0];
    
    await page.fill('[data-testid=\"new-deadline-input\"]', formattedDate);
    await page.fill('[data-testid=\"extend-reason-input\"]', '需要更多时间来完成这个目标');
    await page.click('[data-testid=\"confirm-extend\"]');
    
    // 验证截止日期更新显示
    await expect(page.locator('[data-testid=\"deadline-display\"]')).toContainText(formattedDate);
    
    // 验证数据库更新
    const updatedWish = await DatabaseValidator.verifyWishUpdate(
      testWish.id,
      testWish,
      { deadline: newDeadline }
    );
    
    expect(updatedWish.deadline.toDateString()).toBe(newDeadline.toDateString());
  });

  /**
   * 测试许愿可见性修改
   */
  test('修改许愿可见性', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    
    // 进入编辑模式
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    // 修改可见性为私有
    await page.selectOption('[data-testid=\"visibility-select\"]', 'PRIVATE');
    await wishPage.submitWish();
    
    // 验证可见性更新
    await expect(page.locator('[data-testid=\"visibility-indicator\"]')).toContainText('私有');
    
    // 验证数据库更新
    const updatedWish = await DatabaseValidator.verifyWishUpdate(
      testWish.id,
      testWish,
      { visibility: 'PRIVATE' }
    );
    
    expect(updatedWish.visibility).toBe('PRIVATE');
  });

  /**
   * 测试标签编辑
   */
  test('编辑许愿标签', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    // 移除原有标签
    await page.click('[data-testid=\"remove-tag-原始标签\"]');
    
    // 添加新标签
    await page.fill('[data-testid=\"tag-input\"]', '新标签1');
    await page.press('[data-testid=\"tag-input\"]', 'Enter');
    await page.fill('[data-testid=\"tag-input\"]', '新标签2');
    await page.press('[data-testid=\"tag-input\"]', 'Enter');
    
    await wishPage.submitWish();
    
    // 验证标签更新显示
    await expect(page.locator('[data-testid=\"tag-原始标签\"]')).not.toBeVisible();
    await expect(page.locator('[data-testid=\"tag-新标签1\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"tag-新标签2\"]')).toBeVisible();
    
    // 验证标签关联更新
    const wishId = testWish.id;
    await DatabaseValidator.verifyTagCreationAndAssociation('新标签1', wishId);
    await DatabaseValidator.verifyTagCreationAndAssociation('新标签2', wishId);
  });

  /**
   * 测试编辑权限验证
   */
  test('非所有者无法编辑许愿', async ({ page }) => {
    // 创建另一个用户
    const otherUser = await TestDataManager.createTestUser({
      username: 'otheruser',
      email: 'other@example.com'
    });
    
    // 先登出当前用户
    await authPage.logout();
    
    // 用其他用户登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: otherUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 访问许愿详情页
    await page.goto(`/wish/${testWish.id}`);
    
    // 验证编辑按钮不可见
    await expect(page.locator('[data-testid=\"edit-wish-button\"]')).not.toBeVisible();
    
    // 尝试直接访问编辑页面
    await page.goto(`/wish/${testWish.id}/edit`);
    
    // 验证被重定向或显示权限错误
    await expect(page.locator('[data-testid=\"access-denied\"]')).toBeVisible();
  });

  /**
   * 测试取消编辑
   */
  test('取消编辑返回详情页', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    // 修改一些内容
    await page.fill('[data-testid=\"title-input\"]', '修改后的标题');
    
    // 点击取消按钮
    await page.click('[data-testid=\"cancel-edit-button\"]');
    
    // 验证确认对话框
    await expect(page.locator('[data-testid=\"cancel-confirm-dialog\"]')).toBeVisible();
    await page.click('[data-testid=\"confirm-cancel\"]');
    
    // 验证返回详情页且未保存修改
    await expect(page).toHaveURL(`/wish/${testWish.id}`);
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText(testWish.title);
  });

  /**
   * 测试编辑表单验证
   */
  test('编辑时的表单验证', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    // 清空必填字段
    await page.fill('[data-testid=\"title-input\"]', '');
    await page.fill('[data-testid=\"content-input\"]', '');
    
    await wishPage.submitWish();
    
    // 验证错误提示
    await expect(page.locator('[data-testid=\"title-error\"]')).toContainText('请输入许愿标题');
    await expect(page.locator('[data-testid=\"content-error\"]')).toContainText('请输入许愿内容');
    
    // 验证停留在编辑页面
    await expect(page).toHaveURL(`/wish/${testWish.id}/edit`);
  });

  /**
   * 测试编辑历史记录
   */
  test('查看许愿编辑历史', async ({ page }) => {
    // 先进行一次编辑
    await page.goto(`/wish/${testWish.id}`);
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    await page.fill('[data-testid=\"title-input\"]', '第一次编辑的标题');
    await wishPage.submitWish();
    
    // 再进行一次编辑
    await page.click('[data-testid=\"edit-wish-button\"]');
    await page.fill('[data-testid=\"title-input\"]', '第二次编辑的标题');
    await wishPage.submitWish();
    
    // 查看编辑历史
    await page.click('[data-testid=\"edit-history-button\"]');
    
    // 验证历史记录显示
    await expect(page.locator('[data-testid=\"edit-history-modal\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"history-entry\"]')).toHaveCount(2);
    
    // 验证历史记录内容
    await expect(page.locator('[data-testid=\"history-entry\"]').first()).toContainText('第二次编辑的标题');
    await expect(page.locator('[data-testid=\"history-entry\"]').last()).toContainText('第一次编辑的标题');
  });
});