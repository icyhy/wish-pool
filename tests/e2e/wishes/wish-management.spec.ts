import { test, expect } from '@playwright/test';
import { WishPage, WishFormData } from '../../utils/page-objects';
import { AuthHelpers, DatabaseHelpers, WaitHelpers } from '../../utils/helpers';
import { DatabaseValidator } from '../../utils/database-validator';

test.describe('许愿创建功能', () => {
  test.beforeEach(async ({ page }) => {
    // 确保用户已登录
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('成功创建许愿并验证数据持久化', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 准备测试数据
    const wishData: WishFormData = {
      title: '学会使用 Playwright 进行端到端测试',
      content: '希望能掌握现代化的端到端测试技术，提升项目质量和用户体验',
      deadline: '2025-12-31',
      visibility: 'PUBLIC',
      tags: ['技术学习', 'Playwright']
    };
    
    // 前端操作：创建许愿
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();
    
    // 验证前端创建成功
    await wishPage.verifyWishCreated(wishData);
    
    // 获取创建的许愿 ID
    const currentUrl = page.url();
    const wishId = currentUrl.match(/\/wish\/([\w-]+)/)?.[1];
    expect(wishId).toBeTruthy();
    
    // 验证数据库中的许愿记录
    const dbWish = await DatabaseValidator.verifyWishCreation({
      title: wishData.title,
      content: wishData.content,
      visibility: wishData.visibility,
      status: 'ACTIVE',
      tags: wishData.tags
    });
    
    expect(dbWish.id).toBe(wishId);
    expect(dbWish.deadline.toDateString()).toBe(new Date(wishData.deadline!).toDateString());
    
    console.log(`✅ 许愿创建测试通过: ${wishData.title}`);
  });

  test('创建不同可见性的许愿', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 测试公开许愿
    const publicWishData: WishFormData = {
      title: '公开许愿测试',
      content: '这是一个公开的许愿',
      visibility: 'PUBLIC'
    };
    
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(publicWishData);
    await wishPage.submitWish();
    await wishPage.verifyWishCreated(publicWishData);
    
    // 验证数据库记录
    await DatabaseValidator.verifyWishCreation({
      title: publicWishData.title,
      content: publicWishData.content,
      visibility: 'PUBLIC',
      status: 'ACTIVE'
    });
    
    // 测试私有许愿
    const privateWishData: WishFormData = {
      title: '私有许愿测试',
      content: '这是一个私有的许愿',
      visibility: 'PRIVATE'
    };
    
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(privateWishData);
    await wishPage.submitWish();
    await wishPage.verifyWishCreated(privateWishData);
    
    // 验证数据库记录
    await DatabaseValidator.verifyWishCreation({
      title: privateWishData.title,
      content: privateWishData.content,
      visibility: 'PRIVATE',
      status: 'ACTIVE'
    });
  });

  test('创建带有多个标签的许愿', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const wishWithTagsData: WishFormData = {
      title: '多标签许愿测试',
      content: '这个许愿包含多个标签',
      tags: ['技术学习', '个人成长', '项目开发', '测试自动化']
    };
    
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(wishWithTagsData);
    await wishPage.submitWish();
    await wishPage.verifyWishCreated(wishWithTagsData);
    
    // 验证前端标签显示
    const displayedTags = await wishPage.getTags();
    expect(displayedTags).toEqual(expect.arrayContaining(wishWithTagsData.tags));
    
    // 验证数据库中的标签关联
    const currentUrl = page.url();
    const wishId = currentUrl.match(/\/wish\/([\w-]+)/)?.[1];
    
    for (const tagName of wishWithTagsData.tags!) {
      await DatabaseValidator.verifyTagCreationAndAssociation(tagName, wishId!);
    }
  });

  test('表单验证测试', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await wishPage.goToNewWishPage();
    
    // 测试空表单提交
    await wishPage.submitButton.click();
    await wishPage.verifyError('标题不能为空');
    
    // 测试标题过长
    const longTitle = 'a'.repeat(101); // 假设标题限制100字符
    await wishPage.titleInput.fill(longTitle);
    await wishPage.submitButton.click();
    await wishPage.verifyError('标题长度不能超过100个字符');
    
    // 测试内容过长
    const longContent = 'a'.repeat(1001); // 假设内容限制1000字符
    await wishPage.titleInput.fill('正常标题');
    await wishPage.contentTextarea.fill(longContent);
    await wishPage.submitButton.click();
    await wishPage.verifyError('内容长度不能超过1000个字符');
    
    // 测试截止日期在过去
    const pastDate = '2020-01-01';
    await wishPage.contentTextarea.fill('正常内容');
    await wishPage.deadlineInput.fill(pastDate);
    await wishPage.submitButton.click();
    await wishPage.verifyError('截止日期不能是过去的时间');
  });

  test('创建许愿时的网络错误处理', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 模拟网络错误
    await page.route('**/api/wishes', route => {
      route.abort('failed');
    });
    
    const wishData: WishFormData = {
      title: '网络错误测试',
      content: '测试网络错误情况下的处理'
    };
    
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();
    
    // 验证错误提示
    await wishPage.verifyError('网络错误，请稍后重试');
  });
});

