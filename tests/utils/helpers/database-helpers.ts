import { Page, expect } from '@playwright/test';
import { TestDataManager, prisma } from '../test-data-manager';
import { DatabaseValidator } from '../database-validator';
import { Wish, Profile, Tag } from '@prisma/client';

export interface WishTestData {
  title: string;
  content: string;
  deadline?: Date;
  visibility?: 'PUBLIC' | 'PRIVATE';
  status?: 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED';
  tags?: string[];
  reactions?: number;
  comments?: number;
}

/**
 * 数据库辅助工具
 * 提供数据库操作的便捷方法
 */
export class DatabaseHelpers {

  /**
   * 创建完整的测试场景
   */
  static async createTestScenario() {
    return await TestDataManager.createTestScenario();
  }

  /**
   * 创建单个测试许愿
   */
  static async createTestWish(
    userId: string, 
    wishData: WishTestData
  ): Promise<Wish> {
    return await TestDataManager.createTestWish(userId, {
      title: wishData.title,
      content: wishData.content,
      deadline: wishData.deadline,
      visibility: wishData.visibility,
      status: wishData.status,
      tags: wishData.tags
    });
  }

  /**
   * 批量创建测试许愿
   */
  static async createMultipleTestWishes(
    userId: string,
    wishesData: WishTestData[]
  ): Promise<Wish[]> {
    const wishes: Wish[] = [];
    
    for (const wishData of wishesData) {
      const wish = await this.createTestWish(userId, wishData);
      wishes.push(wish);
      
      // 添加反应
      if (wishData.reactions && wishData.reactions > 0) {
        await TestDataManager.addTestReactionsToWish(wish.id, wishData.reactions);
      }
      
      // 添加评论
      if (wishData.comments && wishData.comments > 0) {
        await TestDataManager.addTestCommentsToWish(wish.id, userId, wishData.comments);
      }
    }
    
    return wishes;
  }

  /**
   * 获取用户的所有许愿
   */
  static async getUserWishes(userId: string) {
    return await TestDataManager.getUserWishes(userId);
  }

  /**
   * 获取热门许愿
   */
  static async getHotWishes(limit: number = 10) {
    return await TestDataManager.getHotWishes(limit);
  }

  /**
   * 验证许愿在数据库中存在
   */
  static async verifyWishExists(wishId: string): Promise<Wish> {
    const wish = await prisma.wish.findUnique({
      where: { id: wishId },
      include: {
        user: true,
        wish_tags: { include: { tag: true } },
        reactions: true,
        comments: true,
        _count: {
          select: {
            reactions: { where: { type: 'LIKE' } },
            comments: true
          }
        }
      }
    });

    expect(wish, `许愿 ${wishId} 在数据库中不存在`).toBeTruthy();
    return wish!;
  }

  /**
   * 验证用户在数据库中存在
   */
  static async verifyUserExists(email: string): Promise<Profile> {
    const user = await prisma.profile.findUnique({
      where: { email },
      include: {
        wishes: true,
        comments: true,
        reactions: true
      }
    });

    expect(user, `用户 ${email} 在数据库中不存在`).toBeTruthy();
    return user!;
  }

  /**
   * 验证标签在数据库中存在
   */
  static async verifyTagExists(tagName: string): Promise<Tag> {
    const tag = await prisma.tag.findUnique({
      where: { name: tagName },
      include: {
        wish_tags: { include: { wish: true } }
      }
    });

    expect(tag, `标签 ${tagName} 在数据库中不存在`).toBeTruthy();
    return tag!;
  }

  /**
   * 验证许愿数据的完整性
   */
  static async verifyWishIntegrity(wishId: string) {
    const wish = await this.verifyWishExists(wishId);
    
    // 验证用户存在
    expect(wish.user).toBeTruthy();
    
    // 验证标签关联的完整性
    for (const wishTag of wish.wish_tags) {
      expect(wishTag.tag).toBeTruthy();
    }
    
    // 验证评论的完整性
    for (const comment of wish.comments) {
      expect(comment.user_id).toBeTruthy();
      expect(comment.content).toBeTruthy();
    }
    
    // 验证反应的完整性
    for (const reaction of wish.reactions) {
      expect(reaction.user_id).toBeTruthy();
      expect(['LIKE', 'FAVORITE', 'FOLLOW']).toContain(reaction.type);
    }
    
    console.log(`✓ 许愿 ${wishId} 数据完整性验证通过`);
  }

  /**
   * 获取许愿的统计信息
   */
  static async getWishStats(wishId: string) {
    const wish = await prisma.wish.findUnique({
      where: { id: wishId },
      include: {
        _count: {
          select: {
            reactions: { where: { type: 'LIKE' } },
            comments: true,
            wish_tags: true
          }
        }
      }
    });

    if (!wish) {
      throw new Error(`许愿 ${wishId} 不存在`);
    }

    return {
      likes: wish._count.reactions,
      comments: wish._count.comments,
      tags: wish._count.wish_tags
    };
  }

