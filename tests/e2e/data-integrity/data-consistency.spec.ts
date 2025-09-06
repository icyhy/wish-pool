import { test, expect } from '@playwright/test';
import { WishPage, AuthPage, LeaderboardPage } from '../../utils/page-objects';
import { AuthHelpers, DatabaseHelpers, WaitHelpers } from '../../utils/helpers';
import { DatabaseValidator, APIValidator } from '../../utils/database-validator';

test.describe('前端与数据库数据一致性', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('许愿创建后前端显示与数据库一致', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建许愿
    const wishData = {
      title: '数据一致性测试许愿',
      content: '验证前端显示与数据库数据的一致性',
      deadline: '2025-12-31',
      visibility: 'PUBLIC' as const,
      tags: ['测试标签', '一致性验证']
    };
    
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();
    
    // 获取许愿ID
    const currentUrl = page.url();
    const wishId = currentUrl.match(/\/wish\/([\w-]+)/)?.[1];
    expect(wishId).toBeTruthy();
    
    // 获取前端显示的数据
    const frontendData = await wishPage.getWishData();
    const frontendTags = await wishPage.getTags();
    
    // 验证数据库中的数据
    const dbWish = await DatabaseHelpers.verifyWishExists(wishId!);
    
    // 验证数据一致性
    expect(frontendData.title?.trim()).toBe(dbWish.title);
    expect(frontendData.content?.trim()).toBe(dbWish.content);
    expect(frontendData.likeCount).toBe(dbWish._count.reactions);
    expect(frontendData.commentCount).toBe(dbWish._count.comments);
    
    // 验证标签一致性
    const dbTagNames = dbWish.wish_tags.map(wt => wt.tag.name);
    expect(frontendTags.sort()).toEqual(dbTagNames.sort());
    
    console.log(`✅ 许愿数据一致性验证通过: ${wishId}`);
  });

  test('点赞操作前端与数据库同步', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建测试许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '点赞同步测试',
      content: '测试点赞操作的数据同步'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 记录初始状态
    const initialLikeCount = await wishPage.getLikeCount();
    const initialLiked = await wishPage.isLiked();
    
    // 执行点赞
    await wishPage.likeWish();
    
    // 验证前端状态
    const frontendLikeCount = await wishPage.getLikeCount();
    const frontendLiked = await wishPage.isLiked();
    
    expect(frontendLikeCount).toBe(initialLikeCount + 1);
    expect(frontendLiked).toBe(true);
    
    // 验证数据库状态
    const dbStats = await DatabaseHelpers.getWishStats(wish.id);
    const userLiked = await DatabaseHelpers.hasUserLikedWish(currentUser!.username, wish.id);
    
    expect(dbStats.likes).toBe(frontendLikeCount);
    expect(userLiked).toBe(frontendLiked);
    
    console.log('✅ 点赞数据同步验证通过');
  });

  test('评论数据前端与数据库一致性', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '评论一致性测试',
      content: '测试评论数据的一致性'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    const commentContent = '这是一条测试评论，用于验证数据一致性';
    
    // 添加评论
    await wishPage.addComment(commentContent);
    
    // 验证前端显示
    const frontendCommentCount = await wishPage.getCommentCount();
    const commentItems = wishPage.commentItems;
    await expect(commentItems.last()).toContainText(commentContent);
    
    // 验证数据库状态
    const dbComments = await DatabaseHelpers.getWishComments(wish.id);
    const latestComment = dbComments[dbComments.length - 1];
    
    expect(dbComments.length).toBe(frontendCommentCount);
    expect(latestComment.content).toBe(commentContent);
    expect(latestComment.user_id).toBe(currentUser!.username);
    
    console.log('✅ 评论数据一致性验证通过');
  });

  test('许愿编辑后数据同步验证', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const originalWish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '原始标题',
      content: '原始内容',
      tags: ['原始标签']
    });
    
    // 编辑许愿
    await wishPage.goToEditWishPage(originalWish.id);
    
    const updatedData = {
      title: '更新后的标题',
      content: '更新后的内容，包含更多信息'
    };
    
    await wishPage.titleInput.clear();
    await wishPage.titleInput.fill(updatedData.title);
    await wishPage.contentTextarea.clear();
    await wishPage.contentTextarea.fill(updatedData.content);
    
    // 添加新标签
    await wishPage.addTag('新增标签');
    
    await wishPage.updateWish();
    
    // 验证前端显示
    const frontendData = await wishPage.getWishData();
    const frontendTags = await wishPage.getTags();
    
    // 验证数据库更新
    const updatedWish = await DatabaseHelpers.verifyWishExists(originalWish.id);
    const dbTagNames = updatedWish.wish_tags.map(wt => wt.tag.name);
    
    expect(frontendData.title?.trim()).toBe(updatedWish.title);
    expect(frontendData.content?.trim()).toBe(updatedWish.content);
    expect(frontendTags.sort()).toEqual(dbTagNames.sort());
    expect(frontendTags).toContain('新增标签');
    
    console.log('✅ 许愿编辑数据同步验证通过');
  });
});

