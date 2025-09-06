#!/usr/bin/env ts-node

import { TestDataManager } from './test-data-manager';
import { DatabaseConnectionValidator } from './database-validator';

/**
 * 测试数据清理工具
 * 用于清理所有测试数据并重置数据库状态
 */
async function cleanupTestData() {
  console.log('🧹 开始清理测试数据...');
  
  try {
    // 1. 验证数据库连接
    const validator = new DatabaseConnectionValidator();
    const isConnected = await validator.validateConnection();
    
    if (!isConnected) {
      throw new Error('数据库连接失败，无法进行清理操作');
    }
    
    // 2. 强制清理所有测试数据
    await TestDataManager.forceCleanup();
    console.log('✅ 测试数据清理完成');
    
    // 3. 验证清理结果
    await validator.validateDatabaseFunctions();
    console.log('✅ 数据库状态验证通过');
    
    // 4. 断开数据库连接
    await validator.disconnect();
    
    console.log('🎯 测试数据清理操作完成！');
    
  } catch (error) {
    console.error('❌ 测试数据清理失败:', error);
    process.exit(1);
  }
}

// 如果直接执行此脚本
if (require.main === module) {
  cleanupTestData();
}

export { cleanupTestData };"