import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { WishPage } from '../../utils/page-objects/wish-page';
import { LeaderboardPage } from '../../utils/page-objects/leaderboard-page';
import { TestDataManager } from '../../utils';

/**
 * 核心用户工作流测试套件
 * 测试完整的用户使用流程和核心功能
 */
test.describe('核心用户工作流测试', () => {
  let authPage: AuthPage;
  let wishPage: WishPage;
  let leaderboardPage: LeaderboardPage;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    wishPage = new WishPage(page);
    leaderboardPage = new LeaderboardPage(page);
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试新用户完整注册和首次使用流程
   */
  test('新用户完整入门流程', async ({ page }) => {
    const userData = {
      username: `newuser_${Date.now()}`,
      email: `newuser_${Date.now()}@example.com`,
      password: 'NewUser123456'
    };

    // 1. 用户注册
    await authPage.navigateToRegister();
    await authPage.fillRegistrationForm(userData);
    await authPage.submitRegistration();

    // 验证注册成功并跳转到登录页
    await expect(page).toHaveURL('/login');
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('注册成功');

    // 2. 用户登录
    await authPage.fillLoginForm({
      email: userData.email,
      password: userData.password
    });
    await authPage.submitLogin();

    // 验证登录成功
    await expect(page).toHaveURL('/');
    await expect(page.locator('[data-testid=\"user-menu\"]')).toBeVisible();

    // 3. 浏览现有许愿
    await expect(page.locator('[data-testid=\"wish-list\"]')).toBeVisible();
    
    // 如果有许愿，点击查看详情
    const wishItems = page.locator('[data-testid=\"wish-item\"]');
    const wishCount = await wishItems.count();
    
    if (wishCount > 0) {
      await wishItems.first().click();
      await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
      await expect(page.locator('[data-testid=\"wish-title\"]')).toBeVisible();
      
      // 返回首页
      await page.goto('/');
    }

    // 4. 创建第一个许愿
    await page.click('[data-testid=\"create-wish-button\"]');
    await expect(page).toHaveURL('/new');

    const firstWishData = {
      title: '我的第一个许愿',
      content: '希望能够掌握更多技能，成为更好的自己。这是我在这个平台上的第一个许愿。',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['个人成长', '学习']
    };

    await wishPage.fillWishForm(firstWishData);
    await wishPage.submitWish();

    // 验证许愿创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText(firstWishData.title);

    // 5. 查看个人资料和许愿管理
    await page.click('[data-testid=\"user-menu\"]');
    await page.click('[data-testid=\"profile-link\"]');
    
    await expect(page).toHaveURL('/profile');
    await expect(page.locator('[data-testid=\"user-wishes\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"wish-item\"]')).toContainText(firstWishData.title);

    // 6. 探索排行榜
    await page.click('[data-testid=\"nav-leaderboard\"]');
    await expect(page).toHaveURL('/leaderboard');
    await expect(page.locator('[data-testid=\"leaderboard-list\"]')).toBeVisible();

    console.log('✅ 新用户完整入门流程测试通过');
  });

  /**
   * 测试活跃用户的日常使用流程
   */
  test('活跃用户日常使用流程', async ({ page }) => {
    // 创建活跃用户和一些现有数据
    const activeUser = await TestDataManager.createTestUser({
      username: 'activeuser',
      email: 'active@example.com'
    });

    // 为用户创建一些历史许愿
    const existingWishes = await TestDataManager.createMultipleTestWishes(activeUser.id, [
      {
        title: '学习新技术',
        content: '掌握最新的技术栈',
        tags: ['技术学习'],
        reactions: 5,
        comments: 2
      },
      {
        title: '健身计划',
        content: '每周运动3次',
        tags: ['健康生活'],
        reactions: 3,
        comments: 1
      },
      {
        title: '阅读计划',
        content: '每月读2本书',
        tags: ['个人成长'],
        reactions: 8,
        comments: 3
      }
    ]);

    // 用户登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: activeUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();

    // 1. 查看和管理现有许愿
    await page.goto('/profile');
    await expect(page.locator('[data-testid=\"wish-item\"]')).toHaveCount(3);

    // 更新一个许愿的状态
    await page.locator('[data-testid=\"wish-item\"]').first().click();
    await page.click('[data-testid=\"status-menu\"]');
    await page.click('[data-testid=\"mark-realized\"]');
    await page.click('[data-testid=\"confirm-button\"]');

    // 验证状态更新
    await expect(page.locator('[data-testid=\"wish-status\"]')).toContainText('已实现');

    // 2. 创建新的许愿
    await page.goto('/new');
    
    const newWishData = {
      title: '提升工作效率',
      content: '学习时间管理技巧，提高工作和学习效率',
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['职业发展', '个人成长']
    };

    await wishPage.fillWishForm(newWishData);
    await wishPage.submitWish();

    // 3. 与他人的许愿互动
    await page.goto('/');
    
    // 寻找其他用户的许愿进行互动（如果有的话）
    const otherWishes = page.locator('[data-testid=\"wish-item\"]:not([data-user-id=\"' + activeUser.id + '\"])');
    const otherWishCount = await otherWishes.count();
    
    if (otherWishCount > 0) {
      await otherWishes.first().click();
      
      // 点赞
      await page.click('[data-testid=\"like-button\"]');
      await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');
      
      // 发表评论
      await page.fill('[data-testid=\"comment-input\"]', '很棒的目标！我也有类似的想法，一起加油！');
      await page.click('[data-testid=\"submit-comment-button\"]');
      
      await expect(page.locator('[data-testid=\"comment-item\"]').last()).toContainText('很棒的目标');
    }

    // 4. 查看排行榜和发现新内容
    await page.goto('/leaderboard');
    await expect(page.locator('[data-testid=\"leaderboard-list\"]')).toBeVisible();
    
    // 切换排行榜类型
    await page.click('[data-testid=\"sort-by-recent\"]');
    await expect(page.locator('[data-testid=\"leaderboard-list\"]')).toBeVisible();

    // 5. 使用搜索功能
    await page.goto('/');
    await page.fill('[data-testid=\"search-input\"]', '学习');
    await page.click('[data-testid=\"search-button\"]');
    
    await expect(page.locator('[data-testid=\"search-results\"]')).toBeVisible();

    console.log('✅ 活跃用户日常使用流程测试通过');
  });

  /**
   * 测试用户完整的许愿生命周期管理
   */
  test('许愿完整生命周期管理', async ({ page }) => {
    const user = await TestDataManager.createTestUser({
      username: 'lifecycleuser',
      email: 'lifecycle@example.com'
    });

    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: user.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();

    // 1. 创建许愿
    const wishData = {
      title: '完成一个开源项目',
      content: '创建并维护一个有用的开源项目，帮助其他开发者',
      deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['技术学习', '开源贡献']
    };

    await wishPage.navigateToCreateWish();
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    const wishUrl = page.url();
    const wishId = wishUrl.split('/').pop();

    // 验证创建成功
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText(wishData.title);
    await expect(page.locator('[data-testid=\"wish-status\"]')).toContainText('进行中');

    // 2. 编辑和更新许愿
    await page.click('[data-testid=\"edit-wish-button\"]');
    
    const updatedContent = wishData.content + ' 这个项目将专注于提高开发效率的工具。';
    await page.fill('[data-testid=\"content-input\"]', updatedContent);
    await page.click('[data-testid=\"submit-button\"]');

    // 验证更新成功
    await expect(page.locator('[data-testid=\"wish-content\"]')).toContainText('提高开发效率');

    // 3. 延期许愿
    await page.click('[data-testid=\"extend-deadline-button\"]');
    
    const newDeadline = new Date(Date.now() + 120 * 24 * 60 * 60 * 1000);
    const formattedDate = newDeadline.toISOString().split('T')[0];
    
    await page.fill('[data-testid=\"new-deadline-input\"]', formattedDate);
    await page.fill('[data-testid=\"extend-reason-input\"]', '需要更多时间来完善项目功能');
    await page.click('[data-testid=\"confirm-extend\"]');

    // 4. 添加进度更新
    await page.click('[data-testid=\"add-progress-button\"]');
    await page.fill('[data-testid=\"progress-content\"]', '已完成项目基础架构搭建，开始核心功能开发');
    await page.click('[data-testid=\"submit-progress\"]');

    await expect(page.locator('[data-testid=\"progress-item\"]').first()).toContainText('基础架构搭建');

    // 5. 最终标记为已实现
    await page.click('[data-testid=\"status-menu\"]');
    await page.click('[data-testid=\"mark-realized\"]');
    await page.fill('[data-testid=\"realization-notes\"]', '项目已成功发布到GitHub，获得了不错的反响！');
    await page.click('[data-testid=\"confirm-button\"]');

    // 验证状态变更
    await expect(page.locator('[data-testid=\"wish-status\"]')).toContainText('已实现');
    await expect(page.locator('[data-testid=\"realization-badge\"]')).toBeVisible();

    // 6. 查看许愿历史和统计
    await page.click('[data-testid=\"wish-history-button\"]');
    await expect(page.locator('[data-testid=\"history-modal\"]')).toBeVisible();
    
    // 验证历史记录包含所有重要事件
    await expect(page.locator('[data-testid=\"history-item\"]')).toContainText('创建许愿');
    await expect(page.locator('[data-testid=\"history-item\"]')).toContainText('编辑许愿');
    await expect(page.locator('[data-testid=\"history-item\"]')).toContainText('延期许愿');
    await expect(page.locator('[data-testid=\"history-item\"]')).toContainText('标记为已实现');

    console.log('✅ 许愿完整生命周期管理测试通过');
  });

  /**
   * 测试用户社交功能完整流程
   */
  test('用户社交功能完整流程', async ({ page, context }) => {
    // 创建两个用户进行社交互动测试
    const user1 = await TestDataManager.createTestUser({
      username: 'socialuser1',
      email: 'social1@example.com'
    });

    const user2 = await TestDataManager.createTestUser({
      username: 'socialuser2',
      email: 'social2@example.com'
    });

    // 用户1创建一些许愿
    const wishes = await TestDataManager.createMultipleTestWishes(user1.id, [
      {
        title: '学习音乐制作',
        content: '希望能制作出自己的音乐作品',
        tags: ['音乐', '创作']
      },
      {
        title: '环游世界',
        content: '计划在5年内游览20个国家',
        tags: ['旅行', '探索']
      }
    ]);

    // 用户2登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: user2.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();

    // 1. 浏览和发现其他用户的许愿
    await page.goto('/');
    await expect(page.locator('[data-testid=\"wish-list\"]')).toBeVisible();

    // 点击用户1的许愿
    await page.locator(`[data-testid=\"wish-item\"][data-user=\"${user1.username}\"]`).first().click();

    // 2. 进行社交互动
    // 点赞
    await page.click('[data-testid=\"like-button\"]');
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');

    // 收藏
    await page.click('[data-testid=\"favorite-button\"]');
    await expect(page.locator('[data-testid=\"favorite-button\"]')).toHaveAttribute('data-favorited', 'true');

    // 关注许愿
    await page.click('[data-testid=\"follow-button\"]');
    await expect(page.locator('[data-testid=\"follow-button\"]')).toHaveAttribute('data-followed', 'true');

    // 3. 发表详细评论
    const commentContent = '这个目标很有意思！我也对音乐制作很感兴趣，之前学过一些基础知识。如果你需要任何建议或想交流经验，随时联系我！';
    await page.fill('[data-testid=\"comment-input\"]', commentContent);
    await page.click('[data-testid=\"submit-comment-button\"]');

    await expect(page.locator('[data-testid=\"comment-item\"]').last()).toContainText(commentContent);

    // 4. 关注用户
    await page.click('[data-testid=\"follow-user-button\"]');
    await expect(page.locator('[data-testid=\"follow-user-button\"]')).toContainText('已关注');

    // 5. 查看自己的社交活动
    await page.goto('/profile/activities');
    await expect(page.locator('[data-testid=\"activity-list\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"activity-item\"]')).toContainText('点赞了许愿');
    await expect(page.locator('[data-testid=\"activity-item\"]')).toContainText('收藏了许愿');
    await expect(page.locator('[data-testid=\"activity-item\"]')).toContainText('评论了许愿');

    // 6. 查看收藏夹
    await page.goto('/profile/favorites');
    await expect(page.locator('[data-testid=\"favorite-list\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"favorite-item\"]')).toContainText('学习音乐制作');

    // 7. 查看关注的用户和许愿
    await page.goto('/profile/following');
    await expect(page.locator('[data-testid=\"following-users\"]')).toContainText(user1.username);
    await expect(page.locator('[data-testid=\"following-wishes\"]')).toContainText('学习音乐制作');

    // 8. 创建相关的许愿作为回应
    await page.goto('/new');
    
    const responseWishData = {
      title: '组建音乐制作小组',
      content: `受到 @${user1.username} 的启发，希望能组建一个音乐制作兴趣小组，大家一起学习和创作！`,
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['音乐', '协作', '社群']
    };

    await wishPage.fillWishForm(responseWishData);
    await wishPage.submitWish();

    // 验证提及功能
    await expect(page.locator('[data-testid=\"mention-link\"]')).toContainText(`@${user1.username}`);

    console.log('✅ 用户社交功能完整流程测试通过');
  });

  /**
   * 测试用户数据分析和个人统计
   */
  test('用户数据分析和个人统计', async ({ page }) => {
    const user = await TestDataManager.createTestUser({
      username: 'analyticsuser',
      email: 'analytics@example.com'
    });

    // 创建丰富的测试数据
    const wishes = await TestDataManager.createMultipleTestWishes(user.id, [
      {
        title: '完成马拉松',
        content: '训练并完成人生第一个马拉松',
        tags: ['运动', '挑战'],
        reactions: 15,
        comments: 8
      },
      {
        title: '学会弹吉他',
        content: '学会弹奏10首歌曲',
        tags: ['音乐', '技能'],
        reactions: 12,
        comments: 5
      },
      {
        title: '读完50本书',
        content: '今年读完50本不同类型的书籍',
        tags: ['阅读', '成长'],
        reactions: 20,
        comments: 12
      }
    ]);

    // 标记一个许愿为已实现
    // 这里需要通过直接数据库操作来设置状态，因为页面操作比较复杂

    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: user.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();

    // 1. 查看个人统计页面
    await page.goto('/profile/statistics');
    await expect(page.locator('[data-testid=\"stats-overview\"]')).toBeVisible();

    // 验证基本统计数据
    await expect(page.locator('[data-testid=\"total-wishes\"]')).toContainText('3');
    await expect(page.locator('[data-testid=\"total-likes-received\"]')).toContainText('47'); // 15+12+20
    await expect(page.locator('[data-testid=\"total-comments-received\"]')).toContainText('25'); // 8+5+12

    // 2. 查看许愿分类统计
    await expect(page.locator('[data-testid=\"category-chart\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"tag-statistics\"]')).toBeVisible();

    // 3. 查看时间趋势
    await expect(page.locator('[data-testid=\"activity-timeline\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"progress-chart\"]')).toBeVisible();

    // 4. 查看社交影响力
    await expect(page.locator('[data-testid=\"influence-score\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"engagement-rate\"]')).toBeVisible();

    // 5. 导出个人数据
    await page.click('[data-testid=\"export-data-button\"]');
    await expect(page.locator('[data-testid=\"export-options\"]')).toBeVisible();
    
    await page.click('[data-testid=\"export-json\"]');
    
    // 等待下载开始（这里需要配置下载处理）
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid=\"confirm-export\"]');
    const download = await downloadPromise;
    
    expect(download.suggestedFilename()).toContain('user-data');
    expect(download.suggestedFilename()).toContain('.json');

    console.log('✅ 用户数据分析和个人统计测试通过');
  });
});"