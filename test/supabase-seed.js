/**
 * 使用 Supabase 客户端直接添加种子数据
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

console.log('🌱 使用 Supabase 添加种子数据...\n');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// 示例数据
const sampleUsers = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    username: '许愿者小明',
    email: 'xiaoming@example.com',
    avatar_url: null
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    username: '梦想家小红',
    email: 'xiaohong@example.com',
    avatar_url: null
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    username: '追梦人小李',
    email: 'xiaoli@example.com',
    avatar_url: null
  }
];

const sampleTags = [
  { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: '学习', slug: 'learning', color: '#3b82f6' },
  { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: '健康', slug: 'health', color: '#10b981' },
  { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', name: '旅行', slug: 'travel', color: '#8b5cf6' },
  { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', name: '职业', slug: 'career', color: '#f59e0b' },
  { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', name: '情感', slug: 'emotion', color: '#ef4444' }
];

const sampleWishes = [
  {
    id: '99999999-9999-9999-9999-999999999999',
    user_id: '11111111-1111-1111-1111-111111111111',
    title: '学会弹钢琴',
    content: '我希望在今年内能够流畅地弹奏几首喜欢的钢琴曲，给自己的生活增添一些音乐的美好。每天练习至少一小时，从基础开始，逐步提高。',
    deadline: '2024-12-31T23:59:59+00:00',
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '88888888-8888-8888-8888-888888888888',
    user_id: '22222222-2222-2222-2222-222222222222',
    title: '环游世界',
    content: '希望能够在未来几年内走遍五大洲，体验不同的文化和风景，拓展自己的视野。计划从亚洲开始，然后是欧洲、美洲、非洲，最后是大洋洲。',
    deadline: '2026-12-31T23:59:59+00:00',
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '77777777-7777-7777-7777-777777777777',
    user_id: '33333333-3333-3333-3333-333333333333',
    title: '找到理想工作',
    content: '希望能够在今年找到一份自己真正热爱的工作，实现个人价值和职业发展。目标是进入一家有前景的科技公司，从事产品经理相关工作。',
    deadline: '2024-06-30T23:59:59+00:00',
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '66666666-6666-6666-6666-666666666666',
    user_id: '11111111-1111-1111-1111-111111111111',
    title: '减重20斤',
    content: '通过健康的饮食和运动方式，在半年内减重20斤，恢复理想身材，提高身体素质。',
    deadline: '2024-09-30T23:59:59+00:00',
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    user_id: '22222222-2222-2222-2222-222222222222',
    title: '学会做菜',
    content: '掌握基本的烹饪技能，能够制作10道不同的家常菜，提高生活质量。',
    deadline: '2024-08-31T23:59:59+00:00',
    visibility: 'PUBLIC',
    status: 'REALIZED'
  }
];

const wishTagRelations = [
  { wish_id: '99999999-9999-9999-9999-999999999999', tag_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' },
  { wish_id: '88888888-8888-8888-8888-888888888888', tag_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc' },
  { wish_id: '77777777-7777-7777-7777-777777777777', tag_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd' },
  { wish_id: '66666666-6666-6666-6666-666666666666', tag_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' },
  { wish_id: '55555555-5555-5555-5555-555555555555', tag_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' }
];

const sampleReactions = [
  { wish_id: '99999999-9999-9999-9999-999999999999', user_id: '22222222-2222-2222-2222-222222222222', type: 'LIKE' },
  { wish_id: '99999999-9999-9999-9999-999999999999', user_id: '33333333-3333-3333-3333-333333333333', type: 'FAVORITE' },
  { wish_id: '88888888-8888-8888-8888-888888888888', user_id: '11111111-1111-1111-1111-111111111111', type: 'LIKE' },
  { wish_id: '88888888-8888-8888-8888-888888888888', user_id: '33333333-3333-3333-3333-333333333333', type: 'FOLLOW' },
  { wish_id: '77777777-7777-7777-7777-777777777777', user_id: '11111111-1111-1111-1111-111111111111', type: 'LIKE' },
  { wish_id: '66666666-6666-6666-6666-666666666666', user_id: '22222222-2222-2222-2222-222222222222', type: 'LIKE' },
  { wish_id: '55555555-5555-5555-5555-555555555555', user_id: '11111111-1111-1111-1111-111111111111', type: 'LIKE' },
  { wish_id: '55555555-5555-5555-5555-555555555555', user_id: '33333333-3333-3333-3333-333333333333', type: 'FAVORITE' }
];

const sampleComments = [
  {
    wish_id: '99999999-9999-9999-9999-999999999999',
    user_id: '22222222-2222-2222-2222-222222222222',
    content: '加油！我也想学钢琴，我们可以一起努力！钢琴真的是一门很优雅的艺术。'
  },
  {
    wish_id: '88888888-8888-8888-8888-888888888888',
    user_id: '11111111-1111-1111-1111-111111111111',
    content: '太羡慕了，希望你能实现这个梦想，记得分享旅行照片哦！我也想去看看世界各地的风景。'
  },
  {
    wish_id: '77777777-7777-7777-7777-777777777777',
    user_id: '22222222-2222-2222-2222-222222222222',
    content: '找工作确实不容易，但相信你一定能找到合适的！产品经理是个很有前景的职业。'
  },
  {
    wish_id: '66666666-6666-6666-6666-666666666666',
    user_id: '33333333-3333-3333-3333-333333333333',
    content: '减肥需要坚持，相信你可以做到的！健康的生活方式最重要。'
  },
  {
    wish_id: '55555555-5555-5555-5555-555555555555',
    user_id: '11111111-1111-1111-1111-111111111111',
    content: '恭喜实现愿望！能分享一下你学会做的拿手菜吗？'
  }
];

async function seedData() {
  try {
    console.log('👥 添加示例用户...');
    
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .upsert(sampleUsers, { onConflict: 'email' });
      
    if (userError) {
      console.log('⚠️  用户数据:', userError.message);
    } else {
      console.log(`✅ 用户数据添加成功`);
    }
    
    console.log('\n🏷️  添加示例标签...');
    
    const { data: tagData, error: tagError } = await supabase
      .from('tags')
      .upsert(sampleTags, { onConflict: 'slug' });
      
    if (tagError) {
      console.log('⚠️  标签数据:', tagError.message);
    } else {
      console.log(`✅ 标签数据添加成功`);
    }
    
    console.log('\n🌟 添加示例许愿...');
    
    const { data: wishData, error: wishError } = await supabase
      .from('wishes')
      .upsert(sampleWishes, { onConflict: 'id' });
      
    if (wishError) {
      console.log('⚠️  许愿数据:', wishError.message);
    } else {
      console.log(`✅ 许愿数据添加成功`);
    }
    
    console.log('\n🔗 添加标签关联...');
    
    const { data: relationData, error: relationError } = await supabase
      .from('wish_tags')
      .upsert(wishTagRelations);
      
    if (relationError) {
      console.log('⚠️  标签关联:', relationError.message);
    } else {
      console.log(`✅ 标签关联添加成功`);
    }
    
    console.log('\n❤️  添加示例反应...');
    
    const { data: reactionData, error: reactionError } = await supabase
      .from('reactions')
      .upsert(sampleReactions);
      
    if (reactionError) {
      console.log('⚠️  反应数据:', reactionError.message);
    } else {
      console.log(`✅ 反应数据添加成功`);
    }
    
    console.log('\n💬 添加示例评论...');
    
    const { data: commentData, error: commentError } = await supabase
      .from('comments')
      .insert(sampleComments);
      
    if (commentError) {
      console.log('⚠️  评论数据:', commentError.message);
    } else {
      console.log(`✅ 评论数据添加成功`);
    }
    
    console.log('\n📊 验证数据...');
    
    // 检查数据数量
    const [profiles, wishes, tags, reactions, comments] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('wishes').select('*', { count: 'exact', head: true }),
      supabase.from('tags').select('*', { count: 'exact', head: true }),
      supabase.from('reactions').select('*', { count: 'exact', head: true }),
      supabase.from('comments').select('*', { count: 'exact', head: true })
    ]);
    
    console.log(`   用户: ${profiles.count}`);
    console.log(`   许愿: ${wishes.count}`);
    console.log(`   标签: ${tags.count}`);
    console.log(`   反应: ${reactions.count}`);
    console.log(`   评论: ${comments.count}`);
    
    console.log('\n🎉 种子数据添加完成！');
    
  } catch (error) {
    console.error('❌ 种子数据添加失败:', error);
  }
}

// 执行种子数据添加
seedData();