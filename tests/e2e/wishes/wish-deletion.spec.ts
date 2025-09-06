import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects/wish-page';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 许愿删除功能测试套件
 * 测试许愿删除和状态管理流程
 */
test.describe('许愿删除功能测试', () => {
  let wishPage: WishPage;
  let authPage: AuthPage;
  let testUser: any;
  let testWish: any;

  test.beforeEach(async ({ page }) => {
    wishPage = new WishPage(page);
    authPage = new AuthPage(page);
    
    // 创建测试用户
    testUser = await TestDataManager.createTestUser({
      username: 'wishdeleter',
      email: 'wishdeleter@example.com'
    });
    
    // 创建测试许愿
    testWish = await TestDataManager.createTestWish(testUser.id, {
      title: '待删除的许愿',
      content: '这个许愿将被删除'
    });
    
    // 添加一些关联数据
    await TestDataManager.createTestComment(testWish.id, testUser.id, {
      content: '测试评论'
    });
    
    await TestDataManager.createTestReaction(testWish.id, testUser.id, 'LIKE');
    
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
   * 测试成功删除许愿
   */
  test('成功删除自己的许愿', async ({ page }) => {
    // 访问许愿详情页
    await page.goto(`/wish/${testWish.id}`);
    
    // 点击删除按钮
    await page.click('[data-testid=\"delete-wish-button\"]');
    
    // 验证确认对话框出现
    await expect(page.locator('[data-testid=\"delete-confirm-dialog\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"delete-warning\"]')).toContainText('删除后无法恢复');
    
    // 输入确认文本
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    await page.click('[data-testid=\"confirm-delete-button\"]');
    
    // 验证删除成功提示
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('许愿已删除');
    
    // 验证跳转到用户主页或许愿列表
    await expect(page).toHaveURL(/\\/(profile|wishes)/);
    
    // 尝试访问已删除的许愿，应该返回404
    const response = await page.request.get(`/api/wishes/${testWish.id}`);
    expect(response.status()).toBe(404);
  });

  /**
   * 测试删除确认流程
   */
  test('删除确认流程验证', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    await page.click('[data-testid=\"delete-wish-button\"]');
    
    // 验证确认按钮初始状态为禁用
    await expect(page.locator('[data-testid=\"confirm-delete-button\"]')).toBeDisabled();
    
    // 输入错误的确认文本
    await page.fill('[data-testid=\"delete-confirm-input\"]', '错误文本');
    await expect(page.locator('[data-testid=\"confirm-delete-button\"]')).toBeDisabled();
    
    // 输入正确的确认文本
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    await expect(page.locator('[data-testid=\"confirm-delete-button\"]')).toBeEnabled();
    
    // 取消删除
    await page.click('[data-testid=\"cancel-delete-button\"]');
    await expect(page.locator('[data-testid=\"delete-confirm-dialog\"]')).not.toBeVisible();
    
    // 验证许愿仍然存在
    await expect(page.locator('[data-testid=\"wish-title\"]')).toBeVisible();
  });

  /**
   * 测试级联删除验证
   */
  test('删除许愿时正确处理关联数据', async ({ page }) => {
    const wishId = testWish.id;
    
    // 验证删除前关联数据存在
    await DatabaseValidator.verifyWishCounts(wishId, 1, 1); // 1个点赞，1个评论
    
    await page.goto(`/wish/${wishId}`);
    await page.click('[data-testid=\"delete-wish-button\"]');
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    await page.click('[data-testid=\"confirm-delete-button\"]');
    
    // 等待删除完成
    await expect(page.locator('[data-testid=\"success-message\"]')).toBeVisible();
    
    // 验证数据一致性（所有关联数据应该被清理）
    await DatabaseValidator.verifyDataConsistency();
  });

  /**
   * 测试非所有者无法删除许愿
   */
  test('非所有者无法删除许愿', async ({ page }) => {
    // 创建另一个用户
    const otherUser = await TestDataManager.createTestUser({
      username: 'notowner',
      email: 'notowner@example.com'
    });
    
    // 登出当前用户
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
    
    // 验证删除按钮不可见
    await expect(page.locator('[data-testid=\"delete-wish-button\"]')).not.toBeVisible();
    
    // 尝试通过API删除（应该被拒绝）
    const response = await page.request.delete(`/api/wishes/${testWish.id}`);
    expect(response.status()).toBe(403);
  });

  /**
   * 测试批量删除许愿
   */
  test('批量删除多个许愿', async ({ page }) => {
    // 创建多个许愿
    const wishes = await TestDataManager.createMultipleTestWishes(testUser.id, [
      { title: '许愿1', content: '内容1' },
      { title: '许愿2', content: '内容2' },
      { title: '许愿3', content: '内容3' }
    ]);
    
    // 访问用户许愿管理页面
    await page.goto('/profile/wishes');
    
    // 选择多个许愿
    for (const wish of wishes) {
      await page.check(`[data-testid=\"select-wish-${wish.id}\"]`);
    }
    
    // 点击批量删除
    await page.click('[data-testid=\"batch-delete-button\"]');
    
    // 确认批量删除
    await expect(page.locator('[data-testid=\"batch-delete-dialog\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"delete-count\"]')).toContainText('3');
    
    await page.fill('[data-testid=\"batch-delete-confirm-input\"]', '确认删除');
    await page.click('[data-testid=\"confirm-batch-delete\"]');
    
    // 验证删除成功
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('已删除 3 个许愿');
    
    // 验证许愿不再显示在列表中
    for (const wish of wishes) {
      await expect(page.locator(`[data-testid=\"wish-${wish.id}\"]`)).not.toBeVisible();
    }
  });

  /**
   * 测试软删除功能（如果支持）
   */
  test('软删除许愿可以恢复', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    
    // 执行软删除
    await page.click('[data-testid=\"delete-wish-button\"]');
    await page.check('[data-testid=\"soft-delete-option\"]'); // 勾选软删除选项
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    await page.click('[data-testid=\"confirm-delete-button\"]');
    
    // 验证许愿被标记为已删除
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('许愿已移至回收站');
    
    // 访问回收站
    await page.goto('/profile/trash');
    
    // 验证许愿在回收站中
    await expect(page.locator(`[data-testid=\"deleted-wish-${testWish.id}\"]`)).toBeVisible();
    
    // 恢复许愿
    await page.click(`[data-testid=\"restore-wish-${testWish.id}\"]`);
    await page.click('[data-testid=\"confirm-restore\"]');
    
    // 验证恢复成功
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('许愿已恢复');
    
    // 验证许愿重新可见
    await page.goto(`/wish/${testWish.id}`);
    await expect(page.locator('[data-testid=\"wish-title\"]')).toBeVisible();
  });

  /**
   * 测试删除有互动的许愿
   */
  test('删除有大量互动的许愿需要额外确认', async ({ page }) => {
    // 为许愿添加更多互动
    await TestDataManager.addTestReactionsToWish(testWish.id, 15); // 15个点赞
    await TestDataManager.addTestCommentsToWish(testWish.id, testUser.id, 8); // 8条评论
    
    await page.goto(`/wish/${testWish.id}`);
    await page.click('[data-testid=\"delete-wish-button\"]');
    
    // 验证高互动警告
    await expect(page.locator('[data-testid=\"high-interaction-warning\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"interaction-stats\"]')).toContainText('15 个点赞');
    await expect(page.locator('[data-testid=\"interaction-stats\"]')).toContainText('8 条评论');
    
    // 需要额外的确认步骤
    await page.check('[data-testid=\"understand-impact-checkbox\"]');
    await page.fill('[data-testid=\"delete-reason-input\"]', '确实需要删除这个许愿');
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    
    await page.click('[data-testid=\"confirm-delete-button\"]');
    
    // 验证删除成功
    await expect(page.locator('[data-testid=\"success-message\"]')).toBeVisible();
  });

  /**
   * 测试删除过程中的网络错误处理
   */
  test('网络错误时正确处理删除失败', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    
    // 模拟网络故障
    await page.route(`/api/wishes/${testWish.id}`, route => {
      route.fulfill({ status: 500, body: 'Server Error' });
    });
    
    await page.click('[data-testid=\"delete-wish-button\"]');
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    await page.click('[data-testid=\"confirm-delete-button\"]');
    
    // 验证错误处理
    await expect(page.locator('[data-testid=\"error-message\"]')).toContainText('删除失败，请稍后重试');
    
    // 验证许愿仍然存在
    await expect(page.locator('[data-testid=\"wish-title\"]')).toBeVisible();
    
    // 验证确认对话框关闭
    await expect(page.locator('[data-testid=\"delete-confirm-dialog\"]')).not.toBeVisible();
  });

  /**
   * 测试删除时的Loading状态
   */
  test('删除过程显示正确的Loading状态', async ({ page }) => {
    await page.goto(`/wish/${testWish.id}`);
    
    // 添加网络延迟模拟
    await page.route(`/api/wishes/${testWish.id}`, route => {
      setTimeout(() => {
        route.continue();
      }, 2000); // 2秒延迟
    });
    
    await page.click('[data-testid=\"delete-wish-button\"]');
    await page.fill('[data-testid=\"delete-confirm-input\"]', '确认删除');
    
    // 点击删除按钮并立即检查Loading状态
    const deletePromise = page.click('[data-testid=\"confirm-delete-button\"]');
    
    // 验证Loading状态
    await expect(page.locator('[data-testid=\"delete-loading\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"confirm-delete-button\"]')).toBeDisabled();
    await expect(page.locator('[data-testid=\"cancel-delete-button\"]')).toBeDisabled();
    
    await deletePromise;
    
    // 验证Loading状态消失
    await expect(page.locator('[data-testid=\"delete-loading\"]')).not.toBeVisible();
  });
});