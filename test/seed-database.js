/**
 * 数据库种子数据脚本
 * 向数据库添加示例数据用于测试
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

console.log('🌱 开始添加数据库种子数据...\n');

// 示例用户数据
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

// 示例标签数据
const sampleTags = [
  { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: '学习', slug: 'learning', color: '#3b82f6' },
  { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: '健康', slug: 'health', color: '#10b981' },
  { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', name: '旅行', slug: 'travel', color: '#8b5cf6' },
  { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', name: '职业', slug: 'career', color: '#f59e0b' },
  { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', name: '情感', slug: 'emotion', color: '#ef4444' }
];

// 示例许愿数据
const sampleWishes = [
  {
    id: '99999999-9999-9999-9999-999999999999',
    user_id: '11111111-1111-1111-1111-111111111111',
    title: '学会弹钢琴',
    content: '我希望在今年内能够流畅地弹奏几首喜欢的钢琴曲，给自己的生活增添一些音乐的美好。每天练习至少一小时，从基础开始，逐步提高。',
    deadline: new Date('2024-12-31T23:59:59.000Z'),
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '88888888-8888-8888-8888-888888888888',
    user_id: '22222222-2222-2222-2222-222222222222',
    title: '环游世界',
    content: '希望能够在未来几年内走遍五大洲，体验不同的文化和风景，拓展自己的视野。计划从亚洲开始，然后是欧洲、美洲、非洲，最后是大洋洲。',
    deadline: new Date('2026-12-31T23:59:59.000Z'),
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '77777777-7777-7777-7777-777777777777',
    user_id: '33333333-3333-3333-3333-333333333333',
    title: '找到理想工作',
    content: '希望能够在今年找到一份自己真正热爱的工作，实现个人价值和职业发展。目标是进入一家有前景的科技公司，从事产品经理相关工作。',
    deadline: new Date('2024-06-30T23:59:59.000Z'),
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '66666666-6666-6666-6666-666666666666',
    user_id: '11111111-1111-1111-1111-111111111111',
    title: '减重20斤',
    content: '通过健康的饮食和运动方式，在半年内减重20斤，恢复理想身材，提高身体素质。',
    deadline: new Date('2024-09-30T23:59:59.000Z'),
    visibility: 'PUBLIC',
    status: 'ACTIVE'
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    user_id: '22222222-2222-2222-2222-222222222222',
    title: '学会做菜',
    content: '掌握基本的烹饪技能，能够制作10道不同的家常菜，提高生活质量。',
    deadline: new Date('2024-08-31T23:59:59.000Z'),
    visibility: 'PUBLIC',
    status: 'REALIZED'
  }
];

// 许愿标签关联
const wishTagRelations = [
  { wish_id: '99999999-9999-9999-9999-999999999999', tag_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' },
  { wish_id: '88888888-8888-8888-8888-888888888888', tag_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc' },
  { wish_id: '77777777-7777-7777-7777-777777777777', tag_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd' },
  { wish_id: '66666666-6666-6666-6666-666666666666', tag_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' },
  { wish_id: '55555555-5555-5555-5555-555555555555', tag_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' }
];

// 示例反应数据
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

// 示例评论数据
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

async function seedDatabase() {
  try {
    console.log('👥 创建示例用户...');
    
    for (const user of sampleUsers) {
      await prisma.profile.upsert({
        where: { email: user.email },
        update: {},
        create: user
      });
    }
    
    console.log(`✅ 创建了 ${sampleUsers.length} 个用户`);
    
    console.log('\n🏷️  创建示例标签...');
    
    for (const tag of sampleTags) {
      await prisma.tag.upsert({
        where: { slug: tag.slug },
        update: {},
        create: tag
      });
    }
    
    console.log(`✅ 创建了 ${sampleTags.length} 个标签`);
    
    console.log('\n🌟 创建示例许愿...');
    
    for (const wish of sampleWishes) {
      await prisma.wish.upsert({
        where: { id: wish.id },
        update: {},
        create: wish
      });
    }
    
    console.log(`✅ 创建了 ${sampleWishes.length} 个许愿`);
    
    console.log('\n🔗 创建许愿标签关联...');
    
    for (const relation of wishTagRelations) {
      await prisma.wishTag.upsert({
        where: {
          wish_id_tag_id: {
            wish_id: relation.wish_id,
            tag_id: relation.tag_id
          }
        },
        update: {},
        create: relation
      });
    }
    
    console.log(`✅ 创建了 ${wishTagRelations.length} 个标签关联`);
    
    console.log('\n❤️  创建示例反应...');
    
    for (const reaction of sampleReactions) {
      await prisma.reaction.upsert({
        where: {
          wish_id_user_id_type: {
            wish_id: reaction.wish_id,
            user_id: reaction.user_id,
            type: reaction.type
          }
        },
        update: {},
        create: reaction
      });
    }
    
    console.log(`✅ 创建了 ${sampleReactions.length} 个反应`);
    
    console.log('\n💬 创建示例评论...');
    
    for (const comment of sampleComments) {
      // 检查是否已存在相同内容的评论
      const existingComment = await prisma.comment.findFirst({
        where: {
          wish_id: comment.wish_id,
          user_id: comment.user_id,
          content: comment.content
        }
      });
      
      if (!existingComment) {
        await prisma.comment.create({
          data: comment
        });
      }
    }
    
    console.log(`✅ 创建了评论数据`);
    
    console.log('\n📊 数据库统计信息:');
    
    const counts = await Promise.all([
      prisma.profile.count(),
      prisma.wish.count(),
      prisma.tag.count(),
      prisma.reaction.count(),
      prisma.comment.count()
    ]);
    
    console.log(`   用户: ${counts[0]}`);
    console.log(`   许愿: ${counts[1]}`);
    console.log(`   标签: ${counts[2]}`);
    console.log(`   反应: ${counts[3]}`);
    console.log(`   评论: ${counts[4]}`);
    
    console.log('\n🎉 种子数据添加完成！');
    
  } catch (error) {
    console.error('❌ 种子数据添加失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// 执行种子数据添加
seedDatabase()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });