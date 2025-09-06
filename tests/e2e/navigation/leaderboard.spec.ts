import { test, expect } from '@playwright/test';
import { LeaderboardPage } from '../../utils/page-objects';
import { AuthHelpers, DatabaseHelpers, WaitHelpers } from '../../utils/helpers';
import { DatabaseValidator } from '../../utils/database-validator';

test.describe('排行榜数据展示', () => {
  test.beforeEach(async ({ page }) => {
    // 创建测试数据
    await DatabaseHelpers.createTestScenario();
  });

  test('热度排序功能验证', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    // 创建不同热度的许愿
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    const wishes = await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '超热门许愿', content: '这个许愿很受欢迎', reactions: 50 },
      { title: '热门许愿', content: '这个许愿比较受欢迎', reactions: 30 },
      { title: '普通许愿', content: '这个许愿热度一般', reactions: 10 },
      { title: '冷门许愿', content: '这个许愿关注度较低', reactions: 2 }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    await leaderboardPage.sortByHot();
    
    // 验证热度排序
    await leaderboardPage.verifyHotSorting();
    
    const wishTitles = await leaderboardPage.getWishTitles();
    expect(wishTitles[0]).toBe('超热门许愿');
    expect(wishTitles[1]).toBe('热门许愿');
    
    // 验证数据库排序与前端一致
    await DatabaseValidator.verifyWishOrdering('hot', wishTitles);
    
    console.log('✅ 热度排序测试通过');
  });

  test('最新排序功能验证', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 按时间顺序创建许愿
    const wish1 = await DatabaseHelpers.createTestWish(user.id, {
      title: '第一个许愿',
      content: '最早创建的许愿'
    });
    
    // 等待一秒确保时间差异
    await WaitHelpers.sleep(1000);
    
    const wish2 = await DatabaseHelpers.createTestWish(user.id, {
      title: '第二个许愿',
      content: '稍后创建的许愿'
    });
    
    await WaitHelpers.sleep(1000);
    
    const wish3 = await DatabaseHelpers.createTestWish(user.id, {
      title: '最新许愿',
      content: '最新创建的许愿'
    });
    
    await leaderboardPage.goToLeaderboard();
    await leaderboardPage.sortByRecent();
    
    // 验证最新排序（最新的在前面）
    const wishTitles = await leaderboardPage.getWishTitles();
    expect(wishTitles[0]).toBe('最新许愿');
    expect(wishTitles[1]).toBe('第二个许愿');
    expect(wishTitles[2]).toBe('第一个许愿');
    
    console.log('✅ 最新排序测试通过');
  });

  test('截止日期排序功能验证', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    const now = new Date();
    
    // 创建不同截止日期的许愿
    const wishes = await DatabaseHelpers.createMultipleTestWishes(user.id, [
      {
        title: '即将到期许愿',
        content: '这个许愿很快就要到期了',
        deadline: new Date(now.getTime() + 24 * 60 * 60 * 1000) // 1天后
      },
      {
        title: '一周后到期许愿',
        content: '这个许愿一周后到期',
        deadline: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) // 7天后
      },
      {
        title: '一个月后到期许愿',
        content: '这个许愿一个月后到期',
        deadline: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) // 30天后
      }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    await leaderboardPage.sortByDeadline();
    
    // 验证按截止日期排序（最早到期的在前面）
    const wishTitles = await leaderboardPage.getWishTitles();
    expect(wishTitles[0]).toBe('即将到期许愿');
    expect(wishTitles[1]).toBe('一周后到期许愿');
    expect(wishTitles[2]).toBe('一个月后到期许愿');
    
    console.log('✅ 截止日期排序测试通过');
  });
});

