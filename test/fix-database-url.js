/**
 * 修复数据库连接字符串脚本
 * 从 Supabase URL 和 API Key 生成正确的 DATABASE_URL
 */

require('dotenv').config({ path: '.env.local' });

console.log('🔧 修复数据库连接配置...\n');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.log('❌ Supabase 环境变量不完整');
  process.exit(1);
}

// 从 Supabase URL 提取项目 ID
const urlMatch = supabaseUrl.match(/https:\/\/(.+)\.supabase\.co/);
if (!urlMatch) {
  console.log('❌ 无法解析 Supabase URL');
  process.exit(1);
}

const projectId = urlMatch[1];
console.log(`📍 项目 ID: ${projectId}`);

// 生成 Pooler 连接字符串（推荐用于 Prisma）
const poolerUrl = `postgresql://postgres.${projectId}:[YOUR_PASSWORD]@aws-0-us-west-1.pooler.supabase.com:5432/postgres`;

// 生成直连字符串
const directUrl = `postgresql://postgres.${projectId}:@aws-0-us-west-1.pooler.supabase.com:5432/postgres`;

console.log('💡 建议的数据库连接配置:\n');
console.log('在 .env.local 文件中更新以下配置:');
console.log('');
console.log('# 数据库连接 (需要替换 [YOUR_PASSWORD] 为实际密码)');
console.log(`DATABASE_URL="${poolerUrl}"`);
console.log('');
console.log('或者使用事务模式:');
console.log(`DATABASE_URL="postgresql://postgres.${projectId}:[YOUR_PASSWORD]@aws-0-us-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"`);
console.log('');
console.log('💡 获取数据库密码的步骤:');
console.log('1. 登录 Supabase Dashboard');
console.log('2. 选择你的项目');
console.log('3. 进入 Settings > Database');
console.log('4. 在 Connection info 部分找到 password');
console.log('5. 如果忘记密码，可以点击 "Reset database password"');
console.log('');
console.log('⚠️  注意: 确保使用正确的主机名和端口号');
console.log('   - Pooler: aws-0-us-west-1.pooler.supabase.com:5432');
console.log('   - 或者检查你的 Supabase 项目设置中的具体连接信息');