import { test as setup, expect } from '@playwright/test';
import { chromium, FullConfig } from '@playwright/test';
import { TestDataManager } from '../utils';

/**
 * 全局测试环境设置
 * 在所有测试开始前执行，负责初始化测试环境
 */
async function globalSetup(config: FullConfig) {
  console.log('🚀 开始全局测试环境设置...');
  
  const startTime = Date.now();
  
  try {
    // 1. 验证环境变量
    await verifyEnvironmentVariables();
    
    // 2. 验证数据库连接
    await verifyDatabaseConnection();
    
    // 3. 清理测试环境
    await cleanupTestEnvironment();
    
    // 4. 初始化基础测试数据
    await initializeBaseTestData();
    
    // 5. 验证应用服务可用性
    await verifyApplicationAvailability();
    
    // 6. 设置测试浏览器环境
    await setupBrowserEnvironment();
    
    const endTime = Date.now();
    console.log(`✅ 全局测试环境设置完成，耗时: ${endTime - startTime}ms`);
    
  } catch (error) {
    console.error('❌ 全局测试环境设置失败:', error);
    process.exit(1);
  }
}

/**
 * 验证环境变量配置
 */
async function verifyEnvironmentVariables() {
  console.log('🔍 验证环境变量配置...');
  
  const requiredEnvVars = [
    'DATABASE_URL',
    'NEXTAUTH_SECRET',
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY'
  ];
  
  const missingVars: string[] = [];
  
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missingVars.push(envVar);
    }
  }
  
  if (missingVars.length > 0) {
    throw new Error(`缺少必需的环境变量: ${missingVars.join(', ')}`);
  }
  
  // 验证数据库URL格式
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl && !dbUrl.startsWith('postgresql://')) {
    console.warn('⚠️  警告: DATABASE_URL 似乎不是PostgreSQL连接字符串');
  }
  
  // 验证是否为测试环境
  if (process.env.NODE_ENV !== 'test') {
    console.warn('⚠️  警告: NODE_ENV 不是 \"test\"，请确认运行环境');
  }
  
  console.log('✅ 环境变量验证通过');
}

/**
 * 验证数据库连接
 */
async function verifyDatabaseConnection() {
  console.log('🔍 验证数据库连接...');
  
  try {
    // 使用TestDataManager测试数据库连接
    const testUser = await TestDataManager.createTestUser({
      username: 'setup_test_user',
      email: 'setup_test@example.com'
    });
    
    if (!testUser || !testUser.id) {
      throw new Error('数据库连接测试失败：无法创建测试用户');
    }
    
    // 清理测试用户
    await TestDataManager.cleanup();
    
    console.log('✅ 数据库连接验证通过');
    
  } catch (error) {
    throw new Error(`数据库连接失败: ${error.message}`);
  }
}

/**
 * 清理测试环境
 */
async function cleanupTestEnvironment() {
  console.log('🧹 清理测试环境...');
  
  try {
    // 清理所有测试数据
    await TestDataManager.forceCleanup();
    
    // 重置自增ID（如果需要）
    // await resetDatabaseSequences();
    
    console.log('✅ 测试环境清理完成');
    
  } catch (error) {
    console.warn('⚠️  测试环境清理警告:', error.message);
    // 清理失败不应该阻止测试，只记录警告
  }
}

/**
 * 初始化基础测试数据
 */
async function initializeBaseTestData() {
  console.log('📊 初始化基础测试数据...');
  
  try {
    // 创建标准的测试用户
    const standardUsers = [
      { username: 'admin_user', email: 'admin@test.com', role: 'admin' },
      { username: 'regular_user', email: 'user@test.com', role: 'user' },
      { username: 'test_user', email: 'test@test.com', role: 'user' }
    ];
    
    for (const userData of standardUsers) {
      await TestDataManager.createTestUser({
        username: userData.username,
        email: userData.email
      });
    }
    
    // 创建标准测试标签
    const standardTags = [
      { name: '技术学习', color: '#3B82F6' },
      { name: '健康生活', color: '#10B981' },
      { name: '旅行梦想', color: '#F59E0B' },
      { name: '个人成长', color: '#8B5CF6' },
      { name: '职业发展', color: '#EF4444' }
    ];
    
    for (const tagData of standardTags) {
      await TestDataManager.createTestTag(tagData);
    }
    
    console.log('✅ 基础测试数据初始化完成');
    
  } catch (error) {
    throw new Error(`基础测试数据初始化失败: ${error.message}`);
  }
}