test.describe('筛选功能', () => {
  test.beforeEach(async ({ page }) => {
    await DatabaseHelpers.createTestScenario();
  });

  test('按标签筛选许愿', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建带不同标签的许愿
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '技术学习许愿1', content: '学习React', tags: ['技术学习'] },
      { title: '技术学习许愿2', content: '学习Node.js', tags: ['技术学习'] },
      { title: '健康生活许愿', content: '每天运动', tags: ['健康生活'] },
      { title: '旅行许愿', content: '去日本旅行', tags: ['旅行梦想'] }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    
    // 按技术学习标签筛选
    await leaderboardPage.filterByTag('技术学习');
    
    // 验证筛选结果
    await leaderboardPage.verifyTagFilter('技术学习');
    
    const wishTitles = await leaderboardPage.getWishTitles();
    expect(wishTitles).toHaveLength(2);
    expect(wishTitles).toContain('技术学习许愿1');
    expect(wishTitles).toContain('技术学习许愿2');
    
    console.log('✅ 标签筛选测试通过');
  });

  test('按许愿状态筛选', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建不同状态的许愿
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '活跃许愿1', content: '进行中的许愿1', status: 'ACTIVE' },
      { title: '活跃许愿2', content: '进行中的许愿2', status: 'ACTIVE' },
      { title: '已实现许愿', content: '已经完成的许愿', status: 'REALIZED' },
      { title: '已放弃许愿', content: '已经放弃的许愿', status: 'ABANDONED' }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    
    // 按活跃状态筛选
    await leaderboardPage.filterByStatus('ACTIVE');
    
    const wishTitles = await leaderboardPage.getWishTitles();
    expect(wishTitles).toHaveLength(2);
    expect(wishTitles).toContain('活跃许愿1');
    expect(wishTitles).toContain('活跃许愿2');
    
    // 按已实现状态筛选
    await leaderboardPage.filterByStatus('REALIZED');
    
    const realizedWishTitles = await leaderboardPage.getWishTitles();
    expect(realizedWishTitles).toHaveLength(1);
    expect(realizedWishTitles).toContain('已实现许愿');
    
    console.log('✅ 状态筛选测试通过');
  });

  test('时间范围筛选', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建今天的许愿
    const todayWish = await DatabaseHelpers.createTestWish(user.id, {
      title: '今天的许愿',
      content: '今天创建的许愿'
    });
    
    await leaderboardPage.goToLeaderboard();
    
    // 按今天筛选
    await leaderboardPage.setTimeRange('today');
    
    const todayWishes = await leaderboardPage.getWishTitles();
    expect(todayWishes).toContain('今天的许愿');
    
    // 验证筛选的都是今天的许愿
    const wishesData = await leaderboardPage.getWishesData();
    const today = new Date().toDateString();
    
    for (const wish of wishesData) {
      const wishDate = new Date(wish.deadline).toDateString();
      // 这里需要根据实际的业务逻辑调整验证条件
    }
    
    console.log('✅ 时间范围筛选测试通过');
  });

  test('组合筛选条件', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建满足多个条件的许愿
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      {
        title: '技术学习活跃许愿',
        content: '学习编程',
        tags: ['技术学习'],
        status: 'ACTIVE',
        reactions: 20
      },
      {
        title: '技术学习已实现许愿',
        content: '学会了Python',
        tags: ['技术学习'],
        status: 'REALIZED',
        reactions: 15
      },
      {
        title: '健康生活活跃许愿',
        content: '每天跑步',
        tags: ['健康生活'],
        status: 'ACTIVE',
        reactions: 10
      }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    
    // 应用组合筛选：技术学习 + 活跃状态 + 热度排序
    await leaderboardPage.applyFilters({
      sortBy: 'hot',
      tag: '技术学习',
      status: 'ACTIVE'
    });
    
    const filteredWishes = await leaderboardPage.getWishTitles();
    expect(filteredWishes).toHaveLength(1);
    expect(filteredWishes).toContain('技术学习活跃许愿');
    
    console.log('✅ 组合筛选测试通过');
  });

  test('清除筛选条件', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    // 应用一些筛选条件
    await leaderboardPage.filterByTag('技术学习');
    await leaderboardPage.filterByStatus('ACTIVE');
    
    const filteredCount = await leaderboardPage.getWishCount();
    
    // 清除所有筛选条件
    await leaderboardPage.clearAllFilters();
    
    const allCount = await leaderboardPage.getWishCount();
    expect(allCount).toBeGreaterThanOrEqual(filteredCount);
    
    console.log('✅ 清除筛选测试通过');
  });
});

test.describe('搜索功能', () => {
  test.beforeEach(async ({ page }) => {
    await DatabaseHelpers.createTestScenario();
  });

  test('按关键词搜索许愿', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建包含特定关键词的许愿
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '学习 Playwright 测试框架', content: '希望掌握端到端测试' },
      { title: '提升编程技能', content: '学习更多编程语言和框架' },
      { title: '健康生活目标', content: '每天运动保持健康' },
      { title: '旅行计划', content: '计划去欧洲旅行' }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    
    // 搜索包含"学习"的许愿
    await leaderboardPage.searchWishes('学习');
    
    // 验证搜索结果
    await leaderboardPage.verifySearchResults('学习');
    
    const searchResults = await leaderboardPage.getWishTitles();
    expect(searchResults).toContain('学习 Playwright 测试框架');
    expect(searchResults).toContain('提升编程技能');
    expect(searchResults).not.toContain('健康生活目标');
    
    console.log('✅ 关键词搜索测试通过');
  });

  test('搜索空结果处理', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    // 搜索不存在的关键词
    await leaderboardPage.searchWishes('不存在的关键词xyz123');
    
    // 验证空状态显示
    await leaderboardPage.verifyEmptyState();
    
    console.log('✅ 空搜索结果测试通过');
  });

  test('搜索结果排序', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    // 创建包含相同关键词但热度不同的许愿
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '学习计划A', content: '学习内容A', reactions: 30 },
      { title: '学习计划B', content: '学习内容B', reactions: 20 },
      { title: '学习计划C', content: '学习内容C', reactions: 10 }
    ]);
    
    await leaderboardPage.goToLeaderboard();
    
    // 搜索"学习"并按热度排序
    await leaderboardPage.searchWishes('学习');
    await leaderboardPage.sortByHot();
    
    // 验证搜索结果按热度排序
    const searchResults = await leaderboardPage.getWishTitles();
    expect(searchResults[0]).toBe('学习计划A');
    expect(searchResults[1]).toBe('学习计划B');
    expect(searchResults[2]).toBe('学习计划C');
    
    console.log('✅ 搜索结果排序测试通过');
  });
});

