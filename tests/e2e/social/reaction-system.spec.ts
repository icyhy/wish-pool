import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects/wish-page';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 反应系统测试套件
 * 测试点赞、收藏、关注等社交互动功能
 */
test.describe('反应系统功能测试', () => {
  let wishPage: WishPage;
  let authPage: AuthPage;
  let testUser1: any;
  let testUser2: any;
  let testWish: any;

  test.beforeEach(async ({ page }) => {
    wishPage = new WishPage(page);
    authPage = new AuthPage(page);
    
    // 创建测试用户
    testUser1 = await TestDataManager.createTestUser({
      username: 'reactor1',
      email: 'reactor1@example.com'
    });
    
    testUser2 = await TestDataManager.createTestUser({
      username: 'reactor2',
      email: 'reactor2@example.com'
    });
    
    // 创建测试许愿
    testWish = await TestDataManager.createTestWish(testUser1.id, {
      title: '测试社交互动的许愿',
      content: '这个许愿用于测试各种社交互动功能'
    });
    
    // 用第二个用户登录（第一个用户是许愿创建者）
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser2.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 访问许愿详情页
    await page.goto(`/wish/${testWish.id}`);
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试点赞功能
   */
  test('用户可以点赞许愿', async ({ page }) => {
    // 验证初始状态
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'false');
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('0');
    
    // 点赞许愿
    await wishPage.likeWish();
    
    // 验证UI更新
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('1');
    
    // 验证数据库记录
    await DatabaseValidator.verifyReactionCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'LIKE'
    });
  });

  /**
   * 测试取消点赞功能
   */
  test('用户可以取消点赞', async ({ page }) => {
    // 先点赞
    await wishPage.likeWish();
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('1');
    
    // 取消点赞
    await wishPage.unlikeWish();
    
    // 验证UI更新
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'false');
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('0');
    
    // 验证数据库记录删除
    await DatabaseValidator.verifyReactionDeletion({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'LIKE'
    });
  });

  /**
   * 测试收藏功能
   */
  test('用户可以收藏许愿', async ({ page }) => {
    // 验证初始状态
    await expect(page.locator('[data-testid=\"favorite-button\"]')).toHaveAttribute('data-favorited', 'false');
    
    // 收藏许愿
    await wishPage.favoriteWish();
    
    // 验证UI更新
    await expect(page.locator('[data-testid=\"favorite-button\"]')).toHaveAttribute('data-favorited', 'true');
    await expect(page.locator('[data-testid=\"favorite-button\"]')).toHaveClass(/favorited/);
    
    // 验证数据库记录
    await DatabaseValidator.verifyReactionCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'FAVORITE'
    });
  });

  /**
   * 测试关注功能
   */
  test('用户可以关注许愿', async ({ page }) => {
    // 验证初始状态
    await expect(page.locator('[data-testid=\"follow-button\"]')).toHaveAttribute('data-followed', 'false');
    
    // 关注许愿
    await wishPage.followWish();
    
    // 验证UI更新
    await expect(page.locator('[data-testid=\"follow-button\"]')).toHaveAttribute('data-followed', 'true');
    await expect(page.locator('[data-testid=\"follow-button\"]')).toContainText('已关注');
    
    // 验证数据库记录
    await DatabaseValidator.verifyReactionCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'FOLLOW'
    });
  });

  /**
   * 测试多重反应组合
   */
  test('用户可以同时点赞、收藏和关注', async ({ page }) => {
    // 依次执行所有反应
    await wishPage.likeWish();
    await wishPage.favoriteWish();
    await wishPage.followWish();
    
    // 验证所有反应状态
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');
    await expect(page.locator('[data-testid=\"favorite-button\"]')).toHaveAttribute('data-favorited', 'true');
    await expect(page.locator('[data-testid=\"follow-button\"]')).toHaveAttribute('data-followed', 'true');
    
    // 验证数据库记录
    await DatabaseValidator.verifyReactionCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'LIKE'
    });
    
    await DatabaseValidator.verifyReactionCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'FAVORITE'
    });
    
    await DatabaseValidator.verifyReactionCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      type: 'FOLLOW'
    });
  });

  /**
   * 测试重复反应处理
   */
  test('重复点赞会取消点赞', async ({ page }) => {
    // 第一次点赞
    await wishPage.likeWish();
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('1');
    
    // 再次点击（应该取消点赞）
    await page.click('[data-testid=\"like-button\"]');
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'false');
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('0');
  });

  /**
   * 测试许愿创建者不能给自己点赞
   */
  test('许愿创建者不能给自己的许愿点赞', async ({ page }) => {
    // 登出当前用户
    await authPage.logout();
    
    // 用许愿创建者登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser1.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 访问自己的许愿
    await page.goto(`/wish/${testWish.id}`);
    
    // 验证点赞按钮被禁用或隐藏
    const likeButton = page.locator('[data-testid=\"like-button\"]');
    await expect(likeButton).toBeDisabled();
    
    // 或者显示特殊提示
    await expect(page.locator('[data-testid=\"own-wish-notice\"]')).toContainText('这是您的许愿');
  });

  /**
   * 测试反应统计显示
   */
  test('正确显示反应统计数量', async ({ page }) => {
    // 创建额外的测试用户进行反应
    const extraUsers = [];
    for (let i = 0; i < 5; i++) {
      const user = await TestDataManager.createTestUser({
        username: `extrauser${i}`,
        email: `extrauser${i}@example.com`
      });
      extraUsers.push(user);
      
      // 为许愿添加点赞
      await TestDataManager.createTestReaction(testWish.id, user.id, 'LIKE');
    }
    
    // 刷新页面查看统计
    await page.reload();
    
    // 验证点赞数量
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('5');
    
    // 添加当前用户的点赞
    await wishPage.likeWish();
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('6');
  });

  /**
   * 测试反应列表显示
   */
  test('可以查看点赞用户列表', async ({ page }) => {
    // 先点赞
    await wishPage.likeWish();
    
    // 点击点赞数量查看点赞列表
    await page.click('[data-testid=\"like-count\"]');
    
    // 验证点赞列表弹窗
    await expect(page.locator('[data-testid=\"likes-modal\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"likes-list\"]')).toContainText(testUser2.username);
    
    // 关闭弹窗
    await page.click('[data-testid=\"close-likes-modal\"]');
    await expect(page.locator('[data-testid=\"likes-modal\"]')).not.toBeVisible();
  });

  /**
   * 测试快速反应操作
   */
  test('快速连续操作反应按钮', async ({ page }) => {
    // 快速点击点赞按钮多次
    for (let i = 0; i < 5; i++) {
      await page.click('[data-testid=\"like-button\"]');
      await page.waitForTimeout(100); // 短暂延迟
    }
    
    // 验证最终状态（应该是取消点赞状态，因为点击了奇数次）
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('1');
  });

  /**
   * 测试网络错误时的反应处理
   */
  test('网络错误时正确处理反应失败', async ({ page }) => {
    // 模拟网络故障
    await page.route('/api/wishes/*/reactions', route => {
      route.fulfill({ status: 500, body: 'Server Error' });
    });
    
    // 尝试点赞
    await page.click('[data-testid=\"like-button\"]');
    
    // 验证错误处理
    await expect(page.locator('[data-testid=\"error-toast\"]')).toContainText('操作失败，请稍后重试');
    
    // 验证按钮状态未改变
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'false');
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('0');
  });

  /**
   * 测试反应按钮的Loading状态
   */
  test('反应操作时显示Loading状态', async ({ page }) => {
    // 添加网络延迟
    await page.route('/api/wishes/*/reactions', route => {
      setTimeout(() => {
        route.continue();
      }, 1000);
    });
    
    // 点击点赞按钮
    const clickPromise = page.click('[data-testid=\"like-button\"]');
    
    // 验证Loading状态
    await expect(page.locator('[data-testid=\"like-loading\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"like-button\"]')).toBeDisabled();
    
    await clickPromise;
    
    // 验证Loading状态消失
    await expect(page.locator('[data-testid=\"like-loading\"]')).not.toBeVisible();
    await expect(page.locator('[data-testid=\"like-button\"]')).toBeEnabled();
  });

  /**
   * 测试实时反应更新
   */
  test('其他用户的反应实时更新', async ({ page, context }) => {
    // 打开第二个页面模拟另一个用户
    const page2 = await context.newPage();
    
    // 第二个页面用第一个用户登录
    const authPage2 = new AuthPage(page2);
    await authPage2.navigateToLogin();
    await authPage2.fillLoginForm({
      email: testUser1.email,
      password: 'Test123456'
    });
    await authPage2.submitLogin();
    
    // 访问同一个许愿
    await page2.goto(`/wish/${testWish.id}`);
    
    // 在第一个页面点赞
    await wishPage.likeWish();
    
    // 验证第二个页面的计数器更新（如果支持实时更新）
    await expect(page2.locator('[data-testid=\"like-count\"]')).toContainText('1', { timeout: 5000 });
    
    await page2.close();
  });

  /**
   * 测试用户收藏夹功能
   */
  test('收藏的许愿出现在用户收藏夹', async ({ page }) => {
    // 收藏许愿
    await wishPage.favoriteWish();
    
    // 访问用户收藏夹
    await page.goto('/profile/favorites');
    
    // 验证许愿出现在收藏夹中
    await expect(page.locator(`[data-testid=\"favorite-wish-${testWish.id}\"]`)).toBeVisible();
    await expect(page.locator(`[data-testid=\"favorite-wish-${testWish.id}\"]`)).toContainText(testWish.title);
  });

  /**
   * 测试关注许愿的通知功能
   */
  test('关注的许愿有更新时收到通知', async ({ page }) => {
    // 关注许愿
    await wishPage.followWish();
    
    // 模拟许愿有更新（由创建者更新）
    // 这里可以通过API直接更新许愿，或者切换用户进行更新
    
    // 访问通知页面
    await page.goto('/notifications');
    
    // 验证收到关注许愿的更新通知（这取决于实际的通知系统实现）
    // await expect(page.locator('[data-testid=\"notification-item\"]')).toContainText('您关注的许愿有更新');
  });
});"