test.describe('许愿编辑功能', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('成功编辑许愿并验证更新', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 先创建一个许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const originalWish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '原始许愿标题',
      content: '原始许愿内容'
    });
    
    // 访问编辑页面
    await wishPage.goToEditWishPage(originalWish.id);
    
    // 修改许愿数据
    const updatedData: Partial<WishFormData> = {
      title: '更新后的许愿标题',
      content: '更新后的许愿内容，包含更多详细信息'
    };
    
    await wishPage.titleInput.clear();
    await wishPage.titleInput.fill(updatedData.title!);
    await wishPage.contentTextarea.clear();
    await wishPage.contentTextarea.fill(updatedData.content!);
    await wishPage.updateWish();
    
    // 验证前端更新成功
    await wishPage.verifyWishUpdated(updatedData);
    
    // 验证数据库更新
    await DatabaseValidator.verifyWishUpdate(originalWish.id, originalWish, {
      title: updatedData.title,
      content: updatedData.content
    });
    
    console.log(`✅ 许愿编辑测试通过: ${originalWish.id}`);
  });

  test('编辑许愿标签', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建带标签的许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const originalWish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '标签编辑测试',
      content: '测试标签编辑功能',
      tags: ['原始标签']
    });
    
    await wishPage.goToEditWishPage(originalWish.id);
    
    // 添加新标签
    await wishPage.addTag('新增标签');
    await wishPage.updateWish();
    
    // 验证标签更新
    const updatedTags = await wishPage.getTags();
    expect(updatedTags).toContain('原始标签');
    expect(updatedTags).toContain('新增标签');
    
    // 验证数据库中的标签关联
    await DatabaseValidator.verifyTagCreationAndAssociation('新增标签', originalWish.id);
  });

  test('无权限编辑他人许愿', async ({ page }) => {
    // 创建两个不同的用户
    const user1Data = AuthHelpers.generateRandomUserData();
    const user2Data = AuthHelpers.generateRandomUserData();
    
    // 用户1创建许愿
    const user1 = await AuthHelpers.createAndLoginTestUser(page, user1Data);
    const wish = await DatabaseHelpers.createTestWish(user1.id, {
      title: '用户1的许愿',
      content: '只有用户1可以编辑'
    });
    
    // 切换到用户2
    await AuthHelpers.logout(page);
    await AuthHelpers.createAndLoginTestUser(page, user2Data);
    
    // 尝试编辑用户1的许愿
    const wishPage = new WishPage(page);
    await page.goto(`/wish/${wish.id}/edit`);
    
    // 应该显示权限错误
    await expect(page.locator('[data-testid=error-message]')).toContainText('权限不足');
  });
});

