import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects';
import { AuthHelpers, DatabaseHelpers, WaitHelpers } from '../../utils/helpers';
import { DatabaseValidator } from '../../utils/database-validator';

test.describe('点赞功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('点赞许愿并验证数据库记录', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建测试许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '点赞测试许愿',
      content: '测试点赞功能的许愿'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 获取初始点赞数
    const initialLikeCount = await wishPage.getLikeCount();
    
    // 执行点赞操作
    await wishPage.likeWish();
    
    // 验证前端状态更新
    expect(await wishPage.isLiked()).toBeTruthy();
    expect(await wishPage.getLikeCount()).toBe(initialLikeCount + 1);
    
    // 验证数据库中的反应记录
    await DatabaseValidator.verifyReactionCreation({
      wish_id: wish.id,
      user_id: currentUser!.username,
      type: 'LIKE'
    });
    
    console.log(`✅ 点赞功能测试通过: ${wish.id}`);
  });

  test('取消点赞并验证数据更新', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建已点赞的许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '取消点赞测试',
      content: '测试取消点赞功能'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 先点赞
    await wishPage.likeWish();
    expect(await wishPage.isLiked()).toBeTruthy();
    
    const likeCount = await wishPage.getLikeCount();
    
    // 取消点赞
    await wishPage.unlikeWish();
    
    // 验证前端状态更新
    expect(await wishPage.isLiked()).toBeFalsy();
    expect(await wishPage.getLikeCount()).toBe(likeCount - 1);
    
    // 验证数据库中反应记录已删除
    await DatabaseValidator.verifyReactionDeletion({
      wish_id: wish.id,
      user_id: currentUser!.username,
      type: 'LIKE'
    });
  });

  test('多用户点赞同一许愿', async ({ page, context }) => {
    // 创建测试许愿
    const user1Data = AuthHelpers.generateRandomUserData();
    const user1 = await AuthHelpers.createAndLoginTestUser(page, user1Data);
    
    const wish = await DatabaseHelpers.createTestWish(user1.id, {
      title: '多用户点赞测试',
      content: '测试多个用户点赞同一许愿'
    });
    
    const wishPage = new WishPage(page);
    await wishPage.goToWishPage(wish.id);
    
    // 用户1点赞
    await wishPage.likeWish();
    const user1LikeCount = await wishPage.getLikeCount();
    
    // 创建第二个用户并在新标签页操作
    const page2 = await context.newPage();
    const user2Data = AuthHelpers.generateRandomUserData();
    await AuthHelpers.createAndLoginTestUser(page2, user2Data);
    
    const wishPage2 = new WishPage(page2);
    await wishPage2.goToWishPage(wish.id);
    
    // 用户2点赞
    await wishPage2.likeWish();
    const user2LikeCount = await wishPage2.getLikeCount();
    
    // 验证点赞数累加
    expect(user2LikeCount).toBe(user1LikeCount + 1);
    
    // 回到用户1页面验证数据同步
    await page.reload();
    await WaitHelpers.waitForDataLoaded(page, 'wish-like-count');
    
    const syncedLikeCount = await wishPage.getLikeCount();
    expect(syncedLikeCount).toBe(user2LikeCount);
    
    await page2.close();
  });

  test('点赞状态持久化', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '点赞状态持久化测试',
      content: '测试刷新页面后点赞状态保持'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 点赞
    await wishPage.likeWish();
    expect(await wishPage.isLiked()).toBeTruthy();
    
    // 刷新页面
    await page.reload();
    await WaitHelpers.waitForPageReady(page);
    
    // 验证点赞状态保持
    expect(await wishPage.isLiked()).toBeTruthy();
  });

  test('未登录用户点赞应提示登录', async ({ page }) => {
    // 登出确保未登录状态
    await AuthHelpers.logout(page);
    
    // 创建测试许愿
    const testScenario = await DatabaseHelpers.createTestScenario();
    const wish = testScenario.wishes[0];
    
    const wishPage = new WishPage(page);
    await wishPage.goToWishPage(wish.id);
    
    // 尝试点赞
    await wishPage.likeButton.click();
    
    // 应该重定向到登录页面或显示登录提示
    await expect(page).toHaveURL(/auth\/signin/);
  });
});

test.describe('收藏功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('收藏许愿并验证数据记录', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '收藏测试许愿',
      content: '测试收藏功能的许愿'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 执行收藏操作
    await wishPage.favoriteWish();
    
    // 验证前端状态
    expect(await wishPage.isFavorited()).toBeTruthy();
    
    // 验证数据库记录
    await DatabaseValidator.verifyReactionCreation({
      wish_id: wish.id,
      user_id: currentUser!.username,
      type: 'FAVORITE'
    });
  });

  test('取消收藏功能', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '取消收藏测试',
      content: '测试取消收藏功能'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 先收藏
    await wishPage.favoriteWish();
    expect(await wishPage.isFavorited()).toBeTruthy();
    
    // 取消收藏
    await wishPage.favoriteButton.click();
    
    // 验证状态更新
    expect(await wishPage.isFavorited()).toBeFalsy();
    
    // 验证数据库记录删除
    await DatabaseValidator.verifyReactionDeletion({
      wish_id: wish.id,
      user_id: currentUser!.username,
      type: 'FAVORITE'
    });
  });

  test('用户收藏列表验证', async ({ page }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    
    // 创建多个许愿并收藏
    const wishes = await DatabaseHelpers.createMultipleTestWishes(currentUser!.username, [
      { title: '收藏测试1', content: '第一个收藏的许愿' },
      { title: '收藏测试2', content: '第二个收藏的许愿' },
      { title: '收藏测试3', content: '第三个收藏的许愿' }
    ]);
    
    const wishPage = new WishPage(page);
    
    // 收藏前两个许愿
    for (let i = 0; i < 2; i++) {
      await wishPage.goToWishPage(wishes[i].id);
      await wishPage.favoriteWish();
    }
    
    // 访问用户收藏页面
    await page.goto('/profile/favorites');
    
    // 验证收藏列表
    const favoriteItems = page.locator('[data-testid=favorite-item]');
    await expect(favoriteItems).toHaveCount(2);
    
    // 验证收藏的许愿标题
    await expect(favoriteItems.first()).toContainText('收藏测试1');
    await expect(favoriteItems.nth(1)).toContainText('收藏测试2');
  });
});

test.describe('关注功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('关注许愿并接收更新通知', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建另一个用户的许愿
    const author = (await DatabaseHelpers.createTestScenario()).users[0];
    const wish = await DatabaseHelpers.createTestWish(author.id, {
      title: '关注测试许愿',
      content: '测试关注功能的许愿'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 关注许愿
    await wishPage.followWish();
    
    // 验证关注状态
    expect(await wishPage.isFollowed()).toBeTruthy();
    
    // 验证数据库记录
    const currentUser = await AuthHelpers.getCurrentUser(page);
    await DatabaseValidator.verifyReactionCreation({
      wish_id: wish.id,
      user_id: currentUser!.username,
      type: 'FOLLOW'
    });
  });

  test('取消关注功能', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const author = (await DatabaseHelpers.createTestScenario()).users[0];
    const wish = await DatabaseHelpers.createTestWish(author.id, {
      title: '取消关注测试',
      content: '测试取消关注功能'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 先关注
    await wishPage.followWish();
    expect(await wishPage.isFollowed()).toBeTruthy();
    
    // 取消关注
    await wishPage.followButton.click();
    
    // 验证状态更新
    expect(await wishPage.isFollowed()).toBeFalsy();
    
    // 验证数据库记录删除
    const currentUser = await AuthHelpers.getCurrentUser(page);
    await DatabaseValidator.verifyReactionDeletion({
      wish_id: wish.id,
      user_id: currentUser!.username,
      type: 'FOLLOW'
    });
  });
});

