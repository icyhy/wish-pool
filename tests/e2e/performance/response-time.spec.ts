import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { WishPage } from '../../utils/page-objects/wish-page';
import { LeaderboardPage } from '../../utils/page-objects/leaderboard-page';
import { TestDataManager } from '../../utils';

/**
 * 响应时间性能测试套件
 * 测试各个功能模块的响应时间是否符合预期
 */
test.describe('响应时间性能测试', () => {
  let authPage: AuthPage;
  let wishPage: WishPage;
  let leaderboardPage: LeaderboardPage;
  let testUser: any;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    wishPage = new WishPage(page);
    leaderboardPage = new LeaderboardPage(page);
    
    // 创建测试用户
    testUser = await TestDataManager.createTestUser({
      username: 'perfuser',
      email: 'perf@example.com'
    });
    
    // 创建一些测试数据以模拟真实环境
    await TestDataManager.createTestScenario();
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试用户登录响应时间
   */
  test('用户登录响应时间 < 500ms', async ({ page }) => {
    const startTime = Date.now();
    
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    
    await authPage.submitLogin();
    
    // 等待登录完成
    await expect(page).toHaveURL('/');
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`登录响应时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(500);
  });

  /**
   * 测试许愿列表加载响应时间
   */
  test('许愿列表加载响应时间 < 1000ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    const startTime = Date.now();
    
    // 访问首页许愿列表
    await page.goto('/');
    
    // 等待许愿列表加载完成
    await expect(page.locator('[data-testid=\"wish-list\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"loading-spinner\"]')).not.toBeVisible();
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`许愿列表加载时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(1000);
  });

  /**
   * 测试许愿详情页响应时间
   */
  test('许愿详情页加载响应时间 < 800ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 创建测试许愿
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '性能测试许愿',
      content: '用于测试详情页加载性能的许愿'
    });
    
    // 添加一些评论和反应来模拟真实数据
    await TestDataManager.addTestCommentsToWish(wish.id, testUser.id, 5);
    await TestDataManager.addTestReactionsToWish(wish.id, 10);
    
    const startTime = Date.now();
    
    // 访问许愿详情页
    await page.goto(`/wish/${wish.id}`);
    
    // 等待页面加载完成
    await expect(page.locator('[data-testid=\"wish-title\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"wish-content\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"comment-section\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"loading-spinner\"]')).not.toBeVisible();
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`许愿详情页加载时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(800);
  });

  /**
   * 测试许愿创建响应时间
   */
  test('许愿创建响应时间 < 1500ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 访问创建页面
    await wishPage.navigateToCreateWish();
    
    const wishData = {
      title: '性能测试新许愿',
      content: '测试许愿创建性能的详细内容，包含足够的文字来模拟真实使用场景',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      tags: ['性能测试', '自动化', 'Playwright']
    };
    
    await wishPage.fillWishForm(wishData);
    
    const startTime = Date.now();
    
    // 提交许愿
    await wishPage.submitWish();
    
    // 等待创建完成并跳转到详情页
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText(wishData.title);
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`许愿创建时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(1500);
  });

  /**
   * 测试搜索功能响应时间
   */
  test('搜索功能响应时间 < 1200ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    await page.goto('/');
    
    const startTime = Date.now();
    
    // 执行搜索
    await page.fill('[data-testid=\"search-input\"]', '学习');
    await page.click('[data-testid=\"search-button\"]');
    
    // 等待搜索结果加载
    await expect(page.locator('[data-testid=\"search-results\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"loading-spinner\"]')).not.toBeVisible();
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`搜索响应时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(1200);
  });

  /**
   * 测试排行榜加载响应时间
   */
  test('排行榜页面加载响应时间 < 1000ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    const startTime = Date.now();
    
    // 访问排行榜页面
    await page.goto('/leaderboard');
    
    // 等待排行榜加载完成
    await expect(page.locator('[data-testid=\"leaderboard-list\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"loading-spinner\"]')).not.toBeVisible();
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`排行榜加载时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(1000);
  });

  /**
   * 测试社交互动响应时间
   */
  test('点赞操作响应时间 < 300ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 创建测试许愿
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '点赞测试许愿',
      content: '用于测试点赞性能的许愿'
    });
    
    await page.goto(`/wish/${wish.id}`);
    
    const startTime = Date.now();
    
    // 执行点赞操作
    await page.click('[data-testid=\"like-button\"]');
    
    // 等待点赞状态更新
    await expect(page.locator('[data-testid=\"like-button\"]')).toHaveAttribute('data-liked', 'true');
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`点赞操作时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(300);
  });

  /**
   * 测试评论发表响应时间
   */
  test('评论发表响应时间 < 500ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 创建测试许愿
    const wish = await TestDataManager.createTestWish(testUser.id, {
      title: '评论测试许愿',
      content: '用于测试评论性能的许愿'
    });
    
    await page.goto(`/wish/${wish.id}`);
    
    const commentContent = '这是一条性能测试评论，内容足够详细以模拟真实使用场景。';
    
    // 填写评论内容
    await page.fill('[data-testid=\"comment-input\"]', commentContent);
    
    const startTime = Date.now();
    
    // 提交评论
    await page.click('[data-testid=\"submit-comment-button\"]');
    
    // 等待评论出现
    await expect(page.locator('[data-testid=\"comment-item\"]').last()).toContainText(commentContent);
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`评论发表时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(500);
  });

  /**
   * 测试页面导航响应时间
   */
  test('页面间导航响应时间 < 400ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 从首页导航到排行榜
    await page.goto('/');
    
    const startTime = Date.now();
    
    await page.click('[data-testid=\"nav-leaderboard\"]');
    
    // 等待导航完成
    await expect(page).toHaveURL('/leaderboard');
    await expect(page.locator('[data-testid=\"leaderboard-list\"]')).toBeVisible();
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`页面导航时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(400);
  });

  /**
   * 测试数据分页加载响应时间
   */
  test('分页加载响应时间 < 600ms', async ({ page }) => {
    // 先登录
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 创建足够的测试数据以触发分页
    const wishes = [];
    for (let i = 0; i < 25; i++) {
      const wish = await TestDataManager.createTestWish(testUser.id, {
        title: `分页测试许愿 ${i + 1}`,
        content: `第 ${i + 1} 个用于分页测试的许愿`
      });
      wishes.push(wish);
    }
    
    await page.goto('/');
    
    // 等待第一页加载
    await expect(page.locator('[data-testid=\"wish-list\"]')).toBeVisible();
    
    const startTime = Date.now();
    
    // 点击下一页
    await page.click('[data-testid=\"next-page-button\"]');
    
    // 等待新页面数据加载
    await expect(page.locator('[data-testid=\"loading-spinner\"]')).not.toBeVisible();
    await expect(page.locator('[data-testid=\"wish-list\"]')).toBeVisible();
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    console.log(`分页加载时间: ${responseTime}ms`);
    expect(responseTime).toBeLessThan(600);
  });
});

/**
 * 资源加载性能测试套件
 * 测试静态资源和API的加载性能
 */
test.describe('资源加载性能测试', () => {
  test.beforeEach(async () => {
    await TestDataManager.cleanup();
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试首页资源加载时间
   */
  test('首页资源加载时间分析', async ({ page }) => {
    // 监听网络请求
    const requests: any[] = [];
    page.on('request', request => {
      requests.push({
        url: request.url(),
        method: request.method(),
        startTime: Date.now()
      });
    });
    
    const responses: any[] = [];
    page.on('response', response => {
      responses.push({
        url: response.url(),
        status: response.status(),
        endTime: Date.now()
      });
    });
    
    const startTime = Date.now();
    
    // 访问首页
    await page.goto('/');
    
    // 等待页面完全加载
    await page.waitForLoadState('networkidle');
    
    const endTime = Date.now();
    const totalLoadTime = endTime - startTime;
    
    console.log(`首页总加载时间: ${totalLoadTime}ms`);
    console.log(`总请求数: ${requests.length}`);
    console.log(`成功响应数: ${responses.filter(r => r.status < 400).length}`);
    
    // 分析慢请求
    const slowRequests = responses.filter(r => {
      const matchingRequest = requests.find(req => req.url === r.url);
      if (matchingRequest) {
        const duration = r.endTime - matchingRequest.startTime;
        return duration > 1000; // 超过1秒的请求
      }
      return false;
    });
    
    if (slowRequests.length > 0) {
      console.log('慢请求:', slowRequests.map(r => r.url));
    }
    
    // 首页加载时间应该在合理范围内
    expect(totalLoadTime).toBeLessThan(3000);
    
    // 不应该有太多失败的请求
    const failedRequests = responses.filter(r => r.status >= 400);
    expect(failedRequests.length).toBeLessThan(3);
  });

  /**
   * 测试API响应时间
   */
  test('API响应时间性能', async ({ page }) => {
    const testUser = await TestDataManager.createTestUser({
      username: 'apitest',
      email: 'api@example.com'
    });
    
    // 创建一些测试数据
    for (let i = 0; i < 5; i++) {
      await TestDataManager.createTestWish(testUser.id, {
        title: `API测试许愿 ${i + 1}`,
        content: `第 ${i + 1} 个API测试许愿`
      });
    }
    
    // 测试许愿列表API
    const startTime1 = Date.now();
    const wishesResponse = await page.request.get('/api/wishes');
    const endTime1 = Date.now();
    
    expect(wishesResponse.ok()).toBeTruthy();
    const wishesTime = endTime1 - startTime1;
    console.log(`许愿列表API响应时间: ${wishesTime}ms`);
    expect(wishesTime).toBeLessThan(500);
    
    // 测试用户API
    const startTime2 = Date.now();
    const userResponse = await page.request.get(`/api/users/${testUser.id}`);
    const endTime2 = Date.now();
    
    expect(userResponse.ok()).toBeTruthy();
    const userTime = endTime2 - startTime2;
    console.log(`用户API响应时间: ${userTime}ms`);
    expect(userTime).toBeLessThan(300);
  });

  /**
   * 测试图片加载性能
   */
  test('图片资源加载性能', async ({ page }) => {
    const testUser = await TestDataManager.createTestUser({
      username: 'imagetest',
      email: 'image@example.com'
    });
    
    // 监听图片加载
    const imageLoads: any[] = [];
    page.on('response', response => {
      if (response.url().match(/\\.(jpg|jpeg|png|gif|webp)$/i)) {
        imageLoads.push({
          url: response.url(),
          size: response.headers()['content-length'],
          loadTime: Date.now()
        });
      }
    });
    
    const startTime = Date.now();
    
    // 访问包含用户头像的页面
    await page.goto('/profile');
    
    // 等待图片加载完成
    await page.waitForLoadState('networkidle');
    
    const endTime = Date.now();
    const totalTime = endTime - startTime;
    
    console.log(`页面总加载时间: ${totalTime}ms`);
    console.log(`图片加载数量: ${imageLoads.length}`);
    
    // 验证图片加载性能
    expect(totalTime).toBeLessThan(2000);
    
    // 检查是否有过大的图片
    const largeImages = imageLoads.filter(img => {
      const size = parseInt(img.size || '0');
      return size > 500000; // 超过500KB的图片
    });
    
    if (largeImages.length > 0) {
      console.warn('发现大尺寸图片:', largeImages.map(img => `${img.url} (${img.size} bytes)`));
    }
  });
});"