test.describe('许愿状态管理', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('标记许愿为已实现', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '待实现的许愿',
      content: '这个许愿将被标记为已实现'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 标记为已实现
    await page.locator('[data-testid=mark-realized]').click();
    await page.locator('[data-testid=confirm-realize]').click();
    
    // 验证状态更新
    await expect(wishPage.wishStatus).toContainText('已实现');
    
    // 验证数据库状态
    const updatedWish = await DatabaseHelpers.verifyWishExists(wish.id);
    expect(updatedWish.status).toBe('REALIZED');
  });

  test('标记许愿为已放弃', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '待放弃的许愿',
      content: '这个许愿将被标记为已放弃'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 标记为已放弃
    await page.locator('[data-testid=mark-abandoned]').click();
    await page.locator('[data-testid=confirm-abandon]').click();
    
    // 验证状态更新
    await expect(wishPage.wishStatus).toContainText('已放弃');
    
    // 验证数据库状态
    const updatedWish = await DatabaseHelpers.verifyWishExists(wish.id);
    expect(updatedWish.status).toBe('ABANDONED');
  });

  test('延期许愿截止日期', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const originalDeadline = new Date();
    originalDeadline.setDate(originalDeadline.getDate() + 7); // 7天后
    
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '需要延期的许愿',
      content: '这个许愿将被延期',
      deadline: originalDeadline
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 延期操作
    await page.locator('[data-testid=extend-deadline]').click();
    
    const newDeadline = new Date();
    newDeadline.setDate(newDeadline.getDate() + 30); // 延期到30天后
    
    await page.locator('[data-testid=new-deadline-input]').fill(
      newDeadline.toISOString().split('T')[0]
    );
    await page.locator('[data-testid=confirm-extend]').click();
    
    // 验证截止日期更新
    const updatedWish = await DatabaseHelpers.verifyWishExists(wish.id);
    expect(updatedWish.deadline.toDateString()).toBe(newDeadline.toDateString());
  });
});

test.describe('许愿删除功能', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('成功删除许愿', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '待删除的许愿',
      content: '这个许愿将被删除'
    });
    
    await wishPage.goToWishPage(wish.id);
    await wishPage.deleteWish();
    
    // 验证重定向
    await expect(page).toHaveURL(/^\/(|profile)/);
    
    // 验证数据库中许愿已删除
    const deletedWish = await page.evaluate(async (wishId) => {
      const response = await fetch(`/api/wishes/${wishId}`);
      return response.status;
    }, wish.id);
    
    expect(deletedWish).toBe(404);
  });

  test('删除包含评论和反应的许愿', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建许愿并添加互动数据
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '有互动数据的许愿',
      content: '这个许愿有评论和反应',
      reactions: 5,
      comments: 3
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 验证有互动数据
    expect(await wishPage.getLikeCount()).toBeGreaterThan(0);
    expect(await wishPage.getCommentCount()).toBeGreaterThan(0);
    
    // 删除许愿
    await wishPage.deleteWish();
    
    // 验证级联删除 - 相关的评论和反应也应被删除
    await DatabaseHelpers.verifyDataConsistency();
  });

  test('无权限删除他人许愿', async ({ page }) => {
    // 创建两个用户
    const user1Data = AuthHelpers.generateRandomUserData();
    const user2Data = AuthHelpers.generateRandomUserData();
    
    // 用户1创建许愿
    const user1 = await AuthHelpers.createAndLoginTestUser(page, user1Data);
    const wish = await DatabaseHelpers.createTestWish(user1.id, {
      title: '用户1的许愿',
      content: '只有用户1可以删除'
    });
    
    // 切换到用户2
    await AuthHelpers.logout(page);
    await AuthHelpers.createAndLoginTestUser(page, user2Data);
    
    // 访问许愿页面
    await page.goto(`/wish/${wish.id}`);
    
    // 删除按钮应该不可见或禁用
    const deleteButton = page.locator('[data-testid=delete-wish]');
    await expect(deleteButton).toBeHidden();
  });
});

test.describe('许愿分享功能', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('复制许愿链接', async ({ page }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '可分享的许愿',
      content: '这个许愿可以被分享'
    });
    
    await page.goto(`/wish/${wish.id}`);
    
    // 点击分享按钮
    await page.locator('[data-testid=share-button]').click();
    await page.locator('[data-testid=copy-link]').click();
    
    // 验证复制成功提示
    await expect(page.locator('[data-testid=copy-success]')).toBeVisible();
    
    // 验证剪贴板内容（如果可以访问）
    const clipboardText = await page.evaluate(async () => {
      return await navigator.clipboard.readText();
    });
    
    expect(clipboardText).toContain(`/wish/${wish.id}`);
  });

  test('社交媒体分享', async ({ page }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '社交分享测试',
      content: '测试社交媒体分享功能'
    });
    
    await page.goto(`/wish/${wish.id}`);
    
    // 测试微博分享
    await page.locator('[data-testid=share-button]').click();
    
    const weiboShareButton = page.locator('[data-testid=share-weibo]');
    if (await weiboShareButton.isVisible()) {
      // 监听新窗口打开
      const [newPage] = await Promise.all([
        page.context().waitForEvent('page'),
        weiboShareButton.click()
      ]);
      
      // 验证分享URL包含许愿信息
      expect(newPage.url()).toContain('weibo.com');
      await newPage.close();
    }
  });
});