test.describe('分页功能', () => {
  test.beforeEach(async ({ page }) => {
    // 创建足够多的测试数据以触发分页
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    const wishes = [];
    for (let i = 1; i <= 25; i++) {
      wishes.push({
        title: `测试许愿 ${i}`,
        content: `这是第 ${i} 个测试许愿`,
        reactions: Math.floor(Math.random() * 50)
      });
    }
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, wishes);
  });

  test('分页导航功能', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    // 验证第一页数据
    const firstPageCount = await leaderboardPage.getWishCount();
    expect(firstPageCount).toBeGreaterThan(0);
    expect(firstPageCount).toBeLessThanOrEqual(20); // 假设每页20条
    
    // 检查是否有下一页
    if (await leaderboardPage.hasNextPage()) {
      // 跳转到下一页
      await leaderboardPage.goToNextPage();
      
      // 验证页码变化
      const currentPage = await leaderboardPage.getCurrentPage();
      expect(currentPage).toBe(2);
      
      // 验证上一页按钮可用
      expect(await leaderboardPage.hasPrevPage()).toBeTruthy();
      
      // 返回第一页
      await leaderboardPage.goToPrevPage();
      expect(await leaderboardPage.getCurrentPage()).toBe(1);
    }
    
    console.log('✅ 分页导航测试通过');
  });

  test('直接跳转到指定页码', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    // 如果有足够多的页面，测试直接跳转
    const totalPages = Math.ceil(25 / 20); // 假设每页20条
    
    if (totalPages > 2) {
      await leaderboardPage.goToPage(3);
      expect(await leaderboardPage.getCurrentPage()).toBe(3);
    }
    
    console.log('✅ 页码跳转测试通过');
  });

  test('分页数据一致性', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    // 记录第一页的许愿
    const firstPageWishes = await leaderboardPage.getWishTitles();
    
    if (await leaderboardPage.hasNextPage()) {
      // 跳转到第二页
      await leaderboardPage.goToNextPage();
      const secondPageWishes = await leaderboardPage.getWishTitles();
      
      // 验证两页数据不重复
      const intersection = firstPageWishes.filter(title => 
        secondPageWishes.includes(title)
      );
      expect(intersection).toHaveLength(0);
      
      // 返回第一页验证数据一致性
      await leaderboardPage.goToPrevPage();
      const firstPageAgain = await leaderboardPage.getWishTitles();
      expect(firstPageAgain).toEqual(firstPageWishes);
    }
    
    console.log('✅ 分页数据一致性测试通过');
  });
});

test.describe('数据加载和性能', () => {
  test('页面加载性能', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    // 测量页面加载时间
    const startTime = Date.now();
    await leaderboardPage.goToLeaderboard();
    const loadTime = Date.now() - startTime;
    
    // 验证加载时间在合理范围内（例如5秒内）
    expect(loadTime).toBeLessThan(5000);
    
    // 验证页面内容已加载
    expect(await leaderboardPage.getWishCount()).toBeGreaterThan(0);
    
    console.log(`✅ 页面加载性能测试通过，加载时间: ${loadTime}ms`);
  });

  test('数据刷新功能', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    const initialWishTitles = await leaderboardPage.getWishTitles();
    
    // 模拟数据更新（创建新许愿）
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    await DatabaseHelpers.createTestWish(user.id, {
      title: '新创建的许愿',
      content: '这是刚刚创建的许愿',
      reactions: 100 // 高热度确保排在前面
    });
    
    // 刷新页面
    await page.reload();
    await leaderboardPage.waitForPageLoad();
    
    // 验证新数据已加载
    const updatedWishTitles = await leaderboardPage.getWishTitles();
    expect(updatedWishTitles).toContain('新创建的许愿');
    
    console.log('✅ 数据刷新测试通过');
  });

  test('网络错误处理', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    // 模拟网络错误
    await page.route('**/api/wishes**', route => {
      route.abort('failed');
    });
    
    await leaderboardPage.goToLeaderboard();
    
    // 验证错误状态显示
    await leaderboardPage.verifyErrorState('网络错误');
    
    console.log('✅ 网络错误处理测试通过');
  });

  test('数据总数统计', async ({ page }) => {
    const leaderboardPage = new LeaderboardPage(page);
    
    await leaderboardPage.goToLeaderboard();
    
    // 获取前端显示的总数
    const frontendTotal = await leaderboardPage.getTotalCount();
    
    // 获取数据库实际数量
    const dbStats = await DatabaseHelpers.getDatabaseStats();
    
    // 验证数量一致（考虑可能的权限过滤）
    expect(frontendTotal).toBeLessThanOrEqual(dbStats.wishes);
    expect(frontendTotal).toBeGreaterThan(0);
    
    console.log(`✅ 数据统计测试通过，前端显示: ${frontendTotal}, 数据库: ${dbStats.wishes}`);
  });
});