test.describe('评论功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('发表评论并验证数据存储', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '评论测试许愿',
      content: '测试评论功能的许愿'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    const commentContent = '这是一条测试评论，验证评论功能是否正常工作。';
    
    // 发表评论
    await wishPage.addComment(commentContent);
    
    // 验证前端显示
    const commentItems = wishPage.commentItems;
    await expect(commentItems.last()).toContainText(commentContent);
    
    // 验证数据库记录
    await DatabaseValidator.verifyCommentCreation({
      wish_id: wish.id,
      user_id: currentUser!.username,
      content: commentContent
    });
  });

  test('回复评论功能', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '回复评论测试',
      content: '测试回复评论功能'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 发表父评论
    const parentComment = '这是父评论';
    await wishPage.addComment(parentComment);
    
    // 回复评论
    const replyComment = '这是对父评论的回复';
    await page.locator('[data-testid=reply-button]').first().click();
    await page.locator('[data-testid=reply-input]').fill(replyComment);
    await page.locator('[data-testid=submit-reply]').click();
    
    // 验证回复显示
    await expect(page.locator('[data-testid=reply-item]')).toContainText(replyComment);
    
    // 验证数据库中的回复关系
    const comments = await DatabaseHelpers.getWishComments(wish.id);
    const parentCommentRecord = comments.find(c => c.content === parentComment);
    const replyCommentRecord = comments.find(c => c.content === replyComment);
    
    expect(replyCommentRecord?.parent_id).toBe(parentCommentRecord?.id);
  });

  test('评论长度限制验证', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '评论长度测试',
      content: '测试评论长度限制'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 测试空评论
    await wishPage.submitCommentButton.click();
    await expect(page.locator('[data-testid=comment-error]')).toContainText('评论不能为空');
    
    // 测试过长评论
    const longComment = 'a'.repeat(501); // 假设评论限制500字符
    await wishPage.commentInput.fill(longComment);
    await wishPage.submitCommentButton.click();
    await expect(page.locator('[data-testid=comment-error]')).toContainText('评论长度不能超过500个字符');
  });

  test('删除自己的评论', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '删除评论测试',
      content: '测试删除评论功能'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    const commentContent = '这条评论将被删除';
    await wishPage.addComment(commentContent);
    
    // 获取初始评论数
    const initialCommentCount = await wishPage.getCommentCount();
    
    // 删除评论
    await page.locator('[data-testid=delete-comment]').first().click();
    await page.locator('[data-testid=confirm-delete-comment]').click();
    
    // 验证评论已删除
    await WaitHelpers.waitForCountChange(page, '[data-testid=comment-item]', initialCommentCount - 1);
    expect(await wishPage.getCommentCount()).toBe(initialCommentCount - 1);
  });

  test('无权限删除他人评论', async ({ page, context }) => {
    // 创建两个用户
    const user1Data = AuthHelpers.generateRandomUserData();
    const user2Data = AuthHelpers.generateRandomUserData();
    
    // 用户1创建许愿和评论
    const user1 = await AuthHelpers.createAndLoginTestUser(page, user1Data);
    const wish = await DatabaseHelpers.createTestWish(user1.id, {
      title: '权限测试许愿',
      content: '测试评论删除权限'
    });
    
    const wishPage = new WishPage(page);
    await wishPage.goToWishPage(wish.id);
    await wishPage.addComment('用户1的评论');
    
    // 切换到用户2
    await AuthHelpers.logout(page);
    await AuthHelpers.createAndLoginTestUser(page, user2Data);
    
    await wishPage.goToWishPage(wish.id);
    
    // 用户2应该看不到删除按钮
    const deleteButtons = page.locator('[data-testid=delete-comment]');
    await expect(deleteButtons).toHaveCount(0);
  });

  test('评论实时更新', async ({ page, context }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '实时评论测试',
      content: '测试评论实时更新'
    });
    
    // 创建两个页面模拟不同用户
    const page2 = await context.newPage();
    const user2Data = AuthHelpers.generateRandomUserData();
    await AuthHelpers.createAndLoginTestUser(page2, user2Data);
    
    const wishPage1 = new WishPage(page);
    const wishPage2 = new WishPage(page2);
    
    // 两个页面都访问同一许愿
    await wishPage1.goToWishPage(wish.id);
    await wishPage2.goToWishPage(wish.id);
    
    const initialCount = await wishPage1.getCommentCount();
    
    // 用户2发表评论
    await wishPage2.addComment('来自用户2的实时评论');
    
    // 用户1页面应该能看到新评论（如果支持实时更新）
    await page.reload(); // 如果没有实时更新，需要手动刷新
    await WaitHelpers.waitForCountChange(page, '[data-testid=comment-item]', initialCount + 1);
    
    expect(await wishPage1.getCommentCount()).toBe(initialCount + 1);
    
    await page2.close();
  });
});

test.describe('互动数据统计', () => {
  test('许愿统计数据准确性', async ({ page }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '统计测试许愿',
      content: '测试互动数据统计'
    });
    
    // 添加测试数据
    await DatabaseHelpers.addTestReactionsToWish(wish.id, 10); // 10个点赞
    await DatabaseHelpers.addTestCommentsToWish(wish.id, currentUser!.username, 5); // 5条评论
    
    const wishPage = new WishPage(page);
    await wishPage.goToWishPage(wish.id);
    
    // 验证前端显示的统计数据
    expect(await wishPage.getLikeCount()).toBe(10);
    expect(await wishPage.getCommentCount()).toBe(5);
    
    // 验证数据库统计数据
    const stats = await DatabaseHelpers.getWishStats(wish.id);
    expect(stats.likes).toBe(10);
    expect(stats.comments).toBe(5);
  });

  test('用户互动历史记录', async ({ page }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    
    // 创建多个许愿进行互动
    const wishes = await DatabaseHelpers.createMultipleTestWishes(currentUser!.username, [
      { title: '许愿1', content: '内容1' },
      { title: '许愿2', content: '内容2' },
      { title: '许愿3', content: '内容3' }
    ]);
    
    const wishPage = new WishPage(page);
    
    // 对不同许愿进行不同的互动
    await wishPage.goToWishPage(wishes[0].id);
    await wishPage.likeWish();
    
    await wishPage.goToWishPage(wishes[1].id);
    await wishPage.favoriteWish();
    
    await wishPage.goToWishPage(wishes[2].id);
    await wishPage.addComment('测试评论');
    
    // 访问用户互动历史页面
    await page.goto('/profile/activities');
    
    // 验证互动记录显示
    await expect(page.locator('[data-testid=activity-item]')).toHaveCount(3);
    await expect(page.locator('[data-testid=like-activity]')).toBeVisible();
    await expect(page.locator('[data-testid=favorite-activity]')).toBeVisible();
    await expect(page.locator('[data-testid=comment-activity]')).toBeVisible();
  });
});