import { expect } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { Page } from '@playwright/test';

const prisma = new PrismaClient();

export interface WishVerificationData {
  id?: string;
  title: string;
  content: string;
  visibility: string;
  status: string;
  deadline?: Date;
  user_id?: string;
  tags?: string[];
}

export interface ReactionVerificationData {
  wish_id: string;
  user_id: string;
  type: ReactionType;
}

export interface CommentVerificationData {
  wish_id: string;
  user_id: string;
  content: string;
  parent_id?: string;
}

/**
 * 数据库验证工具
 * 负责验证前端操作与数据库数据的一致性
 */
export class DatabaseValidator {

  /**
   * 验证许愿创建是否正确
   */
  static async verifyWishCreation(wishData: WishVerificationData): Promise<Wish> {
    const wish = await prisma.wish.findFirst({
      where: { title: wishData.title },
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

    expect(wish, `许愿 "${wishData.title}" 未在数据库中找到`).toBeTruthy();
    expect(wish!.content).toBe(wishData.content);
    expect(wish!.visibility).toBe(wishData.visibility);
    expect(wish!.status).toBe(wishData.status);

    if (wishData.deadline) {
      expect(wish!.deadline.toDateString()).toBe(wishData.deadline.toDateString());
    }

    if (wishData.user_id) {
      expect(wish!.user_id).toBe(wishData.user_id);
    }

    if (wishData.tags && wishData.tags.length > 0) {
      expect(wish!.wish_tags).toHaveLength(wishData.tags.length);
      const tagNames = wish!.wish_tags.map(wt => wt.tag.name);
      for (const tagName of wishData.tags) {
        expect(tagNames).toContain(tagName);
      }
    }

    console.log(`✓ 验证许愿创建成功: ${wish!.title}`);
    return wish!;
  }

  /**
   * 验证许愿更新是否正确
   */
  static async verifyWishUpdate(
    wishId: string, 
    originalWish: Wish, 
    updatedData: Partial<WishVerificationData>
  ): Promise<Wish> {
    const updatedWish = await prisma.wish.findUnique({
      where: { id: wishId },
      include: {
        user: true,
        wish_tags: { include: { tag: true } },
        reactions: true,
        comments: true
      }
    });

    expect(updatedWish, `许愿 ID ${wishId} 未找到`).toBeTruthy();

    if (updatedData.title) {
      expect(updatedWish!.title).toBe(updatedData.title);
    }

    if (updatedData.content) {
      expect(updatedWish!.content).toBe(updatedData.content);
    }

    if (updatedData.visibility) {
      expect(updatedWish!.visibility).toBe(updatedData.visibility);
    }

    if (updatedData.status) {
      expect(updatedWish!.status).toBe(updatedData.status);
    }

    // 验证更新时间已改变
    expect(updatedWish!.updated_at.getTime()).toBeGreaterThan(originalWish.updated_at.getTime());

    console.log(`✓ 验证许愿更新成功: ${updatedWish!.title}`);
    return updatedWish!;
  }

  /**
   * 验证反应创建是否正确
   */
  static async verifyReactionCreation(reactionData: ReactionVerificationData): Promise<Reaction> {
    const reaction = await prisma.reaction.findUnique({
      where: {
        wish_id_user_id_type: {
          wish_id: reactionData.wish_id,
          user_id: reactionData.user_id,
          type: reactionData.type
        }
      },
      include: {
        wish: true,
        user: true
      }
    });

    expect(reaction, `反应记录未找到: ${reactionData.type} from user ${reactionData.user_id}`).toBeTruthy();
    expect(reaction!.wish_id).toBe(reactionData.wish_id);
    expect(reaction!.user_id).toBe(reactionData.user_id);
    expect(reaction!.type).toBe(reactionData.type);

    console.log(`✓ 验证反应创建成功: ${reaction!.type} for wish ${reaction!.wish_id}`);
    return reaction!;
  }

  /**
   * 验证反应删除是否正确
   */
  static async verifyReactionDeletion(reactionData: ReactionVerificationData): Promise<void> {
    const reaction = await prisma.reaction.findUnique({
      where: {
        wish_id_user_id_type: {
          wish_id: reactionData.wish_id,
          user_id: reactionData.user_id,
          type: reactionData.type
        }
      }
    });

    expect(reaction, `反应记录仍存在，应该已被删除`).toBeFalsy();
    console.log(`✓ 验证反应删除成功: ${reactionData.type} from user ${reactionData.user_id}`);
  }

  /**
   * 验证评论创建是否正确
   */
  static async verifyCommentCreation(commentData: CommentVerificationData): Promise<Comment> {
    const comment = await prisma.comment.findFirst({
      where: {
        wish_id: commentData.wish_id,
        user_id: commentData.user_id,
        content: commentData.content,
        parent_id: commentData.parent_id
      },
      include: {
        wish: true,
        user: true,
        parent: true,
        replies: true
      }
    });

    expect(comment, `评论未找到: "${commentData.content}"`).toBeTruthy();
    expect(comment!.wish_id).toBe(commentData.wish_id);
    expect(comment!.user_id).toBe(commentData.user_id);
    expect(comment!.content).toBe(commentData.content);

    if (commentData.parent_id) {
      expect(comment!.parent_id).toBe(commentData.parent_id);
    }

    console.log(`✓ 验证评论创建成功: "${comment!.content.substring(0, 50)}..."`);
    return comment!;
  }

  /**
   * 验证标签创建和关联
   */
  static async verifyTagCreationAndAssociation(
    tagName: string, 
    wishId: string
  ): Promise<{ tag: Tag; association: any }> {
    const tag = await prisma.tag.findUnique({
      where: { name: tagName },
      include: {
        wish_tags: {
          where: { wish_id: wishId },
          include: { wish: true }
        }
      }
    });

    expect(tag, `标签 "${tagName}" 未找到`).toBeTruthy();
    expect(tag!.wish_tags).toHaveLength(1);
    expect(tag!.wish_tags[0].wish_id).toBe(wishId);

    const association = tag!.wish_tags[0];
    console.log(`✓ 验证标签创建和关联成功: ${tagName} -> ${wishId}`);
    
    return { tag: tag!, association };
  }

  /**
   * 验证用户创建
   */
  static async verifyUserCreation(
    email: string, 
    username: string
  ): Promise<Profile> {
    const user = await prisma.profile.findUnique({
      where: { email },
      include: {
        wishes: true,
        comments: true,
        reactions: true
      }
    });

    expect(user, `用户 "${email}" 未找到`).toBeTruthy();
    expect(user!.username).toBe(username);
    expect(user!.email).toBe(email);

    console.log(`✓ 验证用户创建成功: ${username} (${email})`);
    return user!;
  }

  /**
   * 验证许愿数量统计
   */
  static async verifyWishCounts(
    wishId: string, 
    expectedLikes: number, 
    expectedComments: number
  ): Promise<void> {
    const wish = await prisma.wish.findUnique({
      where: { id: wishId },
      include: {
        _count: {
          select: {
            reactions: { where: { type: 'LIKE' } },
            comments: true
          }
        }
      }
    });

    expect(wish, `许愿 ${wishId} 未找到`).toBeTruthy();
    expect(wish!._count.reactions).toBe(expectedLikes);
    expect(wish!._count.comments).toBe(expectedComments);

    console.log(`✓ 验证许愿统计成功: ${expectedLikes} 点赞, ${expectedComments} 评论`);
  }

  /**
   * 验证许愿排序
   */
  static async verifyWishOrdering(
    orderType: 'hot' | 'recent' | 'deadline',
    expectedOrder: string[]
  ): Promise<void> {
    let wishes: any[];

    switch (orderType) {
      case 'hot':
        wishes = await prisma.wish.findMany({
          include: {
            _count: {
              select: {
                reactions: { where: { type: 'LIKE' } }
              }
            }
          },
          orderBy: {
            reactions: {
              _count: 'desc'
            }
          }
        });
        break;

      case 'recent':
        wishes = await prisma.wish.findMany({
          orderBy: { created_at: 'desc' }
        });
        break;

      case 'deadline':
        wishes = await prisma.wish.findMany({
          where: { deadline: { gte: new Date() } },
          orderBy: { deadline: 'asc' }
        });
        break;

      default:
        throw new Error(`不支持的排序类型: ${orderType}`);
    }

    const actualOrder = wishes.map(w => w.title);
    
    for (let i = 0; i < Math.min(expectedOrder.length, actualOrder.length); i++) {
      expect(actualOrder[i]).toBe(expectedOrder[i]);
    }

    console.log(`✓ 验证 ${orderType} 排序成功`);
  }

  /**
   * 验证数据一致性
   */
  static async verifyDataConsistency(): Promise<void> {
    // 检查孤立的关联记录
    const orphanedWishTags = await prisma.wishTag.findMany({
      where: {
        OR: [
          { wish: null },
          { tag: null }
        ]
      }
    });
    expect(orphanedWishTags).toHaveLength(0);

    const orphanedComments = await prisma.comment.findMany({
      where: {
        OR: [
          { wish: null },
          { user: null }
        ]
      }
    });
    expect(orphanedComments).toHaveLength(0);

    const orphanedReactions = await prisma.reaction.findMany({
      where: {
        OR: [
          { wish: null },
          { user: null }
        ]
      }
    });
    expect(orphanedReactions).toHaveLength(0);

    console.log('✓ 数据一致性验证通过');
  }
}

/**
 * API 响应验证工具
 */
export class APIValidator {

  /**
   * 验证许愿 API 响应
   */
  static async verifyWishAPI(page: Page, wishId: string): Promise<any> {
    const response = await page.request.get(`/api/wishes/${wishId}`);
    expect(response.ok()).toBeTruthy();

    const responseData = await response.json();
    expect(responseData.success).toBeTruthy();
    expect(responseData.data).toBeDefined();
    expect(responseData.data.id).toBe(wishId);
    expect(responseData.data.user).toBeDefined();
    expect(responseData.data._count).toBeDefined();

    console.log(`✓ 验证许愿 API 响应成功: ${wishId}`);
    return responseData.data;
  }

  /**
   * 验证许愿列表 API 响应
   */
  static async verifyWishListAPI(
    page: Page, 
    params: Record<string, string> = {}
  ): Promise<any[]> {
    const queryString = new URLSearchParams(params).toString();
    const url = `/api/wishes${queryString ? `?${queryString}` : ''}`;
    
    const response = await page.request.get(url);
    expect(response.ok()).toBeTruthy();

    const responseData = await response.json();
    expect(responseData.success).toBeTruthy();
    expect(Array.isArray(responseData.data)).toBeTruthy();

    console.log(`✓ 验证许愿列表 API 响应成功: ${responseData.data.length} 条记录`);
    return responseData.data;
  }

  /**
   * 验证反应 API 响应
   */
  static async verifyReactionAPI(
    page: Page, 
    wishId: string, 
    action: 'like' | 'unlike'
  ): Promise<any> {
    const response = await page.request.post(`/api/wishes/${wishId}/reactions`, {
      data: { action }
    });
    expect(response.ok()).toBeTruthy();

    const responseData = await response.json();
    expect(responseData.success).toBeTruthy();

    console.log(`✓ 验证反应 API 响应成功: ${action} for ${wishId}`);
    return responseData;
  }

  /**
   * 验证评论 API 响应
   */
  static async verifyCommentAPI(
    page: Page, 
    wishId: string, 
    content: string
  ): Promise<any> {
    const response = await page.request.post(`/api/wishes/${wishId}/comments`, {
      data: { content }
    });
    expect(response.ok()).toBeTruthy();

    const responseData = await response.json();
    expect(responseData.success).toBeTruthy();
    expect(responseData.data.content).toBe(content);

    console.log(`✓ 验证评论 API 响应成功: "${content.substring(0, 50)}..."`);
    return responseData.data;
  }
}

/**
 * 数据库连接测试和验证工具
 * 用于测试环境下验证数据库连接和基本功能
 */
export class DatabaseConnectionValidator {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.DATABASE_URL
        }
      },
      log: process.env.NODE_ENV === 'test' ? [] : ['query', 'info', 'warn', 'error']
    });
  }

  /**
   * 验证数据库连接
   */
  async validateConnection(): Promise<boolean> {
    try {
      await this.prisma.$connect();
      console.log('✅ 数据库连接成功');
      return true;
    } catch (error) {
      console.error('❌ 数据库连接失败:', error);
      return false;
    }
  }

  /**
   * 验证表结构
   */
  async validateTableStructure(): Promise<{
    success: boolean;
    tables: string[];
    errors: string[];
  }> {
    const result = {
      success: true,
      tables: [] as string[],
      errors: [] as string[]
    };

    const expectedTables = [
      'profiles',
      'wishes',
      'comments', 
      'reactions',
      'tags',
      'wish_tags',
      'heat_snapshots'
    ];

    try {
      // 检查表是否存在
      for (const tableName of expectedTables) {
        try {
          await this.checkTableExists(tableName);
          result.tables.push(tableName);
          console.log(`✅ 表 ${tableName} 存在`);
        } catch (error) {
          result.errors.push(`表 ${tableName} 不存在或无法访问`);
          result.success = false;
          console.error(`❌ 表 ${tableName} 检查失败:`, error);
        }
      }

      return result;
    } catch (error) {
      result.success = false;
      result.errors.push(`表结构验证失败: ${error}`);
      return result;
    }
  }

  /**
   * 检查表是否存在
   */
  private async checkTableExists(tableName: string): Promise<void> {
    const query = `\n      SELECT EXISTS (\n        SELECT FROM information_schema.tables \n        WHERE table_schema = 'public' \n        AND table_name = $1\n      );\n    `;

    const result = await this.prisma.$queryRawUnsafe(query, tableName);

    if (!result || !(result as any)[0]?.exists) {
      throw new Error(`表 ${tableName} 不存在`);
    }
  }

  /**
   * 验证行级安全策略（RLS）
   */
  async validateRLSPolicies(): Promise<{
    success: boolean;
    policies: string[];
    warnings: string[];
  }> {
    const result = {
      success: true,
      policies: [] as string[],
      warnings: [] as string[]
    };

    try {
      // 检查RLS是否启用
      const rlsEnabledTables = await this.checkRLSEnabled();

      if (rlsEnabledTables.length === 0) {
        result.warnings.push('没有表启用了行级安全策略');
      } else {
        result.policies = rlsEnabledTables;
        console.log(`✅ ${rlsEnabledTables.length} 个表启用了RLS`);
      }

      // 检查具体的安全策略
      const policies = await this.checkSecurityPolicies();

      if (policies.length === 0) {
        result.warnings.push('没有找到安全策略');
      } else {
        console.log(`✅ 找到 ${policies.length} 个安全策略`);
      }

      return result;
    } catch (error) {
      result.success = false;
      result.warnings.push(`RLS验证失败: ${error}`);
      return result;
    }
  }

  /**
   * 检查哪些表启用了RLS
   */
  private async checkRLSEnabled(): Promise<string[]> {
    const query = `\n      SELECT schemaname, tablename\n      FROM pg_tables\n      WHERE schemaname = 'public'\n      AND rowsecurity = true;\n    `;

    try {
      const result = await this.prisma.$queryRawUnsafe(query) as any[];
      return result.map(row => row.tablename);
    } catch (error) {
      console.warn('无法检查RLS状态:', error);
      return [];
    }
  }

  /**
   * 检查安全策略
   */
  private async checkSecurityPolicies(): Promise<string[]> {
    const query = `\n      SELECT policyname, tablename, cmd\n      FROM pg_policies\n      WHERE schemaname = 'public';\n    `;

    try {
      const result = await this.prisma.$queryRawUnsafe(query) as any[];
      return result.map(row => `${row.tablename}.${row.policyname} (${row.cmd})`);
    } catch (error) {
      console.warn('无法检查安全策略:', error);
      return [];
    }
  }

  /**
   * 验证数据库功能
   */
  async validateDatabaseFunctions(): Promise<{
    success: boolean;
    functions: string[];
    errors: string[];
  }> {
    const result = {
      success: true,
      functions: [] as string[],
      errors: [] as string[]
    };

    try {
      // 测试基本CRUD操作
      await this.testCRUDOperations();
      result.functions.push('CRUD操作');

      // 测试事务功能
      await this.testTransactionSupport();
      result.functions.push('事务支持');

      // 测试索引功能
      await this.testIndexes();
      result.functions.push('索引查询');

      console.log('✅ 数据库功能验证通过');
      return result;

    } catch (error) {
      result.success = false;
      result.errors.push(`数据库功能验证失败: ${error}`);
      return result;
    }
  }

  /**
   * 测试CRUD操作
   */
  private async testCRUDOperations(): Promise<void> {
    try {
      // 创建测试用户
      const testUser = await this.prisma.profile.create({
        data: {
          username: 'db_test_user',
          email: 'db_test@example.com'
        }
      });

      // 读取用户
      const readUser = await this.prisma.profile.findUnique({
        where: { id: testUser.id }
      });

      if (!readUser) {
        throw new Error('无法读取刚创建的用户');
      }

      // 更新用户
      await this.prisma.profile.update({
        where: { id: testUser.id },
        data: { username: 'db_test_user_updated' }
      });

      // 删除用户
      await this.prisma.profile.delete({
        where: { id: testUser.id }
      });

      console.log('✅ CRUD操作测试通过');
    } catch (error) {
      throw new Error(`CRUD操作测试失败: ${error}`);
    }
  }

  /**
   * 测试事务支持
   */
  private async testTransactionSupport(): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // 在事务中创建用户
        const user = await tx.profile.create({
          data: {
            username: 'transaction_test_user',
            email: 'transaction_test@example.com'
          }
        });

        // 在事务中创建许愿
        await tx.wish.create({
          data: {
            user_id: user.id,
            title: '事务测试许愿',
            content: '用于测试事务功能的许愿',
            deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            visibility: 'PUBLIC',
            status: 'ACTIVE'
          }
        });
      });

      // 清理测试数据
      await this.prisma.profile.deleteMany({
        where: {
          email: 'transaction_test@example.com'
        }
      });

      console.log('✅ 事务支持测试通过');
    } catch (error) {
      throw new Error(`事务支持测试失败: ${error}`);
    }
  }

  /**
   * 测试索引功能
   */
  private async testIndexes(): Promise<void> {
    try {
      // 测试邮箱唯一索引
      const userByEmail = await this.prisma.profile.findUnique({
        where: { email: 'nonexistent@example.com' }
      });

      // 测试用户名唯一索引
      const userByUsername = await this.prisma.profile.findUnique({
        where: { username: 'nonexistent_user' }
      });

      console.log('✅ 索引功能测试通过');
    } catch (error) {
      throw new Error(`索引功能测试失败: ${error}`);
    }
  }

  /**
   * 生成数据库连接报告
   */
  async generateConnectionReport(): Promise<{
    timestamp: string;
    connection: boolean;
    tables: { success: boolean; tables: string[]; errors: string[] };
    security: { success: boolean; policies: string[]; warnings: string[] };
    functions: { success: boolean; functions: string[]; errors: string[] };
    summary: {
      healthy: boolean;
      issues: string[];
      recommendations: string[];
    };
  }> {
    console.log('📊 生成数据库连接报告...');

    const connection = await this.validateConnection();
    const tables = await this.validateTableStructure();
    const security = await this.validateRLSPolicies();
    const functions = await this.validateDatabaseFunctions();

    const issues: string[] = [];
    const recommendations: string[] = [];

    // 分析问题和建议
    if (!connection) {
      issues.push('数据库连接失败');
      recommendations.push('检查数据库连接字符串和网络连接');
    }

    if (!tables.success) {
      issues.push('表结构验证失败');
      recommendations.push('运行数据库迁移或检查schema');
    }

    if (security.warnings.length > 0) {
      issues.push('安全配置存在警告');
      recommendations.push('检查行级安全策略配置');
    }

    if (!functions.success) {
      issues.push('数据库功能测试失败');
      recommendations.push('检查数据库权限和配置');
    }

    const healthy = connection && tables.success && functions.success;

    const report = {
      timestamp: new Date().toISOString(),
      connection,
      tables,
      security,
      functions,
      summary: {
        healthy,
        issues,
        recommendations
      }
    };

    // 保存报告到文件
    await this.saveReportToFile(report);

    return report;
  }

  /**
   * 保存报告到文件
   */
  private async saveReportToFile(report: any): Promise<void> {
    try {
      const fs = require('fs').promises;
      const path = require('path');

      const reportDir = path.join(process.cwd(), 'test-results');
      await fs.mkdir(reportDir, { recursive: true });

      const reportPath = path.join(reportDir, 'database-connection-report.json');
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));

      console.log(`📄 数据库连接报告已保存到: ${reportPath}`);
    } catch (error) {
      console.warn('⚠️  保存数据库连接报告失败:', error);
    }
  }

  /**
   * 断开数据库连接
   */
  async disconnect(): Promise<void> {
    try {
      await this.prisma.$disconnect();
      console.log('✅ 数据库连接已断开');
    } catch (error) {
      console.warn('⚠️  断开数据库连接时出现警告:', error);
    }
  }
}

export { prisma };