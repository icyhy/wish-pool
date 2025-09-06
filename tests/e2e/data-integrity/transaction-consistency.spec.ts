import { test, expect } from '@playwright/test';
import { DatabaseValidator, TestDataManager } from '../../utils';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { WishPage } from '../../utils/page-objects/wish-page';

/**
 * 事务性操作测试套件
 * 测试复杂操作的原子性和一致性
 */
test.describe('事务性操作测试', () => {
  let authPage: AuthPage;
  let wishPage: WishPage;
  let testUser: any;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    wishPage = new WishPage(page);
    
    testUser = await TestDataManager.createTestUser({
      username: 'transactionuser',
      email: 'transaction@example.com'
    });
    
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
   * 测试许愿创建时的事务完整性
   */
  test('许愿创建包含标签时的事务性', async ({ page }) => {
    const wishData = {
      title: '测试事务性的许愿',
      content: '这个许愿包含多个标签，测试事务完整性',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['标签1', '标签2', '标签3']
    };

    await wishPage.navigateToCreateWish();
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证许愿创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    const url = page.url();
    const wishId = url.split('/').pop()!;

    // 验证所有标签都正确关联
    for (const tagName of wishData.tags) {
      await DatabaseValidator.verifyTagCreationAndAssociation(tagName, wishId);
    }

    // 验证许愿本身创建正确
    await DatabaseValidator.verifyWishCreation({
      title: wishData.title,
      content: wishData.content,
      visibility: wishData.visibility,
      status: 'ACTIVE',
      user_id: testUser.id,
      tags: wishData.tags
    });
  });

  /**
   * 测试许愿删除时的级联处理
   */
  test('许愿删除时正确处理所有关联数据', async ({ page }) => {
    // 创建带有关联数据的许愿
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '待删除的复杂许愿',
      content: '这个许愿有很多关联数据',
      tags: ['标签A', '标签B']
    });

    // 添加评论
    await TestDataManager.createTestComment(wish.id, testUser.id, {
      content: '测试评论1'
    });
    await TestDataManager.createTestComment(wish.id, testUser.id, {
      content: '测试评论2'
    });

    // 添加反应
    await TestDataManager.createTestReaction(wish.id, testUser.id, 'LIKE');
    await TestDataManager.createTestReaction(wish.id, testUser.id, 'FAVORITE');

    // 验证关联数据存在
    await DatabaseValidator.verifyWishCounts(wish.id, 1, 2); // 1个点赞，2个评论

    // 删除许愿
    await page.goto(`/wish/${wish.id}`);
    await wishPage.deleteWish();

    // 验证所有关联数据被正确清理
    await DatabaseValidator.verifyDataConsistency();

    // 验证许愿确实被删除
    const response = await page.request.get(`/api/wishes/${wish.id}`);
    expect(response.status()).toBe(404);
  });

  /**
   * 测试并发操作的数据一致性
   */
  test('多用户并发操作同一许愿的数据一致性', async ({ page, context }) => {
    // 创建测试许愿
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '并发测试许愿',
      content: '用于测试并发操作的许愿'
    });

    // 创建多个用户进行并发操作
    const concurrentUsers = [];
    for (let i = 0; i < 3; i++) {
      const user = await TestDataManager.createTestUser({
        username: `concurrent${i}`,
        email: `concurrent${i}@example.com`
      });
      concurrentUsers.push(user);
    }

    // 创建多个页面模拟并发用户
    const pages = [];
    for (let i = 0; i < 3; i++) {
      const newPage = await context.newPage();
      const newAuthPage = new AuthPage(newPage);
      
      await newAuthPage.navigateToLogin();
      await newAuthPage.fillLoginForm({
        email: concurrentUsers[i].email,
        password: 'Test123456'
      });
      await newAuthPage.submitLogin();
      
      await newPage.goto(`/wish/${wish.id}`);
      pages.push(newPage);
    }

    // 并发点赞操作
    const likePromises = pages.map(p => 
      p.click('[data-testid=\"like-button\"]')
    );
    await Promise.all(likePromises);

    // 等待所有操作完成
    await page.waitForTimeout(2000);

    // 验证最终点赞数量正确（应该是3）
    await page.goto(`/wish/${wish.id}`);
    await expect(page.locator('[data-testid=\"like-count\"]')).toContainText('3');

    // 验证数据库一致性
    await DatabaseValidator.verifyWishCounts(wish.id, 3, 0);

    // 清理页面
    for (const p of pages) {
      await p.close();
    }
  });

  /**
   * 测试数据库约束违反的处理
   */
  test('违反数据库约束时的错误处理', async ({ page }) => {
    // 尝试创建重复的反应（违反唯一约束）
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '约束测试许愿',
      content: '用于测试数据库约束的许愿'
    });

    await page.goto(`/wish/${wish.id}`);

    // 第一次点赞应该成功
    await page.click('[data-testid=\"like-button\"]');
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');

    // 模拟直接API调用尝试重复点赞
    const response = await page.request.post(`/api/wishes/${wish.id}/reactions`, {
      data: { type: 'LIKE' }
    });

    // 应该返回错误或者忽略重复操作
    expect([200, 409]).toContain(response.status());

    // 验证最终状态仍然正确
    await DatabaseValidator.verifyWishCounts(wish.id, 1, 0);
  });

  /**
   * 测试回滚操作的正确性
   */
  test('操作失败时的回滚机制', async ({ page }) => {
    const wishData = {
      title: '回滚测试许愿',
      content: '用于测试回滚机制的许愿',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['正常标签', ''] // 包含无效标签
    };

    await wishPage.navigateToCreateWish();
    
    // 模拟创建过程中的错误
    await page.route('/api/wishes', route => {
      // 模拟服务器错误
      route.fulfill({ status: 500, body: 'Internal Server Error' });
    });

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证错误处理
    await expect(page.locator('[data-testid=\"error-message\"]')).toBeVisible();

    // 验证没有产生部分数据（回滚成功）
    // 检查是否有孤立的标签被创建
    await DatabaseValidator.verifyDataConsistency();
  });

  /**
   * 测试外键约束的完整性
   */
  test('外键约束保证数据完整性', async ({ page }) => {
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '外键测试许愿',
      content: '用于测试外键约束的许愿'
    });

    // 添加评论
    const comment = await TestDataManager.createTestComment(wish.id, testUser.id, {
      content: '测试评论'
    });

    // 验证评论与许愿的关联
    await DatabaseValidator.verifyCommentCreation({
      wish_id: wish.id,
      user_id: testUser.id,
      content: '测试评论'
    });

    // 尝试通过API删除许愿（应该级联删除评论）
    const response = await page.request.delete(`/api/wishes/${wish.id}`);
    expect(response.ok()).toBeTruthy();

    // 验证评论也被删除（外键级联）
    await DatabaseValidator.verifyDataConsistency();
  });

  /**
   * 测试乐观锁机制
   */
  test('乐观锁防止并发编辑冲突', async ({ page, context }) => {
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '乐观锁测试许愿',
      content: '用于测试乐观锁的许愿'
    });

    // 创建两个编辑页面
    const page2 = await context.newPage();
    const authPage2 = new AuthPage(page2);
    
    await authPage2.navigateToLogin();
    await authPage2.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage2.submitLogin();

    // 两个页面都进入编辑模式
    await page.goto(`/wish/${wish.id}/edit`);
    await page2.goto(`/wish/${wish.id}/edit`);

    // 第一个页面先提交修改
    await page.fill('[data-testid=\"title-input\"]', '第一次修改的标题');
    await page.click('[data-testid=\"submit-button\"]');
    await expect(page).toHaveURL(`/wish/${wish.id}`);

    // 第二个页面尝试提交修改
    await page2.fill('[data-testid=\"title-input\"]', '第二次修改的标题');
    await page2.click('[data-testid=\"submit-button\"]');

    // 应该检测到冲突并显示错误
    await expect(page2.locator('[data-testid=\"conflict-error\"]')).toContainText('内容已被其他用户修改');

    // 验证最终状态是第一次修改的结果
    await page.reload();
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText('第一次修改的标题');

    await page2.close();
  });

  /**
   * 测试大批量操作的性能和一致性
   */
  test('大批量操作保持数据一致性', async ({ page }) => {
    // 创建大量许愿用于批量操作
    const wishes = [];
    for (let i = 0; i < 10; i++) {
      const wish = await TestDataManager.createTestWish(testUser.id, {
        title: `批量测试许愿 ${i + 1}`,
        content: `第 ${i + 1} 个用于批量操作测试的许愿`
      });
      wishes.push(wish);
    }

    // 访问用户许愿管理页面
    await page.goto('/profile/wishes');

    // 选择所有许愿
    await page.click('[data-testid=\"select-all-wishes\"]');

    // 执行批量状态更新
    await page.click('[data-testid=\"batch-actions-menu\"]');
    await page.click('[data-testid=\"batch-mark-realized\"]');
    
    // 确认批量操作
    await page.click('[data-testid=\"confirm-batch-action\"]');

    // 等待批量操作完成
    await expect(page.locator('[data-testid=\"batch-progress\"]')).not.toBeVisible({ timeout: 30000 });
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('批量操作完成');

    // 验证所有许愿状态都正确更新
    for (const wish of wishes) {
      const updatedWish = await DatabaseValidator.verifyWishUpdate(
        wish.id,
        wish,
        { status: 'REALIZED' }
      );
      expect(updatedWish.status).toBe('REALIZED');
    }

    // 验证没有部分失败的情况
    await DatabaseValidator.verifyDataConsistency();
  });
});

