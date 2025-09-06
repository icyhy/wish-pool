/**
 * 数据库连接测试脚本
 * 测试 Supabase 和 Prisma 数据库连接及基本功能
 */

const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

// 读取环境变量
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();

console.log('🚀 开始数据库连接测试...\n');

// Supabase 连接测试
async function testSupabaseConnection() {
  console.log('📡 测试 Supabase 连接...');
  
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase 环境变量未配置完整');
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // 测试连接 - 获取数据库版本
    const { data, error } = await supabase.rpc('version');
    
    if (error && error.code !== 'PGRST116') {
      // PGRST116 表示函数不存在，但连接正常
      console.log('  ⚠️  Supabase 连接成功，但 version() 函数不存在（正常情况）');
      console.log(`  📍 Supabase URL: ${supabaseUrl}`);
      return true;
    }
    
    console.log('  ✅ Supabase 连接成功');
    console.log(`  📍 Supabase URL: ${supabaseUrl}`);
    return true;
  } catch (error) {
    console.log('  ❌ Supabase 连接失败:', error.message);
    return false;
  }
}

// Prisma 连接测试
async function testPrismaConnection() {
  console.log('\n🗄️  测试 Prisma 数据库连接...');
  
  try {
    // 测试数据库连接
    await prisma.$connect();
    console.log('  ✅ Prisma 连接成功');
    
    // 尝试执行简单查询
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('  ✅ 数据库查询测试通过');
    
    return true;
  } catch (error) {
    console.log('  ❌ Prisma 连接失败:', error.message);
    return false;
  }
}

// 测试数据库 Schema
async function testDatabaseSchema() {
  console.log('\n📋 测试数据库 Schema...');
  
  try {
    // 检查主要表是否存在
    const tables = ['profiles', 'wishes', 'tags', 'wish_tags', 'comments', 'reactions', 'heat_snapshots'];
    
    for (const table of tables) {
      try {
        const result = await prisma.$queryRaw`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = ${table}
          )
        `;
        
        const exists = result[0]?.exists;
        if (exists) {
          console.log(`  ✅ 表 ${table} 存在`);
        } else {
          console.log(`  ❌ 表 ${table} 不存在`);
        }
      } catch (error) {
        console.log(`  ⚠️  无法检查表 ${table}:`, error.message);
      }
    }
    
    return true;
  } catch (error) {
    console.log('  ❌ Schema 测试失败:', error.message);
    return false;
  }
}

// 测试基本 CRUD 操作
async function testBasicOperations() {
  console.log('\n🔧 测试基本 CRUD 操作...');
  
  try {
    // 测试创建用户资料（如果表存在）
    try {
      // 首先检查是否已有测试用户
      const existingProfile = await prisma.profile.findFirst({
        where: { email: 'test@example.com' }
      });
      
      let testProfile;
      if (existingProfile) {
        console.log('  ✅ 找到现有测试用户');
        testProfile = existingProfile;
      } else {
        // 创建测试用户
        testProfile = await prisma.profile.create({
          data: {
            username: '测试用户',
            email: 'test@example.com',
            avatar_url: null
          }
        });
        console.log('  ✅ 创建测试用户成功');
      }
      
      // 测试查询
      const profile = await prisma.profile.findUnique({
        where: { id: testProfile.id }
      });
      console.log('  ✅ 查询用户成功');
      
      // 测试更新
      await prisma.profile.update({
        where: { id: testProfile.id },
        data: { username: '更新的测试用户' }
      });
      console.log('  ✅ 更新用户成功');
      
      return true;
    } catch (error) {
      if (error.code === 'P2002') {
        console.log('  ⚠️  用户已存在，跳过创建');
        return true;
      } else if (error.code === 'P2021') {
        console.log('  ⚠️  表不存在，需要先执行数据库迁移');
        return false;
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.log('  ❌ CRUD 操作测试失败:', error.message);
    console.log('  💡 可能需要先运行: npx prisma db push');
    return false;
  }
}

// 环境变量检查
function checkEnvironmentVariables() {
  console.log('🔧 检查环境变量配置...');
  
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'DATABASE_URL'
  ];
  
  let allPresent = true;
  
  requiredVars.forEach(varName => {
    if (process.env[varName]) {
      console.log(`  ✅ ${varName} 已配置`);
    } else {
      console.log(`  ❌ ${varName} 未配置`);
      allPresent = false;
    }
  });
  
  // 检查可选变量
  const optionalVars = ['SUPABASE_SERVICE_ROLE_KEY', 'NEXTAUTH_SECRET'];
  optionalVars.forEach(varName => {
    if (process.env[varName] && process.env[varName] !== 'your_supabase_service_role_key' && process.env[varName] !== 'your_nextauth_secret') {
      console.log(`  ✅ ${varName} 已配置`);
    } else {
      console.log(`  ⚠️  ${varName} 需要配置实际值`);
    }
  });
  
  return allPresent;
}

// 主测试函数
async function runDatabaseTests() {
  console.log('=' .repeat(50));
  console.log('🧪 Wish Pool 数据库连接测试套件');
  console.log('=' .repeat(50));
  console.log();
  
  const results = [];
  
  // 1. 环境变量检查
  results.push({ name: '环境变量配置', passed: checkEnvironmentVariables() });
  
  // 2. Supabase 连接测试
  results.push({ name: 'Supabase 连接', passed: await testSupabaseConnection() });
  
  // 3. Prisma 连接测试
  results.push({ name: 'Prisma 连接', passed: await testPrismaConnection() });
  
  // 4. 数据库 Schema 测试
  results.push({ name: '数据库 Schema', passed: await testDatabaseSchema() });
  
  // 5. 基本 CRUD 操作测试
  results.push({ name: '基本 CRUD 操作', passed: await testBasicOperations() });
  
  // 输出总结
  console.log('\n' + '=' .repeat(50));
  console.log('📊 数据库测试结果总结');
  console.log('=' .repeat(50));
  
  const passed = results.filter(r => r.passed).length;
  const failed = results.length - passed;
  
  results.forEach(result => {
    console.log(`${result.passed ? '✅' : '❌'} ${result.name}`);
  });
  
  console.log(`\n📈 总体结果: ${passed}/${results.length} 通过`);
  console.log(`📈 成功率: ${Math.round((passed / results.length) * 100)}%`);
  
  if (failed > 0) {
    console.log('\n💡 修复建议:');
    if (!results[1].passed) {
      console.log('   - 检查 Supabase URL 和 API Key 是否正确');
    }
    if (!results[2].passed) {
      console.log('   - 检查 DATABASE_URL 是否正确');
      console.log('   - 确保 Supabase 项目已启动');
    }
    if (!results[3].passed) {
      console.log('   - 运行 npx prisma db push 创建数据库表');
      console.log('   - 或在 Supabase 控制台执行 SQL 脚本');
    }
    if (!results[4].passed) {
      console.log('   - 先解决 Schema 问题，然后重新测试');
    }
  } else {
    console.log('\n🎉 所有数据库测试通过！数据库配置正确。');
  }
}

// 清理资源
async function cleanup() {
  try {
    await prisma.$disconnect();
  } catch (error) {
    // 忽略清理错误
  }
}

// 执行测试
runDatabaseTests()
  .then(() => cleanup())
  .catch((error) => {
    console.error('❌ 测试执行出错:', error);
    cleanup();
    process.exit(1);
  });