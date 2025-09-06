'use client'

import React from 'react'
import { WishCard } from '@/components/wish/wish-card'
import { PopularTags } from '@/components/tag'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Heart, TrendingUp, Clock, Plus } from 'lucide-react'

export default function Home() {
  const [wishes, setWishes] = React.useState<any[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [filter, setFilter] = React.useState<'all' | 'hot' | 'recent'>('all')

  // Mock data
  React.useEffect(() => {
    // TODO: Replace with actual API call
    const mockWishes = [
      {
        id: '1',
        title: '学会弹钢琴',
        content: '我一直梦想着能够流畅地弹奏钢琴。希望在今年内能够掌握基础的钢琴演奏技巧。',
        deadline: '2024-12-31T23:59:59.000Z',
        status: 'ACTIVE',
        visibility: 'PUBLIC',
        created_at: '2024-01-01T00:00:00.000Z',
        user: { id: '1', username: '音乐爱好者', avatar_url: null },
        tags: [{ id: '1', name: '音乐', color: '#3b82f6', slug: 'music' }],
        _count: { reactions: 12, comments: 5 },
        heat_score: 45.2
      }
    ]
    setWishes(mockWishes)
    setIsLoading(false)
  }, [filter])

  const mockTags = [
    { id: '1', name: '学习', slug: 'learning', color: '#10b981', created_at: '2024-01-01T00:00:00.000Z', _count: { wishes: 156 } },
    { id: '2', name: '健康', slug: 'health', color: '#f59e0b', created_at: '2024-01-01T00:00:00.000Z', _count: { wishes: 89 } },
    { id: '3', name: '旅行', slug: 'travel', color: '#8b5cf6', created_at: '2024-01-01T00:00:00.000Z', _count: { wishes: 67 } }
  ]

  const handleReaction = async (wishId: string, type: 'LIKE' | 'FAVORITE' | 'FOLLOW') => {
    console.log('Reaction:', wishId, type)
  }

  return (
    <div className="space-y-8">
      {/* 首页横幅 */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-8 md:p-12">
        <div className="relative z-10">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            欢迎来到许愿池 🌟
          </h1>
          <p className="text-xl text-muted-foreground mb-6 max-w-2xl">
            分享你的愿望，见证彼此的成长。在这里，每一个梦想都值得被听见。
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button size="lg" asChild>
              <a href="/new">
                <Plus className="mr-2 h-5 w-5" />
                创建许愿
              </a>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <a href="/leaderboard">
                <TrendingUp className="mr-2 h-5 w-5" />
                查看排行榜
              </a>
            </Button>
          </div>
        </div>
        <div className="absolute right-0 top-0 h-full w-32 bg-gradient-to-l from-background to-transparent" />
      </section>

      {/* 主内容区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 许愿列表 */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">最新许愿</h2>
            <div className="flex items-center space-x-2">
              <Button
                variant={filter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('all')}
              >
                全部
              </Button>
              <Button
                variant={filter === 'hot' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('hot')}
              >
                <TrendingUp className="mr-1 h-4 w-4" />
                热门
              </Button>
              <Button
                variant={filter === 'recent' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('recent')}
              >
                <Clock className="mr-1 h-4 w-4" />
                最新
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-48 bg-muted rounded-lg" />
                </div>
              ))}
            </div>
          ) : wishes.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Heart className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium mb-2">还没有许愿</h3>
                <p className="text-muted-foreground mb-4">
                  成为第一个分享愿望的人吧！
                </p>
                <Button asChild>
                  <a href="/new">创建第一个许愿</a>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {wishes.map((wish: any) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  onReaction={handleReaction}
                />
              ))}
              
              <div className="text-center">
                <Button variant="outline">加载更多</Button>
              </div>
            </div>
          )}
        </div>

        {/* 侧边栏 */}
        <div className="space-y-6">
          {/* 热门标签 */}
          <PopularTags tags={mockTags} />

          {/* 今日数据 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">今日数据</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">新增许愿</span>
                <span className="font-medium">42</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">实现许愿</span>
                <span className="font-medium text-green-600">8</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">活跃用户</span>
                <span className="font-medium">156</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}