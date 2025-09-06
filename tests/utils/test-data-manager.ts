import { PrismaClient, Profile, Wish, Tag, Comment, Reaction, Visibility, WishStatus, ReactionType } from '@prisma/client';

const prisma = new PrismaClient();

export interface CreateUserData {
  username: string;
  email: string;
  avatar_url?: string;
}

export interface CreateWishData {
  title: string;
  content: string;
  deadline?: Date;
  visibility?: Visibility;
  status?: WishStatus;
  tags?: string[];
}

export interface CreateTagData {
  name: string;
  color?: string;
}

export interface CreateCommentData {
  content: string;
  parent_id?: string;
}

/**
 * 测试数据管理器
 * 负责创建、管理和清理测试数据
 */
export class TestDataManager {
  /**
   * 创建测试用户
   */
  static async createTestUser(userData: CreateUserData): Promise<Profile> {
    const user = await prisma.profile.create({
      data: {
        username: userData.username,
        email: userData.email,
        avatar_url: userData.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userData.username}`
      }
    });
    
    console.log(`创建测试用户: ${user.username} (${user.email})`);
    return user;
  }

  /**
   * 创建测试许愿
   */
  static async createTestWish(userId: string, wishData: CreateWishData): Promise<Wish> {
    const wish = await prisma.wish.create({
      data: {
        user_id: userId,
        title: wishData.title,
        content: wishData.content,
        deadline: wishData.deadline || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 默认30天后
        visibility: wishData.visibility || 'PUBLIC',
        status: wishData.status || 'ACTIVE'
      }
    });

    // 如果提供了标签，创建标签关联
    if (wishData.tags && wishData.tags.length > 0) {
      for (const tagName of wishData.tags) {
        let tag = await prisma.tag.findUnique({ where: { name: tagName } });
        
        if (!tag) {
          tag = await this.createTestTag({ name: tagName });
        }

        await prisma.wishTag.create({
          data: {
            wish_id: wish.id,
            tag_id: tag.id
          }
        });
      }
    }

    console.log(`创建测试许愿: ${wish.title}`);
    return wish;
  }

  /**
   * 创建测试标签
   */
  static async createTestTag(tagData: CreateTagData): Promise<Tag> {
    const tag = await prisma.tag.create({
      data: {
        name: tagData.name,
        slug: tagData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, ''),
        color: tagData.color || '#3B82F6'
      }
    });

    console.log(`创建测试标签: ${tag.name}`);
    return tag;
  }

  /**
   * 创建测试评论
   */
  static async createTestComment(
    wishId: string, 
    userId: string, 
    commentData: CreateCommentData
  ): Promise<Comment> {
    const comment = await prisma.comment.create({
      data: {
        wish_id: wishId,
        user_id: userId,
        content: commentData.content,
        parent_id: commentData.parent_id
      }
    });

    console.log(`创建测试评论: ${comment.content.substring(0, 50)}...`);
    return comment;
  }

  /**
   * 创建测试反应（点赞、收藏等）
   */
  static async createTestReaction(
    wishId: string, 
    userId: string, 
    type: ReactionType
  ): Promise<Reaction> {
    const reaction = await prisma.reaction.create({
      data: {
        wish_id: wishId,
        user_id: userId,
        type: type
      }
    });

    console.log(`创建测试反应: ${type} for wish ${wishId}`);
    return reaction;
  }

  /**
   * 批量创建多个测试许愿
   */
  static async createMultipleTestWishes(
    userId: string, 
    wishesData: Array<CreateWishData & { reactions?: number; comments?: number }>
  ): Promise<Wish[]> {
    const wishes: Wish[] = [];

    for (const wishData of wishesData) {
      const wish = await this.createTestWish(userId, wishData);
      wishes.push(wish);

      // 添加测试反应
      if (wishData.reactions && wishData.reactions > 0) {
        await this.addTestReactionsToWish(wish.id, wishData.reactions);
      }

      // 添加测试评论
      if (wishData.comments && wishData.comments > 0) {
        await this.addTestCommentsToWish(wish.id, userId, wishData.comments);
      }
    }

    return wishes;
  }

  /**
   * 为许愿添加测试反应
   */
  static async addTestReactionsToWish(wishId: string, count: number): Promise<void> {
    for (let i = 0; i < count; i++) {
      const testUser = await this.createTestUser({
        username: `testuser_reaction_${i}_${Date.now()}`,
        email: `reaction${i}_${Date.now()}@test.com`
      });

      await this.createTestReaction(wishId, testUser.id, 'LIKE');
    }
  }

  /**
   * 为许愿添加测试评论
   */
  static async addTestCommentsToWish(
    wishId: string, 
    userId: string, 
    count: number
  ): Promise<void> {
    for (let i = 0; i < count; i++) {
      await this.createTestComment(wishId, userId, {
        content: `这是第 ${i + 1} 条测试评论，用于验证评论功能的正确性。`
      });
    }
  }

  /**
   * 创建完整的测试场景数据
   */
  static async createTestScenario(): Promise<{
    users: Profile[];
    wishes: Wish[];
    tags: Tag[];
  }> {
    // 创建测试用户
    const users = await Promise.all([
      this.createTestUser({
        username: 'testuser1',
        email: 'testuser1@test.com'
      }),
      this.createTestUser({
        username: 'testuser2', 
        email: 'testuser2@test.com'
      }),
      this.createTestUser({
        username: 'testuser3',
        email: 'testuser3@test.com'
      })
    ]);

    // 创建测试标签
    const tags = await Promise.all([
      this.createTestTag({ name: '技术学习', color: '#3B82F6' }),
      this.createTestTag({ name: '健康生活', color: '#10B981' }),
      this.createTestTag({ name: '旅行梦想', color: '#F59E0B' })
    ]);

    // 创建测试许愿
    const wishes = await this.createMultipleTestWishes(users[0].id, [
      {
        title: '学会使用 Playwright 进行端到端测试',
        content: '希望能掌握现代化的端到端测试技术，提升项目质量',
        tags: ['技术学习'],
        reactions: 10,
        comments: 3
      },
      {
        title: '每天坚持运动30分钟',
        content: '养成良好的运动习惯，保持身体健康',
        tags: ['健康生活'],
        reactions: 5,
        comments: 2
      },
      {
        title: '今年夏天去日本旅行',
        content: '计划体验日本的文化和美食',
        tags: ['旅行梦想'],
        reactions: 15,
        comments: 5
      }
    ]);

    return { users, wishes, tags };
  }

  /**
   * 获取用户的许愿数据
   */
  static async getUserWishes(userId: string): Promise<Wish[]> {
    return await prisma.wish.findMany({
      where: { user_id: userId },
      include: {
        user: true,
        wish_tags: { include: { tag: true } },
        _count: {
          select: {
            reactions: { where: { type: 'LIKE' } },
            comments: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });
  }

  /**
   * 获取热门许愿
   */
  static async getHotWishes(limit: number = 10): Promise<any[]> {
    return await prisma.wish.findMany({
      include: {
        user: true,
        wish_tags: { include: { tag: true } },
        _count: {
          select: {
            reactions: { where: { type: 'LIKE' } },
            comments: true
          }
        }
      },
      orderBy: {
        reactions: {
          _count: 'desc'
        }
      },
      take: limit
    });
  }

  /**
   * 清理测试数据
   */
  static async cleanup(): Promise<void> {
    console.log('开始清理测试数据...');
    
    try {
      // 按依赖关系顺序删除
      await prisma.reaction.deleteMany({
        where: { 
          user: { 
            email: { contains: 'test' } 
          } 
        }
      });

      await prisma.comment.deleteMany({
        where: { 
          user: { 
            email: { contains: 'test' } 
          } 
        }
      });

      await prisma.wishTag.deleteMany({
        where: { 
          wish: { 
            user: { 
              email: { contains: 'test' } 
            } 
          } 
        }
      });

      await prisma.wish.deleteMany({
        where: { 
          user: { 
            email: { contains: 'test' } 
          } 
        }
      });

      await prisma.profile.deleteMany({
        where: { 
          email: { contains: 'test' } 
        }
      });

      await prisma.tag.deleteMany({
        where: { 
          name: { contains: 'test' } 
        }
      });

      console.log('测试数据清理完成');
    } catch (error) {
      console.error('清理测试数据时出错:', error);
      throw error;
    }
  }

  /**
   * 强制清理所有数据（谨慎使用）
   */
  static async forceCleanup(): Promise<void> {
    console.log('执行强制数据清理...');
    
    try {
      await prisma.reaction.deleteMany({});
      await prisma.comment.deleteMany({});
      await prisma.wishTag.deleteMany({});
      await prisma.wish.deleteMany({});
      await prisma.profile.deleteMany({});
      await prisma.tag.deleteMany({});
      
      console.log('强制数据清理完成');
    } catch (error) {
      console.error('强制清理数据时出错:', error);
      throw error;
    }
  }
}

export { prisma };