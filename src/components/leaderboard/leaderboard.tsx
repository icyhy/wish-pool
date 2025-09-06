'use client'

import React from 'react'
import { Wish } from '@/types'
import { WishCard } from '@/components/wish/wish-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Trophy, 
  Flame, 
  Clock, 
  TrendingUp,
  Medal,
  Award,
  Crown
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface LeaderboardProps {
  wishes: Array<Wish & {
    user?: { id: string; username: string; avatar_url?: string }
    tags?: Array<{ id: string; name: string; color: string; slug: string }>
    _count?: { reactions: number; comments: number }
    heat_score?: number
  }>
  sortType: 'hot' | 'recent' | 'expiring'
  onSortChange: (sort: 'hot' | 'recent' | 'expiring') => void
  currentUserId?: string
  onReaction?: (wishId: string, type: 'LIKE' | 'FAVORITE' | 'FOLLOW') => Promise<void>
  isLoading?: boolean
}

export function Leaderboard({
  wishes,
  sortType,
  onSortChange,
  currentUserId,
  onReaction,
  isLoading = false
}: LeaderboardProps) {
  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Crown className="h-5 w-5 text-yellow-500" />
      case 1:
        return <Medal className="h-5 w-5 text-gray-400" />
      case 2:
        return <Award className="h-5 w-5 text-amber-600" />
      default:
        return <span className="text-muted-foreground font-bold">#{index + 1}</span>
    }
  }

  const getSortConfig = (type: 'hot' | 'recent' | 'expiring') => {
    switch (type) {
      case 'hot':
        return {
          title: '热门排行',
          icon: Flame,
          description: '基于互动热度排序',
          color: 'text-red-500'
        }
      case 'recent':
        return {
          title: '最新许愿',
          icon: TrendingUp,
          description: '按创建时间排序',
          color: 'text-blue-500'
        }
      case 'expiring':
        return {
          title: '即将到期',
          icon: Clock,
          description: '按截止时间排序',
          color: 'text-orange-500'
        }
    }
  }

  const currentSort = getSortConfig(sortType)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Trophy className="mr-2 h-6 w-6 text-yellow-500" />
            许愿排行榜
          </CardTitle>
        </div>
        
        {/* 排序选项 */}
        <div className="flex items-center space-x-2">
          {(['hot', 'recent', 'expiring'] as const).map((sort) => {
            const config = getSortConfig(sort)
            const isActive = sortType === sort
            
            return (
              <Button
                key={sort}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => onSortChange(sort)}
                className={cn(
                  "flex items-center space-x-1",
                  isActive && config.color
                )}
              >
                <config.icon className="h-4 w-4" />
                <span>{config.title}</span>
              </Button>
            )
          })}
        </div>
        
        <p className="text-sm text-muted-foreground">
          {currentSort.description}
        </p>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-32 bg-muted rounded-lg" />
              </div>
            ))}
          </div>
        ) : wishes.length === 0 ? (
          <div className="text-center py-12">
            <Trophy className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">暂无排行数据</p>
          </div>
        ) : (
          <div className="space-y-4">
            {wishes.map((wish, index) => (
              <div key={wish.id} className="relative">
                {/* 排名标识 */}
                <div className="absolute -left-2 top-4 z-10 flex items-center justify-center w-8 h-8 bg-background border rounded-full shadow-sm">
                  {getRankIcon(index)}
                </div>
                
                {/* 许愿卡片 */}
                <div className="ml-6">
                  <WishCard
                    wish={wish}
                    currentUserId={currentUserId}
                    onReaction={onReaction}
                    compact={true}
                  />
                </div>
                
                {/* 热度分数（热门排行时显示） */}
                {sortType === 'hot' && wish.heat_score !== undefined && (
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="text-xs">
                      🔥 {wish.heat_score.toFixed(1)}
                    </Badge>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface QuickStatsProps {
  stats: {
    totalWishes: number
    activeWishes: number
    realizedWishes: number
    averageHeat: number
  }
}

export function QuickStats({ stats }: QuickStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            <div>
              <p className="text-2xl font-bold">{stats.totalWishes}</p>
              <p className="text-xs text-muted-foreground">总许愿数</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Flame className="h-5 w-5 text-red-500" />
            <div>
              <p className="text-2xl font-bold">{stats.activeWishes}</p>
              <p className="text-xs text-muted-foreground">进行中</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Award className="h-5 w-5 text-green-500" />
            <div>
              <p className="text-2xl font-bold">{stats.realizedWishes}</p>
              <p className="text-xs text-muted-foreground">已实现</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            <div>
              <p className="text-2xl font-bold">{stats.averageHeat.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">平均热度</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}