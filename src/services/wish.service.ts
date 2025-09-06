import { prisma } from '@/lib/prisma'
import { Wish, WishStatus, Visibility, PaginationParams, LeaderboardParams } from '@/types'

export class WishService {
  // 获取许愿列表
  async getWishes(params: LeaderboardParams & { userId?: string }) {
    const {
      page = 1,
      limit = 20,
      sort = 'hot',
      tags,
      userId
    } = params

    const offset = (page - 1) * limit
    
    let orderBy: any = { created_at: 'desc' }
    
    if (sort === 'hot') {
      // 基于热度分数排序（需要计算）
      orderBy = [
        { reactions: { _count: 'desc' } },
        { comments: { _count: 'desc' } },
        { created_at: 'desc' }
      ]
    } else if (sort === 'recent') {
      orderBy = { created_at: 'desc' }
    } else if (sort === 'expiring') {
      orderBy = { deadline: 'asc' }
    }

    const where: any = {
      status: 'ACTIVE'
    }

    // 如果不是查看自己的许愿，只显示公开的
    if (!userId) {
      where.visibility = 'PUBLIC'
    } else {
      where.OR = [
        { visibility: 'PUBLIC' },
        { user_id: userId }
      ]
    }

    // 标签筛选
    if (tags && tags.length > 0) {
      where.wish_tags = {
        some: {
          tag: {
            slug: { in: tags }
          }
        }
      }
    }

    const [wishes, total] = await Promise.all([
      prisma.wish.findMany({
        where,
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
        },
        orderBy,
        skip: offset,
        take: limit
      }),
      prisma.wish.count({ where })
    ])

    return {
      data: wishes.map(wish => ({
        ...wish,
        tags: wish.wish_tags.map(wt => wt.tag)
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // 获取单个许愿详情
  async getWishById(id: string, userId?: string) {
    const wish = await prisma.wish.findUnique({
      where: { id },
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
        reactions: {
          include: {
            user: {
              select: {
                id: true,
                username: true
              }
            }
          }
        },
        comments: {
          where: { parent_id: null },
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
              }
            }
          },
          orderBy: { created_at: 'desc' }
        },
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      }
    })

    if (!wish) return null

    // 检查访问权限
    if (wish.visibility === 'PRIVATE' && wish.user_id !== userId) {
      return null
    }

    return {
      ...wish,
      tags: wish.wish_tags.map(wt => wt.tag)
    }
  }

  // 创建许愿
  async createWish(data: {
    user_id: string
    title: string
    content: string
    deadline: string
    visibility?: Visibility
    tags?: string[]
  }) {
    const { tags, ...wishData } = data
    
    return await prisma.$transaction(async (tx) => {
      // 创建许愿
      const wish = await tx.wish.create({
        data: {
          ...wishData,
          deadline: new Date(wishData.deadline)
        }
      })

      // 处理标签
      if (tags && tags.length > 0) {
        const tagRecords = await Promise.all(
          tags.map(async (tagName) => {
            return await tx.tag.upsert({
              where: { name: tagName },
              update: {},
              create: {
                name: tagName,
                slug: this.generateSlug(tagName),
                color: this.generateRandomColor()
              }
            })
          })
        )

        // 关联标签
        await tx.wishTag.createMany({
          data: tagRecords.map(tag => ({
            wish_id: wish.id,
            tag_id: tag.id
          }))
        })
      }

      return await this.getWishById(wish.id, data.user_id)
    })
  }