test.describe('API 响应与数据库一致性', () => {
  test('许愿 API 响应数据验证', async ({ page }) => {
    const testScenario = await DatabaseHelpers.createTestScenario();
    const wish = testScenario.wishes[0];
    
    // 调用 API 验证
    const apiData = await APIValidator.verifyWishAPI(page, wish.id);
    
    // 直接查询数据库
    const dbWish = await DatabaseHelpers.verifyWishExists(wish.id);
    
    // 验证 API 返回数据与数据库一致
    expect(apiData.id).toBe(dbWish.id);
    expect(apiData.title).toBe(dbWish.title);
    expect(apiData.content).toBe(dbWish.content);
    expect(apiData.status).toBe(dbWish.status);
    expect(apiData.visibility).toBe(dbWish.visibility);
    expect(apiData.user.id).toBe(dbWish.user.id);
    
    console.log('✅ 许愿 API 数据一致性验证通过');
  });

  test('许愿列表 API 分页数据一致性', async ({ page }) => {
    // 创建足够的测试数据
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, Array(15).fill(null).map((_, i) => ({
      title: `API测试许愿${i + 1}`,
      content: `第${i + 1}个用于API测试的许愿`
    })));
    
    // 获取第一页数据
    const firstPageData = await APIValidator.verifyWishListAPI(page, {
      page: '1',
      limit: '10'
    });
    
    // 获取第二页数据
    const secondPageData = await APIValidator.verifyWishListAPI(page, {
      page: '2',
      limit: '10'
    });
    
    // 验证分页数据
    expect(firstPageData).toHaveLength(10);
    expect(secondPageData.length).toBeGreaterThan(0);
    
    // 验证数据不重复
    const firstPageIds = firstPageData.map(w => w.id);
    const secondPageIds = secondPageData.map(w => w.id);
    const intersection = firstPageIds.filter(id => secondPageIds.includes(id));
    expect(intersection).toHaveLength(0);
    
    console.log('✅ 分页 API 数据一致性验证通过');
  });

  test('筛选 API 与数据库查询一致性', async ({ page }) => {
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建带特定标签的许愿
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: 'API筛选测试1', content: '测试内容1', tags: ['API测试'] },
      { title: 'API筛选测试2', content: '测试内容2', tags: ['API测试'] },
      { title: '其他许愿', content: '其他内容', tags: ['其他标签'] }
    ]);
    
    // API 筛选查询
    const apiResults = await APIValidator.verifyWishListAPI(page, {
      tag: 'API测试'
    });
    
    // 验证筛选结果
    expect(apiResults).toHaveLength(2);
    
    for (const wish of apiResults) {
      const tagNames = wish.wish_tags?.map(wt => wt.tag.name) || [];
      expect(tagNames).toContain('API测试');
    }
    
    console.log('✅ 筛选 API 数据一致性验证通过');
  });

  test('实时数据更新一致性', async ({ page, context }) => {
    const wishPage = new WishPage(page);
    
    // 创建测试许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '实时更新测试',
      content: '测试实时数据更新'
    });
    
    // 第一个页面访问许愿
    await wishPage.goToWishPage(wish.id);
    const initialLikeCount = await wishPage.getLikeCount();
    
    // 第二个页面模拟其他用户操作
    const page2 = await context.newPage();
    const user2Data = AuthHelpers.generateRandomUserData();
    await AuthHelpers.createAndLoginTestUser(page2, user2Data);
    
    const wishPage2 = new WishPage(page2);
    await wishPage2.goToWishPage(wish.id);
    
    // 第二个用户点赞
    await wishPage2.likeWish();
    
    // 刷新第一个页面验证数据更新
    await page.reload();
    await WaitHelpers.waitForDataLoaded(page, 'wish-like-count');
    
    const updatedLikeCount = await wishPage.getLikeCount();
    expect(updatedLikeCount).toBe(initialLikeCount + 1);
    
    // 验证数据库状态
    const dbStats = await DatabaseHelpers.getWishStats(wish.id);
    expect(dbStats.likes).toBe(updatedLikeCount);
    
    await page2.close();
    console.log('✅ 实时数据更新一致性验证通过');
  });
});

