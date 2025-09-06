import { prisma } from '@/lib/prisma'
import { ReactionType } from '@/types'

export class ReactionService {
  // 添加或更新反应
  async toggleReaction(wishId: string, userId: string, type: ReactionType) {
    const existingReaction = await prisma.reaction.findUnique({
      where: {
        wish_id_user_id_type: {
          wish_id: wishId,
          user_id: userId,
          type
        }
      }
    })

    if (existingReaction) {
      // 如果已存在相同反应，则删除
      await prisma.reaction.delete({
        where: { id: existingReaction.id }
      })
      return { action: 'removed', reaction: null }
    } else {
      // 创建新反应
      const reaction = await prisma.reaction.create({
        data: {
          wish_id: wishId,
          user_id: userId,
          type
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar_url: true
            }
          }
        }
      })
      return { action: 'added', reaction }
    }
  }

  // 获取许愿的反应统计
  async getWishReactions(wishId: string) {
    const reactions = await prisma.reaction.findMany({
      where: { wish_id: wishId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar_url: true
          }
        }
      }
    })

    // 按类型分组统计
    const stats = {
      LIKE: { count: 0, users: [] as any[] },
      FAVORITE: { count: 0, users: [] as any[] },
      FOLLOW: { count: 0, users: [] as any[] }
    }

    reactions.forEach(reaction => {
      stats[reaction.type].count++
      stats[reaction.type].users.push(reaction.user)
    })

    return stats
  }

  // 获取用户对许愿的反应
  async getUserReactions(wishId: string, userId: string) {
    const reactions = await prisma.reaction.findMany({
      where: {
        wish_id: wishId,
        user_id: userId
      }
    })

    return reactions.map(r => r.type)
  }

  // 获取用户收藏的许愿
  async getUserFavorites(userId: string, params: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = params
    const offset = (page - 1) * limit

    const [reactions, total] = await Promise.all([
      prisma.reaction.findMany({
        where: {
          user_id: userId,
          type: 'FAVORITE'
        },
        include: {
          wish: {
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
          }
        },
        orderBy: { created_at: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.reaction.count({
        where: {
          user_id: userId,
          type: 'FAVORITE'
        }
      })
    ])

    return {
      data: reactions.map(r => ({
        ...r.wish,
        tags: r.wish.wish_tags.map(wt => wt.tag)
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // 批量获取用户对多个许愿的反应状态
  async getUserReactionsForWishes(userId: string, wishIds: string[]) {
    const reactions = await prisma.reaction.findMany({
      where: {
        user_id: userId,
        wish_id: { in: wishIds }
      }
    })

    // 按许愿ID分组
    const reactionsByWish: Record<string, ReactionType[]> = {}
    wishIds.forEach(id => {
      reactionsByWish[id] = []
    })

    reactions.forEach(reaction => {
      reactionsByWish[reaction.wish_id].push(reaction.type as ReactionType)
    })

    return reactionsByWish
  }
}