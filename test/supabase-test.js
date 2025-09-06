/**
 * Supabase 直接连接测试和数据库初始化脚本
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

console.log('🚀 开始 Supabase 连接测试和数据库初始化...\n');

// 检查环境变量
function checkEnvironmentVariables() {
  console.log('🔧 检查环境变量...');
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    console.log('❌ Supabase 环境变量未配置完整');
    return false;
  }
  
  console.log(`✅ Supabase URL: ${supabaseUrl}`);
  console.log(`✅ Supabase Key: ${supabaseKey.substring(0, 20)}...`);
  return true;
}

// 测试 Supabase 基本连接
async function testSupabaseConnection() {
  console.log('\n📡 测试 Supabase 连接...');
  
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    
    // 测试查询 - 尝试获取认证状态
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.log('⚠️  认证查询返回错误（正常，因为未登录）:', error.message);
    }
    
    console.log('✅ Supabase 客户端连接成功');
    return supabase;
  } catch (error) {
    console.log('❌ Supabase 连接失败:', error.message);
    return null;
  }
}

// 检查数据库表是否存在
async function checkDatabaseTables(supabase) {
  console.log('\n📋 检查数据库表...');
  
  const tables = ['profiles', 'wishes', 'tags', 'wish_tags', 'comments', 'reactions', 'heat_snapshots'];
  const existingTables = [];
  
  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (error) {
        if (error.code === '42P01') {
          console.log(`❌ 表 ${table} 不存在`);
        } else {
          console.log(`⚠️  表 ${table} 存在但查询出错: ${error.message}`);
          existingTables.push(table);
        }
      } else {
        console.log(`✅ 表 ${table} 存在`);
        existingTables.push(table);
      }
    } catch (error) {
      console.log(`❌ 检查表 ${table} 时出错:`, error.message);
    }
  }
  
  return existingTables;
}

// 创建数据库表的 SQL 脚本
const createTablesSQL = `
-- 用户资料表
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR NOT NULL UNIQUE,
  email VARCHAR NOT NULL UNIQUE,
  avatar_url VARCHAR,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 许愿表
CREATE TABLE IF NOT EXISTS wishes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR NOT NULL,
  content TEXT NOT NULL,
  deadline TIMESTAMP WITH TIME ZONE NOT NULL,
  visibility VARCHAR NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
  status VARCHAR NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REALIZED', 'ABANDONED', 'EXPIRED')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 标签表
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL UNIQUE,
  slug VARCHAR NOT NULL UNIQUE,
  color VARCHAR NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 许愿标签关联表
CREATE TABLE IF NOT EXISTS wish_tags (
  wish_id UUID NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (wish_id, tag_id)
);

-- 评论表
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_id UUID NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 用户反应表
CREATE TABLE IF NOT EXISTS reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_id UUID NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type VARCHAR NOT NULL CHECK (type IN ('LIKE', 'FAVORITE', 'FOLLOW')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(wish_id, user_id, type)
);

-- 热度快照表
CREATE TABLE IF NOT EXISTS heat_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_id UUID NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
  score FLOAT NOT NULL,
  captured_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_wishes_user_id ON wishes(user_id);
CREATE INDEX IF NOT EXISTS idx_wishes_status ON wishes(status);
CREATE INDEX IF NOT EXISTS idx_wishes_created_at ON wishes(created_at);
CREATE INDEX IF NOT EXISTS idx_comments_wish_id ON comments(wish_id);
CREATE INDEX IF NOT EXISTS idx_reactions_wish_id ON reactions(wish_id);
CREATE INDEX IF NOT EXISTS idx_reactions_user_id ON reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_heat_snapshots_wish_id ON heat_snapshots(wish_id);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表创建更新触发器
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at 
    BEFORE UPDATE ON profiles 
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_wishes_updated_at ON wishes;
CREATE TRIGGER update_wishes_updated_at 
    BEFORE UPDATE ON wishes 
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
`;

// 插入示例数据的 SQL
const insertSampleDataSQL = `
-- 插入示例用户
INSERT INTO profiles (id, username, email, avatar_url) VALUES 
('11111111-1111-1111-1111-111111111111', '许愿者小明', 'xiaoming@example.com', null),
('22222222-2222-2222-2222-222222222222', '梦想家小红', 'xiaohong@example.com', null),
('33333333-3333-3333-3333-333333333333', '追梦人小李', 'xiaoli@example.com', null)
ON CONFLICT (email) DO NOTHING;

-- 插入示例标签
INSERT INTO tags (id, name, slug, color) VALUES 
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '学习', 'learning', '#3b82f6'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '健康', 'health', '#10b981'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', '旅行', 'travel', '#8b5cf6'),
('dddddddd-dddd-dddd-dddd-dddddddddddd', '职业', 'career', '#f59e0b'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '情感', 'emotion', '#ef4444')
ON CONFLICT (slug) DO NOTHING;

-- 插入示例许愿
INSERT INTO wishes (id, user_id, title, content, deadline, visibility, status) VALUES 
('99999999-9999-9999-9999-999999999999', '11111111-1111-1111-1111-111111111111', '学会弹钢琴', '我希望在今年内能够流畅地弹奏几首喜欢的钢琴曲，给自己的生活增添一些音乐的美好。', '2024-12-31 23:59:59+00', 'PUBLIC', 'ACTIVE'),
('88888888-8888-8888-8888-888888888888', '22222222-2222-2222-2222-222222222222', '环游世界', '希望能够在未来几年内走遍五大洲，体验不同的文化和风景，拓展自己的视野。', '2026-12-31 23:59:59+00', 'PUBLIC', 'ACTIVE'),
('77777777-7777-7777-7777-777777777777', '33333333-3333-3333-3333-333333333333', '找到理想工作', '希望能够在今年找到一份自己真正热爱的工作，实现个人价值和职业发展。', '2024-06-30 23:59:59+00', 'PUBLIC', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- 插入许愿标签关联
INSERT INTO wish_tags (wish_id, tag_id) VALUES 
('99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
('88888888-8888-8888-8888-888888888888', 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
('77777777-7777-7777-7777-777777777777', 'dddddddd-dddd-dddd-dddd-dddddddddddd')
ON CONFLICT (wish_id, tag_id) DO NOTHING;

-- 插入示例反应
INSERT INTO reactions (wish_id, user_id, type) VALUES 
('99999999-9999-9999-9999-999999999999', '22222222-2222-2222-2222-222222222222', 'LIKE'),
('99999999-9999-9999-9999-999999999999', '33333333-3333-3333-3333-333333333333', 'FAVORITE'),
('88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', 'LIKE'),
('88888888-8888-8888-8888-888888888888', '33333333-3333-3333-3333-333333333333', 'FOLLOW')
ON CONFLICT (wish_id, user_id, type) DO NOTHING;

-- 插入示例评论
INSERT INTO comments (wish_id, user_id, content) VALUES 
('99999999-9999-9999-9999-999999999999', '22222222-2222-2222-2222-222222222222', '加油！我也想学钢琴，我们可以一起努力！'),
('88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', '太羡慕了，希望你能实现这个梦想，记得分享旅行照片哦！'),
('77777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222', '找工作确实不容易，但相信你一定能找到合适的！')
ON CONFLICT DO NOTHING;
`;

// 初始化数据库
async function initializeDatabase(supabase) {
  console.log('\n🔧 初始化数据库...');
  
  try {
    // 首先尝试创建表
    console.log('创建数据库表...');
    const { error: createError } = await supabase.rpc('exec_sql', { 
      sql: createTablesSQL 
    });
    
    if (createError) {
      console.log('❌ 无法使用 RPC 创建表:', createError.message);
      console.log('💡 需要在 Supabase 控制台手动执行 SQL 脚本');
      return false;
    }
    
    console.log('✅ 数据库表创建成功');
    
    // 插入示例数据
    console.log('插入示例数据...');
    const { error: insertError } = await supabase.rpc('exec_sql', { 
      sql: insertSampleDataSQL 
    });
    
    if (insertError) {
      console.log('⚠️  无法插入示例数据:', insertError.message);
    } else {
      console.log('✅ 示例数据插入成功');
    }
    
    return true;
  } catch (error) {
    console.log('❌ 数据库初始化失败:', error.message);
    return false;
  }
}

// 测试数据查询
async function testDataQueries(supabase) {
  console.log('\n📊 测试数据查询...');
  
  try {
    // 查询用户
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .limit(3);
      
    if (profileError) {
      console.log('❌ 查询用户失败:', profileError.message);
    } else {
      console.log(`✅ 查询到 ${profiles.length} 个用户`);
    }
    
    // 查询许愿
    const { data: wishes, error: wishError } = await supabase
      .from('wishes')
      .select(`
        *,
        profiles!wishes_user_id_fkey(*),
        wish_tags(tags(*))
      `)
      .limit(3);
      
    if (wishError) {
      console.log('❌ 查询许愿失败:', wishError.message);
    } else {
      console.log(`✅ 查询到 ${wishes.length} 个许愿`);
      if (wishes.length > 0) {
        console.log(`   示例许愿: "${wishes[0].title}"`);
      }
    }
    
    // 查询标签
    const { data: tags, error: tagError } = await supabase
      .from('tags')
      .select('*');
      
    if (tagError) {
      console.log('❌ 查询标签失败:', tagError.message);
    } else {
      console.log(`✅ 查询到 ${tags.length} 个标签`);
    }
    
    return true;
  } catch (error) {
    console.log('❌ 数据查询测试失败:', error.message);
    return false;
  }
}

// 主函数
async function runSupabaseTests() {
  console.log('=' .repeat(50));
  console.log('🧪 Supabase 数据库测试和初始化');
  console.log('=' .repeat(50));
  
  // 检查环境变量
  if (!checkEnvironmentVariables()) {
    console.log('\n❌ 环境变量配置不完整，请检查 .env.local 文件');
    return;
  }
  
  // 测试连接
  const supabase = await testSupabaseConnection();
  if (!supabase) {
    console.log('\n❌ Supabase 连接失败，请检查配置');
    return;
  }
  
  // 检查现有表
  const existingTables = await checkDatabaseTables(supabase);
  
  // 如果表不存在，尝试初始化
  if (existingTables.length === 0) {
    console.log('\n💡 数据库表不存在，尝试初始化...');
    const initialized = await initializeDatabase(supabase);
    
    if (!initialized) {
      console.log('\n📋 请在 Supabase 控制台执行以下 SQL 脚本:');
      console.log('\n```sql');
      console.log(createTablesSQL);
      console.log('```\n');
      console.log('然后执行以下示例数据脚本:');
      console.log('\n```sql');
      console.log(insertSampleDataSQL);
      console.log('```\n');
      return;
    }
  }
  
  // 测试数据查询
  await testDataQueries(supabase);
  
  console.log('\n🎉 Supabase 数据库测试完成！');
  console.log('\n💡 接下来可以:');
  console.log('   1. 在浏览器中测试应用功能');
  console.log('   2. 运行 npx prisma generate 生成 Prisma 客户端');
  console.log('   3. 在 Supabase 控制台查看数据');
}

// 执行测试
runSupabaseTests().catch(console.error);