  /**
   * 检查用户是否点赞了许愿
   */
  static async hasUserLikedWish(userId: string, wishId: string): Promise<boolean> {
    const reaction = await prisma.reaction.findUnique({
      where: {
        wish_id_user_id_type: {
          wish_id: wishId,
          user_id: userId,
          type: 'LIKE'
        }
      }
    });

    return !!reaction;
  }

  /**
   * 检查用户是否收藏了许愿
   */
  static async hasUserFavoritedWish(userId: string, wishId: string): Promise<boolean> {
    const reaction = await prisma.reaction.findUnique({
      where: {
        wish_id_user_id_type: {
          wish_id: wishId,
          user_id: userId,
          type: 'FAVORITE'
        }
      }
    });

    return !!reaction;
  }

  /**
   * 获取许愿的所有评论
   */
  static async getWishComments(wishId: string) {
    return await prisma.comment.findMany({
      where: { wish_id: wishId },
      include: {
        user: true,
        parent: true,
        replies: true
      },
      orderBy: { created_at: 'asc' }
    });
  }

  /**
   * 获取用户的所有反应
   */
  static async getUserReactions(userId: string) {
    return await prisma.reaction.findMany({
      where: { user_id: userId },
      include: {
        wish: true
      },
      orderBy: { created_at: 'desc' }
    });
  }

  /**
   * 清理指定用户的所有数据
   */
  static async cleanupUserData(userId: string) {
    // 删除用户的反应
    await prisma.reaction.deleteMany({
      where: { user_id: userId }
    });

    // 删除用户的评论
    await prisma.comment.deleteMany({
      where: { user_id: userId }
    });

    // 删除用户许愿的标签关联
    await prisma.wishTag.deleteMany({
      where: { wish: { user_id: userId } }
    });

    // 删除用户的许愿
    await prisma.wish.deleteMany({
      where: { user_id: userId }
    });

    // 删除用户
    await prisma.profile.delete({
      where: { id: userId }
    });

    console.log(`✓ 用户 ${userId} 的所有数据已清理`);
  }

  /**
   * 检查数据库连接
   */
  static async checkDatabaseConnection(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      console.error('数据库连接失败:', error);
      return false;
    }
  }

  /**
   * 获取数据库统计信息
   */
  static async getDatabaseStats() {
    const [
      userCount,
      wishCount,
      tagCount,
      commentCount,
      reactionCount
    ] = await Promise.all([
      prisma.profile.count(),
      prisma.wish.count(),
      prisma.tag.count(),
      prisma.comment.count(),
      prisma.reaction.count()
    ]);

    return {
      users: userCount,
      wishes: wishCount,
      tags: tagCount,
      comments: commentCount,
      reactions: reactionCount
    };
  }

  /**
   * 重置数据库（仅测试环境）
   */
  static async resetDatabase() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('只能在测试环境中重置数据库');
    }

    await TestDataManager.forceCleanup();
    console.log('✓ 测试数据库已重置');
  }

  /**
   * 创建数据库快照
   */
  static async createSnapshot(name: string) {
    const stats = await this.getDatabaseStats();
    const timestamp = new Date().toISOString();
    
    const snapshot = {
      name,
      timestamp,
      stats
    };

    // 这里可以实现实际的快照逻辑
    console.log(`✓ 数据库快照 "${name}" 已创建:`, snapshot);
    return snapshot;
  }

  /**
   * 等待数据库操作完成
   */
  static async waitForDatabaseOperation(
    operation: () => Promise<any>,
    timeout: number = 5000
  ) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      try {
        const result = await operation();
        return result;
      } catch (error) {
        // 如果是连接错误，等待重试
        if (error.message.includes('connection')) {
          await new Promise(resolve => setTimeout(resolve, 100));
          continue;
        }
        throw error;
      }
    }
    
    throw new Error(`数据库操作超时 (${timeout}ms)`);
  }

  /**
   * 验证数据一致性
   */
  static async verifyDataConsistency() {
    await DatabaseValidator.verifyDataConsistency();
  }

  /**
   * 生成测试数据摘要
   */
  static async generateTestDataSummary() {
    const stats = await this.getDatabaseStats();
    const testUsers = await prisma.profile.findMany({
      where: { email: { contains: 'test' } },
      include: {
        _count: {
          select: {
            wishes: true,
            comments: true,
            reactions: true
          }
        }
      }
    });

    return {
      totalStats: stats,
      testUsers: testUsers.map(user => ({
        id: user.id,
        username: user.username,
        email: user.email,
        wishes: user._count.wishes,
        comments: user._count.comments,
        reactions: user._count.reactions
      }))
    };
  }
}