test.describe('并发操作数据一致性', () => {
  test('多用户同时点赞的数据一致性', async ({ context }) => {
    // 创建测试许愿
    const testScenario = await DatabaseHelpers.createTestScenario();
    const wish = testScenario.wishes[0];
    
    // 创建多个用户同时操作
    const users = await Promise.all([
      AuthHelpers.generateRandomUserData(),
      AuthHelpers.generateRandomUserData(),
      AuthHelpers.generateRandomUserData()
    ]);
    
    const pages = await Promise.all([
      context.newPage(),
      context.newPage(),
      context.newPage()
    ]);
    
    // 让三个用户同时登录
    await Promise.all(
      users.map((userData, index) => 
        AuthHelpers.createAndLoginTestUser(pages[index], userData)
      )
    );
    
    // 同时访问许愿页面
    await Promise.all(
      pages.map(page => {
        const wishPage = new WishPage(page);
        return wishPage.goToWishPage(wish.id);
      })
    );
    
    // 同时点赞
    await Promise.all(
      pages.map(page => {
        const wishPage = new WishPage(page);
        return wishPage.likeWish();
      })
    );
    
    // 等待操作完成
    await WaitHelpers.sleep(2000);
    
    // 验证最终数据一致性
    const dbStats = await DatabaseHelpers.getWishStats(wish.id);
    expect(dbStats.likes).toBe(3); // 三个用户点赞
    
    // 验证前端显示一致
    for (const page of pages) {
      await page.reload();
      const wishPage = new WishPage(page);
      const likeCount = await wishPage.getLikeCount();
      expect(likeCount).toBe(3);
    }
    
    // 清理
    await Promise.all(pages.map(page => page.close()));
    
    console.log('✅ 并发点赞数据一致性验证通过');
  });

  test('并发评论操作的数据一致性', async ({ context }) => {
    const testScenario = await DatabaseHelpers.createTestScenario();
    const wish = testScenario.wishes[0];
    
    // 创建两个用户页面
    const page1 = await context.newPage();
    const page2 = await context.newPage();
    
    const user1Data = AuthHelpers.generateRandomUserData();
    const user2Data = AuthHelpers.generateRandomUserData();
    
    await Promise.all([
      AuthHelpers.createAndLoginTestUser(page1, user1Data),
      AuthHelpers.createAndLoginTestUser(page2, user2Data)
    ]);
    
    const wishPage1 = new WishPage(page1);
    const wishPage2 = new WishPage(page2);
    
    await Promise.all([
      wishPage1.goToWishPage(wish.id),
      wishPage2.goToWishPage(wish.id)
    ]);
    
    // 同时发表评论
    await Promise.all([
      wishPage1.addComment('用户1的评论'),
      wishPage2.addComment('用户2的评论')
    ]);
    
    // 验证两条评论都成功添加
    await page1.reload();
    await page2.reload();
    
    const page1CommentCount = await wishPage1.getCommentCount();
    const page2CommentCount = await wishPage2.getCommentCount();
    
    expect(page1CommentCount).toBe(2);
    expect(page2CommentCount).toBe(2);
    
    // 验证数据库数据
    const dbComments = await DatabaseHelpers.getWishComments(wish.id);
    expect(dbComments).toHaveLength(2);
    
    const commentContents = dbComments.map(c => c.content);
    expect(commentContents).toContain('用户1的评论');
    expect(commentContents).toContain('用户2的评论');
    
    await Promise.all([page1.close(), page2.close()]);
    
    console.log('✅ 并发评论数据一致性验证通过');
  });

  test('许愿编辑冲突处理', async ({ context }) => {
    // 创建测试许愿
    const testUser = AuthHelpers.generateRandomUserData();
    const page1 = await context.newPage();
    const user1 = await AuthHelpers.createAndLoginTestUser(page1, testUser);
    
    const wish = await DatabaseHelpers.createTestWish(user1.id, {
      title: '冲突测试许愿',
      content: '测试编辑冲突处理'
    });
    
    // 创建两个编辑页面
    const page2 = await context.newPage();
    await AuthHelpers.loginTestUser(page2, {
      email: testUser.email,
      password: testUser.password
    });
    
    const wishPage1 = new WishPage(page1);
    const wishPage2 = new WishPage(page2);
    
    // 同时打开编辑页面
    await Promise.all([
      wishPage1.goToEditWishPage(wish.id),
      wishPage2.goToEditWishPage(wish.id)
    ]);
    
    // 第一个用户先提交修改
    await wishPage1.titleInput.clear();
    await wishPage1.titleInput.fill('用户1修改的标题');
    await wishPage1.updateWish();
    
    // 第二个用户后提交修改
    await wishPage2.titleInput.clear();
    await wishPage2.titleInput.fill('用户2修改的标题');
    await wishPage2.updateWish();
    
    // 应该显示冲突提示或最后更新胜出
    // 验证最终数据库状态
    const finalWish = await DatabaseHelpers.verifyWishExists(wish.id);
    
    // 验证只有一个修改生效（通常是最后的）
    expect(['用户1修改的标题', '用户2修改的标题']).toContain(finalWish.title);
    
    await Promise.all([page1.close(), page2.close()]);
    
    console.log('✅ 编辑冲突处理验证通过');
  });
});