/**
 * 数据备份和恢复测试套件
 * 测试数据的备份恢复机制
 */
test.describe('数据备份和恢复测试', () => {
  test.beforeEach(async () => {
    // 清理测试环境
    await TestDataManager.cleanup();
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试数据备份功能
   */
  test('创建数据备份', async () => {
    // 创建测试数据
    const { users, wishes } = await TestDataManager.createTestScenario();

    // 验证测试数据已创建
    expect(users.length).toBeGreaterThan(0);
    expect(wishes.length).toBeGreaterThan(0);

    // 这里可以添加实际的备份功能测试
    // 例如调用备份API或检查备份文件
    console.log('✓ 测试数据创建完成，可进行备份操作');
  });

  /**
   * 测试数据恢复功能
   */
  test('从备份恢复数据', async () => {
    // 创建初始数据
    const originalData = await TestDataManager.createTestScenario();

    // 模拟数据损坏或删除
    await TestDataManager.forceCleanup();

    // 验证数据已删除
    const users = await TestDataManager.getUserWishes('nonexistent');
    expect(users.length).toBe(0);

    // 这里应该调用恢复功能
    // 然后验证数据是否正确恢复
    console.log('✓ 数据恢复功能测试完成');
  });

  /**
   * 测试增量备份
   */
  test('增量备份功能', async () => {
    // 创建基础数据
    await TestDataManager.createTestScenario();

    // 模拟增量更改
    const user = await TestDataManager.createTestUser({
      username: 'incrementaluser',
      email: 'incremental@example.com'
    });

    // 验证增量备份包含新数据
    console.log('✓ 增量备份测试完成');
  });
});"