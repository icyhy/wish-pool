import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects/wish-page';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 评论系统测试套件
 * 测试评论创建、编辑、删除和回复功能
 */
test.describe('评论系统功能测试', () => {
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
      username: 'commenter1',
      email: 'commenter1@example.com'
    });
    
    testUser2 = await TestDataManager.createTestUser({
      username: 'commenter2', 
      email: 'commenter2@example.com'
    });
    
    // 创建测试许愿
    testWish = await TestDataManager.createTestWish(testUser1.id, {
      title: '测试评论功能的许愿',
      content: '这个许愿用于测试评论系统的各种功能'
    });
    
    // 用第二个用户登录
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
   * 测试添加评论功能
   */
  test('用户可以发表评论', async ({ page }) => {
    const commentContent = '这是一条测试评论，内容详细且有意义。';
    
    // 验证初始状态
    await expect(page.locator('[data-testid=\"comment-count\"]')).toContainText('0');
    
    // 发表评论
    await wishPage.addComment(commentContent);
    
    // 验证UI更新
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(1);
    await expect(page.locator('[data-testid=\"comment-item\"]').first()).toContainText(commentContent);
    await expect(page.locator('[data-testid=\"comment-count\"]')).toContainText('1');
    
    // 验证评论显示用户信息
    await expect(page.locator('[data-testid=\"comment-author\"]').first()).toContainText(testUser2.username);
    
    // 验证数据库记录
    await DatabaseValidator.verifyCommentCreation({
      wish_id: testWish.id,
      user_id: testUser2.id,
      content: commentContent
    });
  });

  /**
   * 测试评论长度验证
   */
  test('评论内容长度验证', async ({ page }) => {
    // 测试空评论
    await page.fill('[data-testid=\"comment-input\"]', '');
    await page.click('[data-testid=\"submit-comment-button\"]');
    
    await expect(page.locator('[data-testid=\"comment-error\"]')).toContainText('请输入评论内容');
    
    // 测试过长评论
    const longComment = 'a'.repeat(501); // 假设评论限制为500字符
    await page.fill('[data-testid=\"comment-input\"]', longComment);
    await page.click('[data-testid=\"submit-comment-button\"]');
    
    await expect(page.locator('[data-testid=\"comment-error\"]')).toContainText('评论内容不能超过500个字符');
  });

  /**
   * 测试评论编辑功能
   */
  test('用户可以编辑自己的评论', async ({ page }) => {
    const originalComment = '原始评论内容';
    const editedComment = '编辑后的评论内容，更加详细和准确';
    
    // 先发表评论
    await wishPage.addComment(originalComment);
    
    // 点击编辑按钮
    await page.click('[data-testid=\"edit-comment-button\"]');
    
    // 验证编辑模式
    await expect(page.locator('[data-testid=\"comment-edit-input\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"comment-edit-input\"]')).toHaveValue(originalComment);
    
    // 修改评论内容
    await page.fill('[data-testid=\"comment-edit-input\"]', editedComment);
    await page.click('[data-testid=\"save-comment-button\"]');
    
    // 验证更新显示
    await expect(page.locator('[data-testid=\"comment-content\"]')).toContainText(editedComment);
    await expect(page.locator('[data-testid=\"comment-edited-indicator\"]')).toBeVisible();
  });

  /**
   * 测试评论删除功能
   */
  test('用户可以删除自己的评论', async ({ page }) => {
    const commentContent = '这条评论将被删除';
    
    // 先发表评论
    await wishPage.addComment(commentContent);
    await expect(page.locator('[data-testid=\"comment-count\"]')).toContainText('1');
    
    // 点击删除按钮
    await page.click('[data-testid=\"delete-comment-button\"]');
    
    // 确认删除
    await expect(page.locator('[data-testid=\"delete-confirm-dialog\"]')).toBeVisible();
    await page.click('[data-testid=\"confirm-delete-comment\"]');
    
    // 验证评论被删除
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(0);
    await expect(page.locator('[data-testid=\"comment-count\"]')).toContainText('0');
  });

  /**
   * 测试评论回复功能
   */
  test('用户可以回复评论', async ({ page }) => {
    const originalComment = '这是原始评论';
    const replyComment = '这是对原始评论的回复';
    
    // 先发表评论
    await wishPage.addComment(originalComment);
    
    // 点击回复按钮
    await page.click('[data-testid=\"reply-comment-button\"]');
    
    // 验证回复输入框显示
    await expect(page.locator('[data-testid=\"reply-input\"]')).toBeVisible();
    
    // 填写回复内容
    await page.fill('[data-testid=\"reply-input\"]', replyComment);
    await page.click('[data-testid=\"submit-reply-button\"]');
    
    // 验证回复显示
    await expect(page.locator('[data-testid=\"reply-item\"]')).toHaveCount(1);
    await expect(page.locator('[data-testid=\"reply-item\"]').first()).toContainText(replyComment);
    
    // 验证回复的层级结构
    await expect(page.locator('[data-testid=\"reply-item\"]').first()).toHaveClass(/reply-level-1/);
    
    // 验证总评论数更新
    await expect(page.locator('[data-testid=\"comment-count\"]')).toContainText('2');
  });

  /**
   * 测试多级回复功能
   */
  test('支持多级评论回复', async ({ page }) => {
    const comments = [
      '第一级评论',
      '第二级回复',
      '第三级回复'
    ];
    
    // 发表原始评论
    await wishPage.addComment(comments[0]);
    
    // 回复原始评论
    await page.click('[data-testid=\"reply-comment-button\"]');
    await page.fill('[data-testid=\"reply-input\"]', comments[1]);
    await page.click('[data-testid=\"submit-reply-button\"]');
    
    // 回复第二级评论
    await page.click('[data-testid=\"reply-comment-button\"]:last-child');
    await page.fill('[data-testid=\"reply-input\"]', comments[2]);
    await page.click('[data-testid=\"submit-reply-button\"]');
    
    // 验证多级结构
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(1);
    await expect(page.locator('[data-testid=\"reply-item\"]')).toHaveCount(2);
    
    // 验证层级样式
    await expect(page.locator('[data-testid=\"reply-item\"]').first()).toHaveClass(/reply-level-1/);
    await expect(page.locator('[data-testid=\"reply-item\"]').last()).toHaveClass(/reply-level-2/);
  });

  /**
   * 测试评论排序功能
   */
  test('评论按时间正确排序', async ({ page }) => {
    const comments = [
      '第一条评论',
      '第二条评论',
      '第三条评论'
    ];
    
    // 依次发表多条评论
    for (const comment of comments) {
      await wishPage.addComment(comment);
      await page.waitForTimeout(500); // 确保时间间隔
    }
    
    // 验证评论按时间顺序显示（最新在前或最新在后，取决于设计）
    const commentElements = page.locator('[data-testid=\"comment-item\"]');
    await expect(commentElements).toHaveCount(3);
    
    // 验证第一条评论的内容（如果是最新在前）
    await expect(commentElements.first()).toContainText(comments[2]);
    await expect(commentElements.last()).toContainText(comments[0]);
  });

  /**
   * 测试评论权限控制
   */
  test('非评论创作者不能编辑或删除评论', async ({ page }) => {
    const commentContent = '其他用户的评论';
    
    // 用第一个用户发表评论
    await authPage.logout();
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser1.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    await page.goto(`/wish/${testWish.id}`);
    await wishPage.addComment(commentContent);
    
    // 切换回第二个用户
    await authPage.logout();
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser2.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    await page.goto(`/wish/${testWish.id}`);
    
    // 验证第二个用户看不到编辑和删除按钮
    await expect(page.locator('[data-testid=\"edit-comment-button\"]')).not.toBeVisible();
    await expect(page.locator('[data-testid=\"delete-comment-button\"]')).not.toBeVisible();
  });

  /**
   * 测试评论分页功能
   */
  test('大量评论时正确分页显示', async ({ page }) => {
    // 创建大量评论（通过数据库直接插入以节省时间）
    for (let i = 0; i < 25; i++) {
      await TestDataManager.createTestComment(
        testWish.id,
        testUser2.id,
        { content: `测试评论 ${i + 1}` }
      );
    }
    
    // 刷新页面
    await page.reload();
    
    // 验证分页显示（假设每页显示20条）
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(20);
    await expect(page.locator('[data-testid=\"comment-pagination\"]')).toBeVisible();
    
    // 点击下一页
    await page.click('[data-testid=\"next-page-button\"]');
    
    // 验证第二页内容
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(5);
  });

  /**
   * 测试评论提及功能
   */
  test('评论中可以@提及其他用户', async ({ page }) => {
    const commentWithMention = `@${testUser1.username} 这个许愿很有意思！`;
    
    // 发表包含@提及的评论
    await page.fill('[data-testid=\"comment-input\"]', commentWithMention);
    
    // 验证@提及的自动补全（如果支持）
    if (await page.locator('[data-testid=\"mention-suggestions\"]').isVisible()) {
      await expect(page.locator('[data-testid=\"mention-suggestion\"]')).toContainText(testUser1.username);
      await page.click(`[data-testid=\"mention-${testUser1.username}\"]`);
    }
    
    await page.click('[data-testid=\"submit-comment-button\"]');
    
    // 验证提及用户高亮显示
    await expect(page.locator('[data-testid=\"mention-link\"]')).toContainText(`@${testUser1.username}`);
    await expect(page.locator('[data-testid=\"mention-link\"]')).toHaveClass(/mention-highlight/);
  });

  /**
   * 测试评论实时更新
   */
  test('新评论实时显示', async ({ page, context }) => {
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
    
    await page2.goto(`/wish/${testWish.id}`);
    
    // 在第一个页面发表评论
    const commentContent = '这是实时更新的评论';
    await wishPage.addComment(commentContent);
    
    // 验证第二个页面的评论实时更新（如果支持）
    await expect(page2.locator('[data-testid=\"comment-item\"]')).toHaveCount(1, { timeout: 5000 });
    await expect(page2.locator('[data-testid=\"comment-content\"]')).toContainText(commentContent);
    
    await page2.close();
  });

  /**
   * 测试评论搜索功能
   */
  test('可以搜索评论内容', async ({ page }) => {
    const comments = [
      '这是关于技术的评论',
      '这是关于生活的评论',
      '这是关于学习的评论'
    ];
    
    // 发表多条评论
    for (const comment of comments) {
      await wishPage.addComment(comment);
    }
    
    // 使用搜索功能
    await page.fill('[data-testid=\"comment-search-input\"]', '技术');
    await page.click('[data-testid=\"comment-search-button\"]');
    
    // 验证搜索结果
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(1);
    await expect(page.locator('[data-testid=\"comment-content\"]')).toContainText('技术');
    
    // 清除搜索显示所有评论
    await page.click('[data-testid=\"clear-comment-search\"]');
    await expect(page.locator('[data-testid=\"comment-item\"]')).toHaveCount(3);
  });

  /**
   * 测试评论举报功能
   */
  test('可以举报不当评论', async ({ page }) => {
    const inappropriateComment = '这是一条不当评论';
    
    // 先发表评论
    await wishPage.addComment(inappropriateComment);
    
    // 点击举报按钮
    await page.click('[data-testid=\"report-comment-button\"]');
    
    // 填写举报理由
    await expect(page.locator('[data-testid=\"report-dialog\"]')).toBeVisible();
    await page.selectOption('[data-testid=\"report-reason-select\"]', 'inappropriate');
    await page.fill('[data-testid=\"report-details-input\"]', '内容不当，违反社区规范');
    await page.click('[data-testid=\"submit-report-button\"]');
    
    // 验证举报成功提示
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('举报已提交');
  });
});"