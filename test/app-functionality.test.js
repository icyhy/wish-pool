/**
 * 应用功能测试脚本
 * 测试应用的基本功能和页面响应
 */

console.log('🚀 开始应用功能测试...\n');

// 检查开发服务器是否运行
async function checkDevServer() {
  try {
    const response = await fetch('http://localhost:3000');
    if (response.ok) {
      console.log('✅ 开发服务器运行正常');
      return true;
    } else {
      console.log('❌ 开发服务器响应异常');
      return false;
    }
  } catch (error) {
    console.log('❌ 无法连接到开发服务器');
    console.log('💡 请确保运行 npm run dev');
    return false;
  }
}

// 测试页面响应
async function testPageResponses() {
  const pages = [
    { url: 'http://localhost:3000', name: '首页' },
    { url: 'http://localhost:3000/new', name: '创建许愿页' },
    { url: 'http://localhost:3000/leaderboard', name: '排行榜页' }
  ];
  
  console.log('📱 测试页面响应...');
  
  for (const page of pages) {
    try {
      const response = await fetch(page.url);
      if (response.ok) {
        const html = await response.text();
        
        // 检查关键元素
        const hasTitle = html.includes('<title>');
        const hasReact = html.includes('__NEXT_DATA__');
        const hasStyles = html.includes('tailwind') || html.includes('css');
        
        console.log(`   ✅ ${page.name} (状态: ${response.status})`);
        console.log(`      - 标题: ${hasTitle ? '✅' : '⚠️ '}`);
        console.log(`      - Next.js: ${hasReact ? '✅' : '⚠️ '}`);
        console.log(`      - 样式: ${hasStyles ? '✅' : '⚠️ '}`);
        
        // 检查页面特定内容
        if (page.url.includes('/new') && html.includes('创建')) {
          console.log(`      - 创建页内容: ✅`);
        } else if (page.url.includes('/leaderboard') && html.includes('排行榜')) {
          console.log(`      - 排行榜内容: ✅`);
        } else if (page.url === 'http://localhost:3000' && html.includes('许愿池')) {
          console.log(`      - 首页内容: ✅`);
        }
        
      } else {
        console.log(`   ❌ ${page.name} (状态: ${response.status})`);
      }
    } catch (error) {
      console.log(`   ❌ ${page.name} - 请求失败: ${error.message}`);
    }
  }
}

// 测试 API 端点（如果存在）
async function testAPIEndpoints() {
  console.log('\n🔌 测试 API 端点...');
  
  const apiEndpoints = [
    { url: 'http://localhost:3000/api/wishes', name: '许愿 API' },
    { url: 'http://localhost:3000/api/tags', name: '标签 API' },
    { url: 'http://localhost:3000/api/health', name: '健康检查 API' }
  ];
  
  for (const endpoint of apiEndpoints) {
    try {
      const response = await fetch(endpoint.url);
      console.log(`   ${response.ok ? '✅' : '⚠️ '} ${endpoint.name} (状态: ${response.status})`);
    } catch (error) {
      console.log(`   ⚠️  ${endpoint.name} - 不存在或未启用`);
    }
  }
}

// 检查环境变量（从应用响应中）
async function checkEnvironmentFromApp() {
  console.log('\n🔧 检查应用环境配置...');
  
  try {
    const response = await fetch('http://localhost:3000');
    const html = await response.text();
    
    // 检查环境变量是否正确加载
    const hasNextConfig = html.includes('__NEXT_DATA__');
    const hasSupabaseUrl = html.includes('supabase') || html.includes('NEXT_PUBLIC_SUPABASE_URL');
    
    console.log(`   Next.js 配置: ${hasNextConfig ? '✅' : '⚠️ '}`);
    console.log(`   Supabase 配置: ${hasSupabaseUrl ? '✅' : '⚠️ '}`);
    
    // 检查是否有编译错误
    if (html.includes('Error') || html.includes('error')) {
      console.log('   ⚠️  可能存在编译错误');
    } else {
      console.log('   ✅ 未发现编译错误');
    }
    
  } catch (error) {
    console.log('   ❌ 无法检查应用环境');
  }
}

// 主测试函数
async function runAppTests() {
  console.log('=' .repeat(50));
  console.log('🧪 Wish Pool 应用功能测试');
  console.log('=' .repeat(50));
  
  const serverRunning = await checkDevServer();
  if (!serverRunning) {
    console.log('\n❌ 无法进行测试，请先启动开发服务器');
    return;
  }
  
  await testPageResponses();
  await testAPIEndpoints();
  await checkEnvironmentFromApp();
  
  console.log('\n💡 建议的后续测试:');
  console.log('   1. 手动测试表单提交功能');
  console.log('   2. 测试筛选和排序功能');
  console.log('   3. 测试模拟数据的交互功能');
  console.log('   4. 测试数据库连接和数据显示');
  
  console.log('\n🎉 应用功能测试完成！');
}

// 执行测试
runAppTests().catch(console.error);