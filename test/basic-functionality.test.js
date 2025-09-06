/**
 * 基本功能测试脚本
 * 测试 wish-pool 项目的核心功能
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 开始基本功能测试...\n');

// 测试项目文件结构
function testProjectStructure() {
  console.log('📁 测试项目文件结构...');
  
  const requiredPaths = [
    'src/app/page.tsx',
    'src/app/layout.tsx',
    'src/app/new/page.tsx',
    'src/app/leaderboard/page.tsx',
    'src/components/wish/wish-card.tsx',
    'src/components/layout/index.tsx',
    'src/lib/utils.ts',
    'src/types/index.ts',
    'prisma/schema.prisma',
    'package.json'
  ];
  
  let passed = 0;
  let failed = 0;
  
  requiredPaths.forEach(filePath => {
    const fullPath = path.join(process.cwd(), filePath);
    if (fs.existsSync(fullPath)) {
      console.log(`  ✅ ${filePath}`);
      passed++;
    } else {
      console.log(`  ❌ ${filePath} - 文件缺失`);
      failed++;
    }
  });
  
  console.log(`\n📊 文件结构测试结果: ${passed} 通过, ${failed} 失败\n`);
  return failed === 0;
}

// 测试 TypeScript 编译
function testTypeScriptCompilation() {
  console.log('🔧 测试 TypeScript 编译...');
  
  try {
    // 检查 TypeScript 配置
    const tsconfigPath = path.join(process.cwd(), 'tsconfig.json');
    if (!fs.existsSync(tsconfigPath)) {
      console.log('  ❌ tsconfig.json 文件缺失');
      return false;
    }
    
    // 尝试进行类型检查（不输出文件）
    execSync('npx tsc --noEmit', { 
      stdio: 'pipe',
      cwd: process.cwd()
    });
    
    console.log('  ✅ TypeScript 编译通过');
    return true;
  } catch (error) {
    console.log('  ❌ TypeScript 编译失败:');
    console.log('  ', error.stdout?.toString() || error.message);
    return false;
  }
}

// 测试关键模块导入
function testModuleImports() {
  console.log('📦 测试关键模块导入...');
  
  const modules = [
    'src/lib/utils.ts',
    'src/types/index.ts',
    'src/components/wish/wish-card.tsx',
    'src/components/layout/index.tsx'
  ];
  
  let passed = 0;
  let failed = 0;
  
  modules.forEach(modulePath => {
    try {
      const fullPath = path.join(process.cwd(), modulePath);
      const content = fs.readFileSync(fullPath, 'utf8');
      
      // 基本语法检查
      if (content.includes('export') || content.includes('import')) {
        console.log(`  ✅ ${modulePath} - 模块结构正常`);
        passed++;
      } else {
        console.log(`  ⚠️  ${modulePath} - 可能缺少导入/导出`);
        failed++;
      }
    } catch (error) {
      console.log(`  ❌ ${modulePath} - 读取失败: ${error.message}`);
      failed++;
    }
  });
  
  console.log(`\n📊 模块导入测试结果: ${passed} 通过, ${failed} 失败\n`);
  return failed === 0;
}

// 测试 Prisma 配置
function testPrismaConfig() {
  console.log('🗄️  测试 Prisma 配置...');
  
  try {
    const schemaPath = path.join(process.cwd(), 'prisma/schema.prisma');
    if (!fs.existsSync(schemaPath)) {
      console.log('  ❌ schema.prisma 文件缺失');
      return false;
    }
    
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // 检查基本配置
    const checks = [
      { name: 'generator client', pattern: /generator client/ },
      { name: 'datasource db', pattern: /datasource db/ },
      { name: 'Profile model', pattern: /model Profile/ },
      { name: 'Wish model', pattern: /model Wish/ },
      { name: 'Tag model', pattern: /model Tag/ }
    ];
    
    let passed = 0;
    let failed = 0;
    
    checks.forEach(check => {
      if (check.pattern.test(schema)) {
        console.log(`  ✅ ${check.name}`);
        passed++;
      } else {
        console.log(`  ❌ ${check.name} - 配置缺失`);
        failed++;
      }
    });
    
    console.log(`\n📊 Prisma 配置测试结果: ${passed} 通过, ${failed} 失败\n`);
    return failed === 0;
  } catch (error) {
    console.log(`  ❌ Prisma 配置测试失败: ${error.message}`);
    return false;
  }
}

// 测试环境变量配置
function testEnvironmentConfig() {
  console.log('🔧 测试环境变量配置...');
  
  const envExamplePath = path.join(process.cwd(), '.env.local.example');
  const envPath = path.join(process.cwd(), '.env.local');
  
  let passed = 0;
  let failed = 0;
  
  // 检查示例文件
  if (fs.existsSync(envExamplePath)) {
    console.log('  ✅ .env.local.example 存在');
    passed++;
  } else {
    console.log('  ❌ .env.local.example 缺失');
    failed++;
  }
  
  // 检查实际环境文件
  if (fs.existsSync(envPath)) {
    console.log('  ✅ .env.local 存在');
    passed++;
  } else {
    console.log('  ⚠️  .env.local 缺失 - 需要从示例文件复制并配置');
    failed++;
  }
  
  console.log(`\n📊 环境配置测试结果: ${passed} 通过, ${failed} 失败\n`);
  return failed <= 1; // 允许 .env.local 缺失，因为可能是首次安装
}

// 运行所有测试
async function runAllTests() {
  console.log('=' .repeat(50));
  console.log('🧪 Wish Pool 基本功能测试套件');
  console.log('=' .repeat(50));
  console.log();
  
  const tests = [
    { name: '项目文件结构', test: testProjectStructure },
    { name: '环境变量配置', test: testEnvironmentConfig },
    { name: '关键模块导入', test: testModuleImports },
    { name: 'Prisma 配置', test: testPrismaConfig },
    { name: 'TypeScript 编译', test: testTypeScriptCompilation }
  ];
  
  let totalPassed = 0;
  let totalFailed = 0;
  
  for (const { name, test } of tests) {
    try {
      const result = test();
      if (result) {
        totalPassed++;
      } else {
        totalFailed++;
      }
    } catch (error) {
      console.log(`❌ ${name} 测试出错: ${error.message}\n`);
      totalFailed++;
    }
  }
  
  console.log('=' .repeat(50));
  console.log('📊 总体测试结果');
  console.log('=' .repeat(50));
  console.log(`✅ 通过: ${totalPassed}`);
  console.log(`❌ 失败: ${totalFailed}`);
  console.log(`📈 成功率: ${Math.round((totalPassed / (totalPassed + totalFailed)) * 100)}%`);
  
  if (totalFailed === 0) {
    console.log('\n🎉 所有基本功能测试通过！项目配置正确。');
  } else {
    console.log('\n⚠️  部分测试失败，请检查上述错误并修复。');
  }
  
  console.log('\n💡 接下来可以：');
  console.log('   1. 在浏览器中访问 http://localhost:3001');
  console.log('   2. 测试页面导航功能');
  console.log('   3. 配置 Supabase 数据库连接');
  console.log('   4. 测试许愿创建和展示功能');
}

// 立即执行测试
runAllTests().catch(console.error);