/**
 * 验证应用服务可用性
 */
async function verifyApplicationAvailability() {
  console.log('🔍 验证应用服务可用性...');
  
  const baseURL = process.env.BASE_URL || 'http://localhost:3000';
  const maxRetries = 30; // 最多等待30秒
  const retryInterval = 1000; // 每秒重试一次
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const browser = await chromium.launch();
      const page = await browser.newPage();
      
      // 尝试访问首页
      const response = await page.goto(baseURL, { timeout: 5000 });
      
      if (response && response.ok()) {
        await browser.close();
        console.log('✅ 应用服务可用性验证通过');
        return;
      }
      
      await browser.close();
      
    } catch (error) {
      if (i === maxRetries - 1) {
        throw new Error(`应用服务不可用: ${error.message}`);
      }
      
      console.log(`⏳ 等待应用服务启动... (${i + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, retryInterval));
    }
  }
}

/**
 * 设置浏览器测试环境
 */
async function setupBrowserEnvironment() {
  console.log('🌐 设置浏览器测试环境...');
  
  try {
    // 验证浏览器可以正常启动
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // 设置一些全局的浏览器配置
    await page.addInitScript(() => {
      // 禁用动画以提高测试速度
      Object.defineProperty(window, 'CSS', {
        value: {
          supports: () => false
        }
      });
      
      // 设置测试环境标识
      (window as any).__TEST_MODE__ = true;
    });
    
    await browser.close();
    
    console.log('✅ 浏览器测试环境设置完成');
    
  } catch (error) {
    throw new Error(`浏览器测试环境设置失败: ${error.message}`);
  }
}

/**
 * 生成测试环境报告
 */
async function generateEnvironmentReport() {
  const report = {
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    testEnvironment: {
      nodeEnv: process.env.NODE_ENV,
      baseUrl: process.env.BASE_URL || 'http://localhost:3000',
      hasDatabase: !!process.env.DATABASE_URL,
      hasSupabase: !!process.env.SUPABASE_URL
    },
    playwright: {
      version: require('@playwright/test/package.json').version
    }
  };
  
  console.log('📋 测试环境报告:');
  console.log(JSON.stringify(report, null, 2));
  
  return report;
}

export default globalSetup;

/**
 * 全局测试设置
 * 在所有测试运行前执行
 */
setup('全局测试环境准备', async ({ page }) => {
  console.log('🚀 开始设置测试环境...');

  // 1. 检查数据库连接
  console.log('📊 检查数据库连接...');
  const isConnected = await DatabaseHelpers.checkDatabaseConnection();
  expect(isConnected, '数据库连接失败').toBeTruthy();

  // 2. 清理之前的测试数据
  console.log('🧹 清理之前的测试数据...');
  await TestDataManager.cleanup();

  // 3. 创建基础测试数据
  console.log('📝 创建基础测试数据...');
  const scenario = await TestDataManager.createTestScenario();
  
  console.log(`✅ 创建了 ${scenario.users.length} 个测试用户`);
  console.log(`✅ 创建了 ${scenario.wishes.length} 个测试许愿`);
  console.log(`✅ 创建了 ${scenario.tags.length} 个测试标签`);

  // 4. 验证应用是否正常运行
  console.log('🌐 验证应用是否正常运行...');
  await page.goto('/');
  
  // 等待页面加载完成
  await page.waitForLoadState('networkidle');
  
  // 检查页面是否正常显示
  await expect(page.locator('body')).toBeVisible();
  
  // 检查基本导航是否存在
  const navigation = page.locator('nav, header');
  if (await navigation.count() > 0) {
    await expect(navigation.first()).toBeVisible();
  }

  // 5. 保存测试数据信息
  const summary = await DatabaseHelpers.generateTestDataSummary();
  console.log('📋 测试数据摘要:', JSON.stringify(summary, null, 2));

  console.log('✅ 测试环境设置完成!');
});