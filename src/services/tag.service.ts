import { prisma } from '@/lib/prisma'

export class TagService {
  // 获取所有标签
  async getAllTags() {
    const tags = await prisma.tag.findMany({
      include: {
        _count: {
          select: {
            wish_tags: true
          }
        }
      },
      orderBy: [
        { wish_tags: { _count: 'desc' } }, // 按使用频率排序
        { created_at: 'desc' }
      ]
    })

    return tags.map(tag => ({
      ...tag,
      _count: {
        wishes: tag._count.wish_tags
      }
    }))
  }

  // 获取热门标签
  async getPopularTags(limit: number = 20) {
    const tags = await prisma.tag.findMany({
      include: {
        _count: {
          select: {
            wish_tags: true
          }
        }
      },
      orderBy: {
        wish_tags: {
          _count: 'desc'
        }
      },
      take: limit
    })

    return tags.map(tag => ({
      ...tag,
      _count: {
        wishes: tag._count.wish_tags
      }
    }))
  }

  // 根据slug获取标签
  async getTagBySlug(slug: string) {
    const tag = await prisma.tag.findUnique({
      where: { slug },
      include: {
        _count: {
          select: {
            wish_tags: true
          }
        }
      }
    })

    if (!tag) return null

    return {
      ...tag,
      _count: {
        wishes: tag._count.wish_tags
      }
    }
  }

  // 根据标签获取许愿列表
  async getWishesByTag(slug: string, params: {
    page?: number
    limit?: number
    sort?: 'hot' | 'recent' | 'expiring'
    userId?: string
  }) {
    const { page = 1, limit = 20, sort = 'recent', userId } = params
    const offset = (page - 1) * limit

    const tag = await this.getTagBySlug(slug)
    if (!tag) {
      throw new Error('标签不存在')
    }

    let orderBy: any = { created_at: 'desc' }
    
    if (sort === 'hot') {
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
      status: 'ACTIVE',
      wish_tags: {
        some: {
          tag: {
            slug
          }
        }
      }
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
      tag,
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

  // 创建标签
  async createTag(data: {
    name: string
    color: string
  }) {
    const slug = this.generateSlug(data.name)
    
    // 检查是否已存在
    const existingTag = await prisma.tag.findFirst({
      where: {
        OR: [
          { name: data.name },
          { slug }
        ]
      }
    })

    if (existingTag) {
      throw new Error('标签已存在')
    }

    const tag = await prisma.tag.create({
      data: {
        ...data,
        slug
      }
    })

    return tag
  }

  // 搜索标签
  async searchTags(query: string, limit: number = 10) {
    const tags = await prisma.tag.findMany({
      where: {
        OR: [
          {
            name: {
              contains: query,
              mode: 'insensitive'
            }
          },
          {
            slug: {
              contains: this.generateSlug(query),
              mode: 'insensitive'
            }
          }
        ]
      },
      include: {
        _count: {
          select: {
            wish_tags: true
          }
        }
      },
      orderBy: {
        wish_tags: {
          _count: 'desc'
        }
      },
      take: limit
    })

    return tags.map(tag => ({
      ...tag,
      _count: {
        wishes: tag._count.wish_tags
      }
    }))
  }

  // 获取标签的使用趋势
  async getTagTrends(slug: string, days: number = 30) {
    const tag = await this.getTagBySlug(slug)
    if (!tag) {
      throw new Error('标签不存在')
    }

    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000)

    // 按日期分组统计标签使用情况
    const trends = await prisma.$queryRaw`
      SELECT 
        DATE(w.created_at) as date,
        COUNT(*) as count
      FROM wishes w
      JOIN wish_tags wt ON w.id = wt.wish_id
      JOIN tags t ON wt.tag_id = t.id
      WHERE t.slug = ${slug}
        AND w.created_at >= ${startDate}
        AND w.created_at <= ${endDate}
      GROUP BY DATE(w.created_at)
      ORDER BY date ASC
    `

    return trends
  }

  // 获取相关标签
  async getRelatedTags(slug: string, limit: number = 10) {
    // 获取与指定标签经常一起使用的其他标签
    const relatedTags = await prisma.$queryRaw`
      SELECT 
        t.id,
        t.name,
        t.slug,
        t.color,
        COUNT(*) as co_occurrence_count
      FROM tags t
      JOIN wish_tags wt1 ON t.id = wt1.tag_id
      JOIN wish_tags wt2 ON wt1.wish_id = wt2.wish_id
      JOIN tags current_tag ON wt2.tag_id = current_tag.id
      WHERE current_tag.slug = ${slug}
        AND t.slug != ${slug}
      GROUP BY t.id, t.name, t.slug, t.color
      ORDER BY co_occurrence_count DESC
      LIMIT ${limit}
    `

    return relatedTags
  }

  // 删除未使用的标签
  async cleanupUnusedTags() {
    const unusedTags = await prisma.tag.findMany({
      where: {
        wish_tags: {
          none: {}
        }
      }
    })

    if (unusedTags.length > 0) {
      await prisma.tag.deleteMany({
        where: {
          id: {
            in: unusedTags.map(tag => tag.id)
          }
        }
      })
    }

    return {
      deleted: unusedTags.length,
      tags: unusedTags
    }
  }

  // 生成slug的私有方法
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
}