  // 更新许愿
  async updateWish(id: string, userId: string, data: {
    title?: string
    content?: string
    deadline?: string
    visibility?: Visibility
    status?: WishStatus
    tags?: string[]
  }) {
    const wish = await prisma.wish.findUnique({
      where: { id },
      select: { user_id: true }
    })

    if (!wish || wish.user_id !== userId) {
      throw new Error('无权限修改此许愿')
    }

    const { tags, ...updateData } = data

    return await prisma.$transaction(async (tx) => {
      // 更新许愿基本信息
      await tx.wish.update({
        where: { id },
        data: {
          ...updateData,
          deadline: updateData.deadline ? new Date(updateData.deadline) : undefined,
          updated_at: new Date()
        }
      })

      // 更新标签关联
      if (tags !== undefined) {
        // 删除现有标签关联
        await tx.wishTag.deleteMany({
          where: { wish_id: id }
        })

        // 添加新标签关联
        if (tags.length > 0) {
          const tagRecords = await Promise.all(
            tags.map(async (tagName) => {
              return await tx.tag.upsert({
                where: { name: tagName },
                update: {},
                create: {
                  name: tagName,
                  slug: this.generateSlug(tagName),
                  color: this.generateRandomColor()
                }
              })
            })
          )

          await tx.wishTag.createMany({
            data: tagRecords.map(tag => ({
              wish_id: id,
              tag_id: tag.id
            }))
          })
        }
      }

      return await this.getWishById(id, userId)
    })
  }

  // 删除许愿
  async deleteWish(id: string, userId: string) {
    const wish = await prisma.wish.findUnique({
      where: { id },
      select: { user_id: true }
    })

    if (!wish || wish.user_id !== userId) {
      throw new Error('无权限删除此许愿')
    }

    await prisma.wish.delete({
      where: { id }
    })

    return { success: true }
  }

  // 推迟许愿截止日期
  async postponeWish(id: string, userId: string, newDeadline: string) {
    const wish = await prisma.wish.findUnique({
      where: { id },
      select: { 
        user_id: true, 
        deadline: true,
        status: true
      }
    })

    if (!wish || wish.user_id !== userId) {
      throw new Error('无权限修改此许愿')
    }

    if (wish.status !== 'ACTIVE') {
      throw new Error('只有进行中的许愿才能推迟截止日期')
    }

    const newDate = new Date(newDeadline)
    const currentDate = new Date()
    const maxDate = new Date(currentDate.getTime() + 90 * 24 * 60 * 60 * 1000) // 90天后

    if (newDate <= currentDate) {
      throw new Error('新的截止日期必须在当前时间之后')
    }

    if (newDate > maxDate) {
      throw new Error('推迟时间不能超过90天')
    }

    await prisma.wish.update({
      where: { id },
      data: {
        deadline: newDate,
        updated_at: new Date()
      }
    })

    return await this.getWishById(id, userId)
  }

  // 标记许愿为已实现
  async realizeWish(id: string, userId: string) {
    return await this.updateWishStatus(id, userId, 'REALIZED' as WishStatus)
  }

  // 标记许愿为已放弃
  async abandonWish(id: string, userId: string) {
    return await this.updateWishStatus(id, userId, 'ABANDONED' as WishStatus)
  }

  // 更新许愿状态的私有方法
  private async updateWishStatus(id: string, userId: string, status: WishStatus) {
    const wish = await prisma.wish.findUnique({
      where: { id },
      select: { user_id: true, status: true }
    })

    if (!wish || wish.user_id !== userId) {
      throw new Error('无权限修改此许愿')
    }

    if (wish.status !== 'ACTIVE') {
      throw new Error('只有进行中的许愿才能修改状态')
    }

    await prisma.wish.update({
      where: { id },
      data: {
        status,
        updated_at: new Date()
      }
    })

    return await this.getWishById(id, userId)
  }

  // 获取用户的许愿
  async getUserWishes(userId: string, params: PaginationParams) {
    const { page = 1, limit = 20 } = params
    const offset = (page - 1) * limit

    const [wishes, total] = await Promise.all([
      prisma.wish.findMany({
        where: { user_id: userId },
        include: {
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
        },
        orderBy: { created_at: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.wish.count({
        where: { user_id: userId }
      })
    ])

    return {
      data: wishes.map(wish => ({
        ...wish,
        tags: wish.wish_tags.map(wt => wt.tag)
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // 工具方法：生成slug
  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/[^\w\-\u4e00-\u9fff]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '')
  }

  // 工具方法：生成随机颜色
  private generateRandomColor(): string {
    const colors = [
      '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
      '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
      '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
      '#ec4899', '#f43f5e'
    ]
    return colors[Math.floor(Math.random() * colors.length)]
  }
}