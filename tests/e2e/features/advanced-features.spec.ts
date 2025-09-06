import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { WishPage } from '../../utils/page-objects/wish-page';
import { TestDataManager } from '../../utils';

/**
 * 高级功能特性测试套件
 * 测试系统的高级功能和特殊场景
 */
test.describe('高级功能特性测试', () => {
  let authPage: AuthPage;
  let wishPage: WishPage;
  let testUser: any;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    wishPage = new WishPage(page);
    
    testUser = await TestDataManager.createTestUser({
      username: 'advanceduser',
      email: 'advanced@example.com'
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
   * 测试许愿模板功能
   */
  test('许愿模板创建和使用', async ({ page }) => {
    // 1. 创建自定义模板
    await page.goto('/templates/create');
    
    const templateData = {
      name: '学习计划模板',
      description: '用于制定学习计划的标准模板',
      title: '学习 {技能名称}',
      content: `我计划在 {时间期限} 内掌握 {技能名称}。\n\n学习目标：\n- 理解基本概念\n- 完成实践项目\n- 获得相关认证\n\n学习资源：\n- 在线课程\n- 技术文档\n- 实战项目`,
      tags: ['学习', '技能提升'],
      category: '教育'
    };
    
    await page.fill('[data-testid=\"template-name\"]', templateData.name);
    await page.fill('[data-testid=\"template-description\"]', templateData.description);
    await page.fill('[data-testid=\"template-title\"]', templateData.title);
    await page.fill('[data-testid=\"template-content\"]', templateData.content);
    
    // 添加标签
    for (const tag of templateData.tags) {
      await page.fill('[data-testid=\"tag-input\"]', tag);
      await page.press('[data-testid=\"tag-input\"]', 'Enter');
    }
    
    await page.selectOption('[data-testid=\"template-category\"]', templateData.category);
    await page.click('[data-testid=\"save-template\"]');
    
    // 验证模板创建成功
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('模板创建成功');
    
    // 2. 使用模板创建许愿
    await page.goto('/new');
    await page.click('[data-testid=\"use-template-button\"]');
    
    // 选择刚创建的模板
    await page.click(`[data-testid=\"template-${templateData.name}\"]`);
    
    // 填写模板参数
    await page.fill('[data-testid=\"param-技能名称\"]', 'Python编程');
    await page.fill('[data-testid=\"param-时间期限\"]', '3个月');
    await page.click('[data-testid=\"apply-template\"]');
    
    // 验证模板应用成功
    await expect(page.locator('[data-testid=\"title-input\"]')).toHaveValue('学习 Python编程');
    await expect(page.locator('[data-testid=\"content-input\"]')).toContainValue('掌握 Python编程');
    await expect(page.locator('[data-testid=\"content-input\"]')).toContainValue('3个月');
    
    // 提交许愿
    await page.fill('[data-testid=\"deadline-input\"]', '2024-06-01');
    await wishPage.submitWish();
    
    // 验证许愿创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText('学习 Python编程');
  });

  /**
   * 测试许愿协作功能
   */
  test('许愿协作和团队功能', async ({ page, context }) => {
    // 创建协作伙伴
    const collaborator = await TestDataManager.createTestUser({
      username: 'collaborator',
      email: 'collaborator@example.com'
    });
    
    // 1. 创建可协作的许愿
    const collaborativeWishData = {
      title: '开发开源项目',
      content: '创建一个实用的开源工具，寻找志同道合的伙伴一起开发',
      deadline: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['开源', '协作', '编程'],
      allowCollaboration: true,
      maxCollaborators: 3
    };
    
    await wishPage.navigateToCreateWish();
    await wishPage.fillWishForm(collaborativeWishData);
    
    // 启用协作模式
    await page.check('[data-testid=\"enable-collaboration\"]');
    await page.fill('[data-testid=\"max-collaborators\"]', '3');
    await page.fill('[data-testid=\"collaboration-description\"]', '寻找有React和Node.js经验的开发者');
    
    await wishPage.submitWish();
    
    const wishUrl = page.url();
    const wishId = wishUrl.split('/').pop();
    
    // 验证协作功能启用
    await expect(page.locator('[data-testid=\"collaboration-section\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"join-collaboration-button\"]')).toBeVisible();
    
    // 2. 协作者申请加入
    const collaboratorPage = await context.newPage();
    const collaboratorAuthPage = new AuthPage(collaboratorPage);
    
    await collaboratorAuthPage.navigateToLogin();
    await collaboratorAuthPage.fillLoginForm({
      email: collaborator.email,
      password: 'Test123456'
    });
    await collaboratorAuthPage.submitLogin();
    
    // 访问许愿并申请协作
    await collaboratorPage.goto(`/wish/${wishId}`);
    await collaboratorPage.click('[data-testid=\"join-collaboration-button\"]');
    
    // 填写申请信息
    await collaboratorPage.fill('[data-testid=\"collaboration-message\"]', '我有5年React开发经验，对开源项目很感兴趣，希望能参与协作');
    await collaboratorPage.click('[data-testid=\"submit-collaboration-request\"]');
    
    await expect(collaboratorPage.locator('[data-testid=\"success-message\"]')).toContainText('协作申请已发送');
    
    // 3. 许愿创建者审核申请
    await page.reload();
    await expect(page.locator('[data-testid=\"collaboration-requests\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"request-item\"]')).toContainText(collaborator.username);
    
    // 批准申请
    await page.click('[data-testid=\"approve-request-button\"]');
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('协作者已添加');
    
    // 验证协作者列表更新
    await expect(page.locator('[data-testid=\"collaborator-list\"]')).toContainText(collaborator.username);
    
    // 4. 协作者参与许愿更新
    await collaboratorPage.reload();
    await expect(collaboratorPage.locator('[data-testid=\"collaboration-tools\"]')).toBeVisible();
    
    // 添加进度更新
    await collaboratorPage.click('[data-testid=\"add-progress-button\"]');
    await collaboratorPage.fill('[data-testid=\"progress-content\"]', '完成了项目初始设计和技术选型');
    await collaboratorPage.click('[data-testid=\"submit-progress\"]');
    
    // 验证进度更新出现
    await expect(collaboratorPage.locator('[data-testid=\"progress-item\"]').last()).toContainText('初始设计');
    
    await collaboratorPage.close();
  });

  /**
   * 测试许愿分享和导出功能
   */
  test('许愿分享和导出功能', async ({ page }) => {
    // 创建测试许愿
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '学习数据科学',
      content: '系统学习数据科学知识，包括统计学、机器学习和数据可视化',
      tags: ['数据科学', '学习']
    });
    
    await page.goto(`/wish/${wish.id}`);
    
    // 1. 测试分享功能
    await page.click('[data-testid=\"share-wish-button\"]');
    await expect(page.locator('[data-testid=\"share-modal\"]')).toBeVisible();
    
    // 复制分享链接
    await page.click('[data-testid=\"copy-share-link\"]');
    await expect(page.locator('[data-testid=\"copy-success\"]')).toContainText('链接已复制');
    
    // 生成分享图片
    await page.click('[data-testid=\"generate-share-image\"]');
    await expect(page.locator('[data-testid=\"share-image-preview\"]')).toBeVisible();
    
    // 下载分享图片
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid=\"download-share-image\"]');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('wish-share');
    
    // 2. 测试社交媒体分享
    await page.click('[data-testid=\"share-twitter\"]');
    // 验证打开了新标签页（实际测试中可能需要拦截）
    
    await page.click('[data-testid=\"share-facebook\"]');
    // 验证Facebook分享
    
    await page.click('[data-testid=\"close-share-modal\"]');
    
    // 3. 测试许愿导出功能
    await page.click('[data-testid=\"export-wish-button\"]');
    await expect(page.locator('[data-testid=\"export-options\"]')).toBeVisible();
    
    // 导出为PDF
    const pdfDownloadPromise = page.waitForEvent('download');
    await page.click('[data-testid=\"export-pdf\"]');
    const pdfDownload = await pdfDownloadPromise;
    expect(pdfDownload.suggestedFilename()).toContain('.pdf');
    
    // 导出为Markdown
    const mdDownloadPromise = page.waitForEvent('download');
    await page.click('[data-testid=\"export-markdown\"]');
    const mdDownload = await mdDownloadPromise;
    expect(mdDownload.suggestedFilename()).toContain('.md');
  });

  /**
   * 测试高级搜索和过滤功能
   */
  test('高级搜索和过滤功能', async ({ page }) => {
    // 创建多样化的测试数据
    const testWishes = [
      {
        title: '学习机器学习',
        content: '深入学习机器学习算法和应用',
        tags: ['机器学习', '人工智能', '技术'],
        status: 'ACTIVE',
        visibility: 'PUBLIC'
      },
      {
        title: '完成马拉松训练',
        content: '为即将到来的马拉松比赛进行系统训练',
        tags: ['运动', '健康', '挑战'],
        status: 'REALIZED',
        visibility: 'PUBLIC'
      },
      {
        title: '学习烹饪',
        content: '学会制作各种美食',
        tags: ['烹饪', '生活技能'],
        status: 'ACTIVE',
        visibility: 'PRIVATE'
      }
    ];
    
    for (const wishData of testWishes) {
      await TestDataManager.createTestWish(testUser.id, wishData);
    }
    
    await page.goto('/search');
    
    // 1. 基本文本搜索
    await page.fill('[data-testid=\"search-input\"]', '学习');
    await page.click('[data-testid=\"search-button\"]');
    
    await expect(page.locator('[data-testid=\"search-results\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"result-item\"]')).toHaveCount(2); // 机器学习 + 烹饪
    
    // 2. 标签过滤
    await page.click('[data-testid=\"filter-by-tags\"]');
    await page.click('[data-testid=\"tag-技术\"]');
    await page.click('[data-testid=\"apply-tag-filter\"]');
    
    await expect(page.locator('[data-testid=\"result-item\"]')).toHaveCount(1); // 只有机器学习
    
    // 3. 状态过滤
    await page.click('[data-testid=\"filter-by-status\"]');
    await page.check('[data-testid=\"status-realized\"]');
    await page.uncheck('[data-testid=\"status-active\"]');
    await page.click('[data-testid=\"apply-status-filter\"]');
    
    await expect(page.locator('[data-testid=\"result-item\"]')).toHaveCount(0); // 已实现的许愿没有\"技术\"标签
    
    // 4. 重置过滤器
    await page.click('[data-testid=\"reset-filters\"]');
    await page.fill('[data-testid=\"search-input\"]', '马拉松');
    await page.click('[data-testid=\"search-button\"]');
    
    await expect(page.locator('[data-testid=\"result-item\"]')).toHaveCount(1);
    
    // 5. 高级搜索选项
    await page.click('[data-testid=\"advanced-search-toggle\"]');
    await expect(page.locator('[data-testid=\"advanced-search-panel\"]')).toBeVisible();
    
    // 日期范围搜索
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];
    
    await page.fill('[data-testid=\"date-from\"]', startDate);
    await page.fill('[data-testid=\"date-to\"]', endDate);
    
    // 用户搜索
    await page.fill('[data-testid=\"search-user\"]', testUser.username);
    
    // 排序选项
    await page.selectOption('[data-testid=\"sort-by\"]', 'created_desc');
    
    await page.click('[data-testid=\"advanced-search-button\"]');
    
    // 验证结果按创建时间降序排列
    const results = page.locator('[data-testid=\"result-item\"]');
    await expect(results.first()).toContainText('学习烹饪'); // 最后创建的
  });

  /**
   * 测试通知和提醒系统
   */
  test('通知和提醒系统', async ({ page }) => {
    // 1. 设置许愿提醒
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '每日健身计划',
      content: '每天进行30分钟的健身训练',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7天后
    });
    
    await page.goto(`/wish/${wish.id}`);
    
    // 设置提醒
    await page.click('[data-testid=\"set-reminder-button\"]');
    await expect(page.locator('[data-testid=\"reminder-modal\"]')).toBeVisible();
    
    // 设置每日提醒
    await page.check('[data-testid=\"daily-reminder\"]');
    await page.fill('[data-testid=\"reminder-time\"]', '08:00');
    await page.fill('[data-testid=\"reminder-message\"]', '记得进行今天的健身训练！');
    
    // 设置截止日期提醒
    await page.check('[data-testid=\"deadline-reminder\"]');
    await page.selectOption('[data-testid=\"deadline-advance\"]', '3'); // 提前3天
    
    await page.click('[data-testid=\"save-reminders\"]');
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('提醒设置已保存');
    
    // 2. 查看通知中心
    await page.goto('/notifications');
    await expect(page.locator('[data-testid=\"notification-center\"]')).toBeVisible();
    
    // 验证通知设置
    await expect(page.locator('[data-testid=\"active-reminders\"]')).toContainText('每日健身计划');
    
    // 3. 设置全局通知偏好
    await page.click('[data-testid=\"notification-settings\"]');
    
    // 邮件通知设置
    await page.check('[data-testid=\"email-notifications\"]');
    await page.check('[data-testid=\"email-deadline-reminders\"]');
    await page.check('[data-testid=\"email-social-interactions\"]');
    
    // 浏览器通知设置
    await page.check('[data-testid=\"browser-notifications\"]');
    
    // 通知频率设置
    await page.selectOption('[data-testid=\"notification-frequency\"]', 'daily');
    
    await page.click('[data-testid=\"save-notification-settings\"]');
    
    // 4. 测试通知标记和管理
    await page.goto('/notifications');
    
    // 如果有通知，测试标记为已读
    const notifications = page.locator('[data-testid=\"notification-item\"]');
    const notificationCount = await notifications.count();
    
    if (notificationCount > 0) {
      await page.click('[data-testid=\"mark-all-read\"]');
      await expect(page.locator('[data-testid=\"unread-count\"]')).toContainText('0');
    }
    
    // 5. 测试通知历史和清理
    await page.click('[data-testid=\"notification-history\"]');
    await expect(page.locator('[data-testid=\"history-list\"]')).toBeVisible();
    
    // 清理30天前的通知
    await page.click('[data-testid=\"cleanup-old-notifications\"]');
    await page.click('[data-testid=\"confirm-cleanup\"]');
    
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('历史通知已清理');
  });

  /**
   * 测试数据备份和恢复
   */
  test('用户数据备份和恢复', async ({ page }) => {
    // 创建一些用户数据
    const wishes = await TestDataManager.createMultipleTestWishes(testUser.id, [
      {
        title: '重要的许愿1',
        content: '这是一个非常重要的许愿',
        tags: ['重要', '备份测试']
      },
      {
        title: '重要的许愿2',
        content: '另一个重要的许愿',
        tags: ['重要', '数据']
      }
    ]);
    
    await page.goto('/profile/data-management');
    
    // 1. 创建数据备份
    await page.click('[data-testid=\"create-backup-button\"]');
    await expect(page.locator('[data-testid=\"backup-progress\"]')).toBeVisible();
    
    // 等待备份完成
    await expect(page.locator('[data-testid=\"backup-complete\"]')).toBeVisible({ timeout: 30000 });
    
    // 下载备份文件
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid=\"download-backup\"]');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('user-backup');
    expect(download.suggestedFilename()).toContain('.json');
    
    // 2. 查看备份历史
    await expect(page.locator('[data-testid=\"backup-history\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"backup-item\"]')).toHaveCount(1);
    
    // 3. 验证备份内容（如果支持预览）
    await page.click('[data-testid=\"preview-backup\"]');
    await expect(page.locator('[data-testid=\"backup-preview\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"backup-content\"]')).toContainText('重要的许愿1');
    
    // 4. 自动备份设置
    await page.click('[data-testid=\"auto-backup-settings\"]');
    await page.check('[data-testid=\"enable-auto-backup\"]');
    await page.selectOption('[data-testid=\"backup-frequency\"]', 'weekly');
    await page.click('[data-testid=\"save-auto-backup-settings\"]');
    
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('自动备份已启用');
    
    // 5. 数据导出选项
    await page.click('[data-testid=\"export-data-button\"]');
    await expect(page.locator('[data-testid=\"export-options\"]')).toBeVisible();
    
    // 选择导出格式
    await page.check('[data-testid=\"export-wishes\"]');
    await page.check('[data-testid=\"export-comments\"]');
    await page.selectOption('[data-testid=\"export-format\"]', 'csv');
    
    const csvDownloadPromise = page.waitForEvent('download');
    await page.click('[data-testid=\"start-export\"]');
    const csvDownload = await csvDownloadPromise;
    expect(csvDownload.suggestedFilename()).toContain('.csv');
  });
});"