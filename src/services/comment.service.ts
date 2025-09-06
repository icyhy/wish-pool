import { prisma } from '@/lib/prisma'

export class CommentService {
  // 获取许愿的评论列表
  async getWishComments(wishId: string, params: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = params
    const offset = (page - 1) * limit

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where: {
          wish_id: wishId,
          parent_id: null // 只获取顶级评论
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar_url: true
            }
          },
          replies: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  avatar_url: true
                }
              }
            },
            orderBy: { created_at: 'asc' }
          }
        },
        orderBy: { created_at: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.comment.count({
        where: {
          wish_id: wishId,
          parent_id: null
        }
      })
    ])

    return {
      data: comments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // 创建评论
  async createComment(data: {
    wish_id: string
    user_id: string
    content: string
    parent_id?: string
  }) {
    // 验证许愿是否存在且用户有权限评论
    const wish = await prisma.wish.findUnique({
      where: { id: data.wish_id },
      select: { 
        id: true, 
        visibility: true, 
        user_id: true,
        status: true
      }
    })

    if (!wish) {
      throw new Error('许愿不存在')
    }

    if (wish.visibility === 'PRIVATE' && wish.user_id !== data.user_id) {
      throw new Error('无权限评论此许愿')
    }

    if (wish.status !== 'ACTIVE') {
      throw new Error('只能对进行中的许愿发表评论')
    }

    // 如果是回复评论，验证父评论是否存在
    if (data.parent_id) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: data.parent_id },
        select: { wish_id: true }
      })

      if (!parentComment || parentComment.wish_id !== data.wish_id) {
        throw new Error('父评论不存在或不属于此许愿')
      }
    }

    const comment = await prisma.comment.create({
      data,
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

    return comment
  }

  // 删除评论
  async deleteComment(id: string, userId: string) {
    const comment = await prisma.comment.findUnique({
      where: { id },
      select: { 
        user_id: true,
        wish_id: true
      }
    })

    if (!comment) {
      throw new Error('评论不存在')
    }

    // 检查权限：只有评论作者或许愿作者可以删除评论
    const wish = await prisma.wish.findUnique({
      where: { id: comment.wish_id },
      select: { user_id: true }
    })

    if (comment.user_id !== userId && wish?.user_id !== userId) {
      throw new Error('无权限删除此评论')
    }

    // 删除评论及其所有回复
    await prisma.comment.deleteMany({
      where: {
        OR: [
          { id },
          { parent_id: id }
        ]
      }
    })

    return { success: true }
  }

  // 获取用户的评论历史
  async getUserComments(userId: string, params: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = params
    const offset = (page - 1) * limit

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where: { user_id: userId },
        include: {
          wish: {
            select: {
              id: true,
              title: true,
              visibility: true,
              user_id: true
            }
          }
        },
        orderBy: { created_at: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.comment.count({
        where: { user_id: userId }
      })
    ])

    return {
      data: comments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // 获取评论详情（包含回复）
  async getCommentById(id: string) {
    const comment = await prisma.comment.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar_url: true
          }
        },
        wish: {
          select: {
            id: true,
            title: true,
            user_id: true
          }
        },
        replies: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar_url: true
              }
            }
          },
          orderBy: { created_at: 'asc' }
        }
      }
    })

    return comment
  }

  // 获取许愿的评论统计
  async getWishCommentStats(wishId: string) {
    const totalComments = await prisma.comment.count({
      where: { wish_id: wishId }
    })

    const topLevelComments = await prisma.comment.count({
      where: {
        wish_id: wishId,
        parent_id: null
      }
    })

    const replies = totalComments - topLevelComments

    return {
      total: totalComments,
      topLevel: topLevelComments,
      replies
    }
  }
}