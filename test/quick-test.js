/**
 * 快速功能验证脚本
 */

async function quickTest() {
  console.log('🚀 快速功能验证...\n');
  
  try {
    // 测试首页
    console.log('📱 测试首页...');
    const homeResponse = await fetch('http://localhost:3000');
    console.log(`   状态: ${homeResponse.status} ${homeResponse.ok ? '✅' : '❌'}`);
    
    if (homeResponse.ok) {
      const html = await homeResponse.text();
      console.log(`   内容包含 "许愿池": ${html.includes('许愿池') ? '✅' : '❌'}`);
      console.log(`   内容包含 React: ${html.includes('__NEXT_DATA__') ? '✅' : '❌'}`);
    }
    
    // 测试创建页
    console.log('\n📝 测试创建许愿页...');
    const newResponse = await fetch('http://localhost:3000/new');
    console.log(`   状态: ${newResponse.status} ${newResponse.ok ? '✅' : '❌'}`);
    
    // 测试排行榜页
    console.log('\n🏆 测试排行榜页...');
    const leaderboardResponse = await fetch('http://localhost:3000/leaderboard');
    console.log(`   状态: ${leaderboardResponse.status} ${leaderboardResponse.ok ? '✅' : '❌'}`);
    
    console.log('\n🎉 快速验证完成！');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

quickTest();