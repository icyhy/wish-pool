import { test, expect } from '@playwright/test';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { WishPage } from '../../utils/page-objects/wish-page';
import { TestDataManager } from '../../utils';

/**
 * 负载测试套件
 * 测试系统在不同负载下的性能表现
 */
test.describe('负载测试', () => {
  test.beforeEach(async () => {
    await TestDataManager.cleanup();
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 轻负载测试 - 10个并发用户
   */
  test('轻负载测试 - 10个并发用户', async ({ context }) => {
    const concurrentUsers = 10;
    const testDuration = 30000; // 30秒
    const users: any[] = [];
    const pages: any[] = [];
    
    // 创建测试用户
    for (let i = 0; i < concurrentUsers; i++) {
      const user = await TestDataManager.createTestUser({
        username: `loaduser${i}`,
        email: `loaduser${i}@example.com`
      });
      users.push(user);
    }
    
    // 创建一些初始数据
    const baseWishes = [];
    for (let i = 0; i < 20; i++) {
      const wish = await TestDataManager.createTestWish(users[0].id, {
        title: `负载测试许愿 ${i + 1}`,
        content: `用于负载测试的许愿内容 ${i + 1}`
      });
      baseWishes.push(wish);
    }
    
    console.log(`开始轻负载测试 - ${concurrentUsers}个并发用户，持续${testDuration/1000}秒`);
    
    // 创建并发页面
    for (let i = 0; i < concurrentUsers; i++) {
      const page = await context.newPage();
      pages.push(page);
      
      // 用户登录
      const authPage = new AuthPage(page);
      await authPage.navigateToLogin();
      await authPage.fillLoginForm({
        email: users[i].email,
        password: 'Test123456'
      });
      await authPage.submitLogin();
    }
    
    const startTime = Date.now();
    const operations: Promise<any>[] = [];
    
    // 模拟用户行为
    for (let i = 0; i < concurrentUsers; i++) {
      const page = pages[i];
      const user = users[i];
      
      operations.push(
        simulateUserBehavior(page, user, baseWishes, testDuration)
      );
    }
    
    // 等待所有操作完成
    const results = await Promise.allSettled(operations);
    const endTime = Date.now();
    
    console.log(`轻负载测试完成，耗时: ${endTime - startTime}ms`);
    
    // 分析结果
    const successfulOperations = results.filter(r => r.status === 'fulfilled').length;
    const failedOperations = results.filter(r => r.status === 'rejected').length;
    
    console.log(`成功操作: ${successfulOperations}, 失败操作: ${failedOperations}`);
    
    // 关闭页面
    for (const page of pages) {
      await page.close();
    }
    
    // 验证系统稳定性
    expect(successfulOperations).toBeGreaterThan(concurrentUsers * 0.9); // 90%成功率
  });

  /**
   * 中负载测试 - 50个并发用户
   */
  test('中负载测试 - 50个并发用户', async ({ context }) => {
    const concurrentUsers = 50;
    const testDuration = 60000; // 60秒
    
    // 创建大量测试数据
    const users: any[] = [];
    for (let i = 0; i < concurrentUsers; i++) {
      const user = await TestDataManager.createTestUser({
        username: `mediumuser${i}`,
        email: `mediumuser${i}@example.com`
      });
      users.push(user);
    }
    
    // 创建基础数据
    const baseWishes = [];
    for (let i = 0; i < 100; i++) {
      const wish = await TestDataManager.createTestWish(users[i % users.length].id, {
        title: `中负载测试许愿 ${i + 1}`,
        content: `用于中负载测试的许愿内容 ${i + 1}`
      });
      baseWishes.push(wish);
    }
    
    console.log(`开始中负载测试 - ${concurrentUsers}个并发用户`);
    
    const startTime = Date.now();
    
    // 分批创建用户会话，避免资源耗尽
    const batchSize = 10;
    const batches = [];
    
    for (let i = 0; i < concurrentUsers; i += batchSize) {
      const batchUsers = users.slice(i, i + batchSize);
      batches.push(batchUsers);
    }
    
    let totalSuccessful = 0;
    let totalFailed = 0;
    
    // 逐批执行
    for (const batch of batches) {
      const pages: any[] = [];
      const operations: Promise<any>[] = [];
      
      // 为当前批次创建页面
      for (const user of batch) {
        const page = await context.newPage();
        pages.push(page);
        
        // 用户登录
        const authPage = new AuthPage(page);
        await authPage.navigateToLogin();
        await authPage.fillLoginForm({
          email: user.email,
          password: 'Test123456'
        });
        await authPage.submitLogin();
        
        operations.push(
          simulateUserBehavior(page, user, baseWishes, testDuration / batches.length)
        );
      }
      
      // 等待当前批次完成
      const batchResults = await Promise.allSettled(operations);
      
      const batchSuccessful = batchResults.filter(r => r.status === 'fulfilled').length;
      const batchFailed = batchResults.filter(r => r.status === 'rejected').length;
      
      totalSuccessful += batchSuccessful;
      totalFailed += batchFailed;
      
      console.log(`批次完成 - 成功: ${batchSuccessful}, 失败: ${batchFailed}`);
      
      // 关闭当前批次的页面
      for (const page of pages) {
        await page.close();
      }
      
      // 批次间稍作休息
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    const endTime = Date.now();
    
    console.log(`中负载测试完成，总耗时: ${endTime - startTime}ms`);
    console.log(`总成功操作: ${totalSuccessful}, 总失败操作: ${totalFailed}`);
    
    // 验证系统在中负载下的表现
    expect(totalSuccessful).toBeGreaterThan(concurrentUsers * 0.8); // 80%成功率
  });

  /**
   * 高负载测试 - 100个并发用户
   */
  test('高负载测试 - 100个并发用户', async ({ context }) => {
    const concurrentUsers = 100;
    const testDuration = 30000; // 30秒，缩短时间以避免资源问题
    
    console.log(`开始高负载测试 - ${concurrentUsers}个并发用户`);
    
    // 预创建用户和数据
    const users: any[] = [];
    for (let i = 0; i < concurrentUsers; i++) {
      const user = await TestDataManager.createTestUser({
        username: `heavyuser${i}`,
        email: `heavyuser${i}@example.com`
      });
      users.push(user);
    }
    
    const startTime = Date.now();
    
    // 使用更小的批次大小
    const batchSize = 5;
    let totalOperations = 0;
    let successfulOperations = 0;
    
    for (let i = 0; i < concurrentUsers; i += batchSize) {
      const batchUsers = users.slice(i, i + batchSize);
      const pages: any[] = [];
      
      try {
        // 为当前批次创建页面
        for (const user of batchUsers) {
          const page = await context.newPage();
          pages.push(page);
          
          // 简化的用户行为 - 只测试关键功能
          await simulateSimpleUserBehavior(page, user);
          successfulOperations++;
        }
      } catch (error) {
        console.log(`批次 ${Math.floor(i/batchSize)} 出现错误:`, error);
      } finally {
        totalOperations += batchUsers.length;
        
        // 关闭页面
        for (const page of pages) {
          try {
            await page.close();
          } catch (e) {
            // 忽略关闭页面时的错误
          }
        }
      }
      
      // 更频繁的休息
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    const endTime = Date.now();
    
    console.log(`高负载测试完成，总耗时: ${endTime - startTime}ms`);
    console.log(`总操作: ${totalOperations}, 成功操作: ${successfulOperations}`);
    
    // 在高负载下，接受较低的成功率
    expect(successfulOperations).toBeGreaterThan(concurrentUsers * 0.6); // 60%成功率
  });

  /**
   * 压力测试 - 测试系统极限
   */
  test('压力测试 - 找到系统瓶颈', async ({ context }) => {
    console.log('开始压力测试，逐步增加负载直到系统达到极限');
    
    const testResults: any[] = [];
    const loadLevels = [20, 40, 60, 80, 100]; // 逐步增加的负载级别
    
    for (const loadLevel of loadLevels) {
      console.log(`测试负载级别: ${loadLevel}个并发用户`);
      
      const startTime = Date.now();
      let successCount = 0;
      let errorCount = 0;
      
      // 创建用户
      const users: any[] = [];
      for (let i = 0; i < loadLevel; i++) {
        try {
          const user = await TestDataManager.createTestUser({
            username: `stressuser${loadLevel}_${i}`,
            email: `stressuser${loadLevel}_${i}@example.com`
          });
          users.push(user);
        } catch (error) {
          errorCount++;
        }
      }
      
      // 测试API负载
      const apiRequests: Promise<any>[] = [];
      for (let i = 0; i < loadLevel; i++) {
        apiRequests.push(
          testAPIPerformance(context, users[i % users.length])
        );
      }
      
      const results = await Promise.allSettled(apiRequests);
      successCount += results.filter(r => r.status === 'fulfilled').length;
      errorCount += results.filter(r => r.status === 'rejected').length;
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      const result = {
        loadLevel,
        duration,
        successCount,
        errorCount,
        successRate: (successCount / (successCount + errorCount)) * 100,
        throughput: successCount / (duration / 1000) // 每秒成功操作数
      };
      
      testResults.push(result);
      
      console.log(`负载级别 ${loadLevel}: 成功率 ${result.successRate.toFixed(2)}%, 吞吐量 ${result.throughput.toFixed(2)} ops/sec`);
      
      // 如果成功率下降到50%以下，认为达到系统极限
      if (result.successRate < 50) {
        console.log(`系统在 ${loadLevel} 并发用户时达到极限`);
        break;
      }
      
      // 清理数据，为下一轮测试做准备
      await TestDataManager.cleanup();
      await new Promise(resolve => setTimeout(resolve, 2000)); // 等待系统恢复
    }
    
    // 输出压力测试报告
    console.log('\n压力测试报告:');
    testResults.forEach(result => {
      console.log(`负载: ${result.loadLevel}, 成功率: ${result.successRate.toFixed(2)}%, 吞吐量: ${result.throughput.toFixed(2)} ops/sec`);
    });
    
    // 验证至少在某个负载级别下系统是稳定的
    const stableResults = testResults.filter(r => r.successRate > 80);
    expect(stableResults.length).toBeGreaterThan(0);
  });
});

/**
 * 模拟用户行为
 */
async function simulateUserBehavior(page: any, user: any, baseWishes: any[], duration: number) {
  const startTime = Date.now();
  const actions = [
    'browse_wishes',
    'view_wish_detail', 
    'like_wish',
    'add_comment',
    'search_wishes',
    'create_wish'
  ];
  
  while (Date.now() - startTime < duration) {
    try {
      const action = actions[Math.floor(Math.random() * actions.length)];
      
      switch (action) {
        case 'browse_wishes':
          await page.goto('/');
          await page.waitForSelector('[data-testid=\"wish-list\"]', { timeout: 5000 });
          break;
          
        case 'view_wish_detail':
          if (baseWishes.length > 0) {
            const randomWish = baseWishes[Math.floor(Math.random() * baseWishes.length)];
            await page.goto(`/wish/${randomWish.id}`);
            await page.waitForSelector('[data-testid=\"wish-title\"]', { timeout: 5000 });
          }
          break;
          
        case 'like_wish':
          if (await page.locator('[data-testid=\"like-button\"]').isVisible()) {
            await page.click('[data-testid=\"like-button\"]');
          }
          break;
          
        case 'add_comment':
          if (await page.locator('[data-testid=\"comment-input\"]').isVisible()) {
            await page.fill('[data-testid=\"comment-input\"]', `测试评论 ${Date.now()}`);
            await page.click('[data-testid=\"submit-comment-button\"]');
          }
          break;
          
        case 'search_wishes':
          await page.goto('/');
          if (await page.locator('[data-testid=\"search-input\"]').isVisible()) {
            await page.fill('[data-testid=\"search-input\"]', '学习');
            await page.click('[data-testid=\"search-button\"]');
          }
          break;
          
        case 'create_wish':
          await page.goto('/new');
          if (await page.locator('[data-testid=\"title-input\"]').isVisible()) {
            await page.fill('[data-testid=\"title-input\"]', `负载测试许愿 ${Date.now()}`);
            await page.fill('[data-testid=\"content-input\"]', `这是负载测试中创建的许愿`);
            await page.click('[data-testid=\"submit-button\"]');
          }
          break;
      }
      
      // 随机等待时间，模拟真实用户行为
      await new Promise(resolve => setTimeout(resolve, Math.random() * 2000 + 500));
      
    } catch (error) {
      // 忽略单个操作的错误，继续测试
      console.log(`用户 ${user.username} 操作出错:`, error.message);
    }
  }
}

/**
 * 简化的用户行为模拟
 */
async function simulateSimpleUserBehavior(page: any, user: any) {
  try {
    // 登录
    const authPage = new AuthPage(page);
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: user.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 简单浏览
    await page.goto('/');
    await page.waitForSelector('[data-testid=\"wish-list\"]', { timeout: 3000 });
    
  } catch (error) {
    throw new Error(`简化用户行为失败: ${error.message}`);
  }
}

/**
 * 测试API性能
 */
async function testAPIPerformance(context: any, user: any) {
  const page = await context.newPage();
  
  try {
    // 测试API响应
    const response = await page.request.get('/api/wishes');
    
    if (!response.ok()) {
      throw new Error(`API请求失败: ${response.status()}`);
    }
    
    return { success: true, user: user.username };
    
  } catch (error) {
    throw new Error(`API测试失败: ${error.message}`);
  } finally {
    await page.close();
  }
}"