import { prisma } from '@/lib/prisma'

export class HeatService {
  // 计算许愿的热度分数
  async calculateHeatScore(wishId: string): Promise<number> {
    const wish = await prisma.wish.findUnique({
      where: { id: wishId },
      include: {
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        },
        reactions: {
          select: {
            type: true,
            created_at: true
          }
        }
      }
    })

    if (!wish) return 0

    // 基础权重配置
    const weights = {
      like: 1.0,
      favorite: 2.0,
      follow: 1.5,
      comment: 0.5
    }

    // 计算反应分数
    let reactionScore = 0
    const reactionCounts = {
      LIKE: 0,
      FAVORITE: 0,
      FOLLOW: 0
    }

    wish.reactions.forEach(reaction => {
      reactionCounts[reaction.type]++
    })

    reactionScore = 
      reactionCounts.LIKE * weights.like +
      reactionCounts.FAVORITE * weights.favorite +
      reactionCounts.FOLLOW * weights.follow

    // 评论分数
    const commentScore = wish._count.comments * weights.comment

    // 时间衰减因子
    const timeDecayFactor = this.calculateTimeDecay(wish.created_at)

    // 紧急度加成（接近截止日期的许愿获得额外分数）
    const urgencyBonus = this.calculateUrgencyBonus(wish.deadline)

    // 最终热度分数
    const heatScore = (reactionScore + commentScore) * timeDecayFactor + urgencyBonus