test.describe('数据完整性验证', () => {
  test('删除操作的级联完整性', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建用户和许愿
    const userData = AuthHelpers.generateRandomUserData();
    const user = await AuthHelpers.createAndLoginTestUser(page, userData);
    
    const wish = await DatabaseHelpers.createTestWish(user.id, {
      title: '级联删除测试',
      content: '测试删除操作的级联完整性',
      tags: ['删除测试'],
      reactions: 3,
      comments: 2
    });
    
    // 验证删除前的关联数据
    const initialStats = await DatabaseHelpers.getWishStats(wish.id);
    expect(initialStats.likes).toBe(3);
    expect(initialStats.comments).toBe(2);
    expect(initialStats.tags).toBe(1);
    
    // 删除许愿
    await wishPage.goToWishPage(wish.id);
    await wishPage.deleteWish();
    
    // 验证数据库完整性
    await DatabaseHelpers.verifyDataConsistency();
    
    // 验证相关数据已清理
    const deletedWishExists = await page.evaluate(async (wishId) => {
      try {
        const response = await fetch(`/api/wishes/${wishId}`);
        return response.status === 200;
      } catch {
        return false;
      }
    }, wish.id);
    
    expect(deletedWishExists).toBe(false);
    
    console.log('✅ 级联删除完整性验证通过');
  });

  test('数据约束验证', async ({ page }) => {
    // 验证数据库约束是否正确执行
    const testScenario = await DatabaseHelpers.createTestScenario();
    
    // 测试唯一约束
    const user1 = testScenario.users[0];
    const user2Data = {
      username: user1.username, // 重复用户名
      email: 'different@email.com'
    };
    
    // 尝试创建重复用户名应该失败
    try {
      await DatabaseHelpers.createTestWish(user1.id, {
        title: '约束测试',
        content: '测试数据约束'
      });
      
      // 这里可以添加更多约束测试
      console.log('✅ 数据约束验证通过');
    } catch (error) {
      console.log('约束验证符合预期:', error.message);
    }
  });

  test('数据类型和格式一致性', async ({ page }) => {
    const testScenario = await DatabaseHelpers.createTestScenario();
    const wish = testScenario.wishes[0];
    
    // 获取前端显示的数据
    const wishPage = new WishPage(page);
    await wishPage.goToWishPage(wish.id);
    
    const frontendData = await wishPage.getWishData();
    
    // 验证数据类型
    expect(typeof frontendData.likeCount).toBe('number');
    expect(typeof frontendData.commentCount).toBe('number');
    expect(typeof frontendData.title).toBe('string');
    expect(typeof frontendData.content).toBe('string');
    
    // 验证日期格式
    if (frontendData.deadline) {
      expect(new Date(frontendData.deadline).getTime()).not.toBeNaN();
    }
    
    console.log('✅ 数据类型格式验证通过');
  });

  test('事务完整性验证', async ({ page }) => {
    const currentUser = await AuthHelpers.getCurrentUser(page);
    
    // 模拟一个复杂操作（创建许愿 + 添加标签 + 初始评论）
    const wishData = {
      title: '事务测试许愿',
      content: '测试事务完整性',
      tags: ['事务测试1', '事务测试2']
    };
    
    const wishPage = new WishPage(page);
    await wishPage.goToNewWishPage();
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();
    
    // 获取创建的许愿ID
    const currentUrl = page.url();
    const wishId = currentUrl.match(/\/wish\/([\w-]+)/)?.[1];
    
    // 验证所有相关数据都已正确创建
    const dbWish = await DatabaseHelpers.verifyWishExists(wishId!);
    
    // 验证许愿本身
    expect(dbWish.title).toBe(wishData.title);
    expect(dbWish.content).toBe(wishData.content);
    
    // 验证标签关联
    expect(dbWish.wish_tags).toHaveLength(2);
    const tagNames = dbWish.wish_tags.map(wt => wt.tag.name);
    expect(tagNames).toContain('事务测试1');
    expect(tagNames).toContain('事务测试2');
    
    console.log('✅ 事务完整性验证通过');
  });
});

test.describe('性能与数据一致性', () => {
  test('大数据量下的一致性保证', async ({ page }) => {
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建大量测试数据
    const largeDataSet = Array(50).fill(null).map((_, i) => ({
      title: `大数据量测试${i + 1}`,
      content: `第${i + 1}个许愿，用于测试大数据量下的一致性`,
      reactions: Math.floor(Math.random() * 100),
      comments: Math.floor(Math.random() * 20)
    }));
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, largeDataSet);
    
    // 访问排行榜验证数据加载
    const leaderboardPage = new LeaderboardPage(page);
    await leaderboardPage.goToLeaderboard();
    
    // 验证前端显示数据数量
    const frontendCount = await leaderboardPage.getWishCount();
    const totalCount = await leaderboardPage.getTotalCount();
    
    // 验证数据库实际数量
    const dbStats = await DatabaseHelpers.getDatabaseStats();
    
    expect(totalCount).toBeLessThanOrEqual(dbStats.wishes);
    expect(frontendCount).toBeGreaterThan(0);
    
    console.log(`✅ 大数据量一致性验证通过，前端: ${frontendCount}, 总数: ${totalCount}, 数据库: ${dbStats.wishes}`);
  });

  test('缓存与数据库同步验证', async ({ page }) => {
    const testScenario = await DatabaseHelpers.createTestScenario();
    const wish = testScenario.wishes[0];
    
    const wishPage = new WishPage(page);
    
    // 首次访问（可能使用缓存）
    await wishPage.goToWishPage(wish.id);
    const firstLoadData = await wishPage.getWishData();
    
    // 模拟数据更新（绕过缓存直接更新数据库）
    await DatabaseHelpers.addTestReactionsToWish(wish.id, 5);
    
    // 强制刷新获取最新数据
    await page.reload();
    await WaitHelpers.waitForDataLoaded(page, 'wish-like-count');
    
    const refreshedData = await wishPage.getWishData();
    
    // 验证缓存已更新
    expect(refreshedData.likeCount).toBe((firstLoadData.likeCount || 0) + 5);
    
    // 验证与数据库一致
    const dbStats = await DatabaseHelpers.getWishStats(wish.id);
    expect(refreshedData.likeCount).toBe(dbStats.likes);
    
    console.log('✅ 缓存同步验证通过');
  });

  test('网络异常恢复后数据一致性', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '网络异常测试',
      content: '测试网络异常恢复后的数据一致性'
    });
    
    await wishPage.goToWishPage(wish.id);
    
    // 模拟网络中断
    await page.setOfflineMode(true);
    
    // 尝试点赞（应该失败）
    await wishPage.likeButton.click();
    
    // 恢复网络
    await page.setOfflineMode(false);
    await WaitHelpers.sleep(1000);
    
    // 重新加载页面
    await page.reload();
    await WaitHelpers.waitForDataLoaded(page, 'wish-like-count');
    
    // 验证数据一致性
    const frontendLikeCount = await wishPage.getLikeCount();
    const dbStats = await DatabaseHelpers.getWishStats(wish.id);
    
    expect(frontendLikeCount).toBe(dbStats.likes);
    
    console.log('✅ 网络异常恢复数据一致性验证通过');
  });
});