    return Math.round(heatScore * 100) / 100
  }

  // 计算时间衰减因子
  private calculateTimeDecay(createdAt: Date): number {
    const now = new Date()
    const hoursElapsed = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60)
    
    // 7天内线性衰减，7天后保持最小值
    const maxHours = 168 // 7天
    const minDecay = 0.1
    
    if (hoursElapsed >= maxHours) {
      return minDecay
    }
    
    return 1 - (hoursElapsed / maxHours) * (1 - minDecay)
  }

  // 计算紧急度加成
  private calculateUrgencyBonus(deadline: Date): number {
    const now = new Date()
    const hoursUntilDeadline = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60)
    
    // 48小时内的许愿获得紧急度加成
    if (hoursUntilDeadline <= 0) {
      return 0 // 已过期
    }
    
    if (hoursUntilDeadline <= 48) {
      // 越接近截止时间，加成越高
      return (48 - hoursUntilDeadline) / 48 * 10
    }
    
    return 0
  }

  // 批量更新所有活跃许愿的热度分数
  async updateAllHeatScores(): Promise<{ updated: number; total: number }> {
    const activeWishes = await prisma.wish.findMany({
      where: {
        status: 'ACTIVE',
        visibility: 'PUBLIC'
      },
      select: { id: true }
    })

    let updated = 0
    const total = activeWishes.length

    for (const wish of activeWishes) {
      try {
        const score = await this.calculateHeatScore(wish.id)
        
        // 保存热度快照
        await prisma.heatSnapshot.create({
          data: {
            wish_id: wish.id,
            score,
            captured_at: new Date()
          }
        })
        
        updated++
      } catch (error) {
        console.error(`Failed to update heat score for wish ${wish.id}:`, error)
      }
    }

    // 清理过期的热度快照（保留最近30天的数据）
    await this.cleanupOldSnapshots()

    return { updated, total }
  }

  // 获取排行榜（基于最新热度分数）
  async getLeaderboard(params: {
    page?: number
    limit?: number
    tags?: string[]
    userId?: string
  }) {
    const { page = 1, limit = 20, tags, userId } = params
    const offset = (page - 1) * limit

    // 构建查询条件
    const where: any = {
      status: 'ACTIVE'
    }

    // 权限过滤
    if (!userId) {
      where.visibility = 'PUBLIC'
    } else {
      where.OR = [
        { visibility: 'PUBLIC' },
        { user_id: userId }
      ]
    }

    // 标签过滤
    if (tags && tags.length > 0) {
      where.wish_tags = {
        some: {
          tag: {
            slug: { in: tags }
          }
        }
      }
    }

    // 获取每个许愿的最新热度分数
    const wishesWithHeat = await prisma.$queryRaw`
      SELECT 
        w.*,
        COALESCE(latest_heat.score, 0) as heat_score
      FROM wishes w
      LEFT JOIN (
        SELECT DISTINCT ON (wish_id) 
          wish_id, score
        FROM heat_snapshots
        ORDER BY wish_id, captured_at DESC
      ) latest_heat ON w.id = latest_heat.wish_id
      WHERE w.status = 'ACTIVE'
        ${userId ? '' : "AND w.visibility = 'PUBLIC'"}
      ORDER BY heat_score DESC, w.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `

    // 获取完整的许愿信息
    const wishIds = (wishesWithHeat as any[]).map(w => w.id)
    
    if (wishIds.length === 0) {
      return {
        data: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0
        }
      }
    }

    const [wishes, total] = await Promise.all([
      prisma.wish.findMany({
        where: { id: { in: wishIds } },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar_url: true
            }
          },
          wish_tags: {
            include: {
              tag: true
            }
          },
          _count: {
            select: {
              reactions: true,
              comments: true
            }
          }
        }
      }),
      prisma.wish.count({ where })
    ])

    // 按热度分数排序
    const heatMap = new Map()
    ;(wishesWithHeat as any[]).forEach(w => {
      heatMap.set(w.id, w.heat_score)
    })

    const sortedWishes = wishes
      .map(wish => ({
        ...wish,
        tags: wish.wish_tags.map(wt => wt.tag),
        heat_score: heatMap.get(wish.id) || 0
      }))
      .sort((a, b) => b.heat_score - a.heat_score)

    return {
      data: sortedWishes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // 获取热度趋势
  async getHeatTrends(wishId: string, days: number = 7) {
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000)

    const trends = await prisma.heatSnapshot.findMany({
      where: {
        wish_id: wishId,
        captured_at: {
          gte: startDate,
          lte: endDate
        }
      },
      orderBy: { captured_at: 'asc' }
    })

    return trends
  }

  // 获取热度统计
  async getHeatStats() {
    const stats = await prisma.$queryRaw`
      SELECT 
        COUNT(*) as total_wishes,
        AVG(latest_heat.score) as avg_heat_score,
        MAX(latest_heat.score) as max_heat_score,
        MIN(latest_heat.score) as min_heat_score
      FROM wishes w
      LEFT JOIN (
        SELECT DISTINCT ON (wish_id) 
          wish_id, score
        FROM heat_snapshots
        ORDER BY wish_id, captured_at DESC
      ) latest_heat ON w.id = latest_heat.wish_id
      WHERE w.status = 'ACTIVE' AND w.visibility = 'PUBLIC'
    `

    return (stats as any[])[0]
  }

  // 清理过期的热度快照
  async cleanupOldSnapshots(daysToKeep: number = 30) {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

    const deleted = await prisma.heatSnapshot.deleteMany({
      where: {
        captured_at: {
          lt: cutoffDate
        }
      }
    })

    return deleted.count
  }

  // 获取用户许愿的平均热度
  async getUserAverageHeat(userId: string) {
    const result = await prisma.$queryRaw`
      SELECT 
        AVG(latest_heat.score) as avg_heat_score,
        COUNT(*) as wish_count
      FROM wishes w
      LEFT JOIN (
        SELECT DISTINCT ON (wish_id) 
          wish_id, score
        FROM heat_snapshots
        ORDER BY wish_id, captured_at DESC
      ) latest_heat ON w.id = latest_heat.wish_id
      WHERE w.user_id = ${userId} AND w.status = 'ACTIVE'
    `

    return (result as any[])[0]
  }

  // 获取许愿的实时热度分数（不保存到数据库）
  async getRealtimeHeatScore(wishId: string): Promise<number> {
    return await this.calculateHeatScore(wishId)
  }
}