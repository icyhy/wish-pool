'use client'

import React from 'react'
import { ReactionType } from '@/types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Heart, Bookmark, UserPlus, HeartHandshake } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ReactionButtonsProps {
  wishId: string
  reactions: {
    LIKE: { count: number; users: any[] }
    FAVORITE: { count: number; users: any[] }
    FOLLOW: { count: number; users: any[] }
  }
  userReactions: ReactionType[]
  currentUserId?: string
  onReaction: (type: ReactionType) => Promise<void>
  disabled?: boolean
}

export function ReactionButtons({
  wishId,
  reactions,
  userReactions,
  currentUserId,
  onReaction,
  disabled = false
}: ReactionButtonsProps) {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleReaction = async (type: ReactionType) => {
    if (!currentUserId || isLoading) return
    
    setIsLoading(true)
    try {
      await onReaction(type)
    } catch (error) {
      console.error('反应操作失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const isReacted = (type: ReactionType) => userReactions.includes(type)

  if (!currentUserId) {
    return (
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-1 text-muted-foreground">
          <Heart className="h-4 w-4" />
          <span className="text-sm">{reactions.LIKE.count}</span>
        </div>
        <div className="flex items-center space-x-1 text-muted-foreground">
          <Bookmark className="h-4 w-4" />
          <span className="text-sm">{reactions.FAVORITE.count}</span>
        </div>
        <div className="flex items-center space-x-1 text-muted-foreground">
          <UserPlus className="h-4 w-4" />
          <span className="text-sm">{reactions.FOLLOW.count}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center space-x-2">
      {/* 点赞按钮 */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleReaction('LIKE')}
        disabled={disabled || isLoading}
        className={cn(
          "flex items-center space-x-1 transition-colors",
          isReacted('LIKE') 
            ? "text-red-500 hover:text-red-600" 
            : "text-muted-foreground hover:text-red-500"
        )}
      >
        <Heart className={cn("h-4 w-4", isReacted('LIKE') && "fill-current")} />
        <span className="text-sm">{reactions.LIKE.count}</span>
      </Button>

      {/* 收藏按钮 */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleReaction('FAVORITE')}
        disabled={disabled || isLoading}
        className={cn(
          "flex items-center space-x-1 transition-colors",
          isReacted('FAVORITE') 
            ? "text-yellow-500 hover:text-yellow-600" 
            : "text-muted-foreground hover:text-yellow-500"
        )}
      >
        <Bookmark className={cn("h-4 w-4", isReacted('FAVORITE') && "fill-current")} />
        <span className="text-sm">{reactions.FAVORITE.count}</span>
      </Button>

      {/* 关注按钮 */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleReaction('FOLLOW')}
        disabled={disabled || isLoading}
        className={cn(
          "flex items-center space-x-1 transition-colors",
          isReacted('FOLLOW') 
            ? "text-blue-500 hover:text-blue-600" 
            : "text-muted-foreground hover:text-blue-500"
        )}
      >
        <UserPlus className={cn("h-4 w-4", isReacted('FOLLOW') && "fill-current")} />
        <span className="text-sm">{reactions.FOLLOW.count}</span>
      </Button>
    </div>
  )
}

interface ReactionStatsProps {
  reactions: {
    LIKE: { count: number; users: any[] }
    FAVORITE: { count: number; users: any[] }
    FOLLOW: { count: number; users: any[] }
  }
  className?: string
}

export function ReactionStats({ reactions, className }: ReactionStatsProps) {
  const totalReactions = reactions.LIKE.count + reactions.FAVORITE.count + reactions.FOLLOW.count
  
  if (totalReactions === 0) {
    return null
  }

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <HeartHandshake className="h-4 w-4 text-muted-foreground" />
      <div className="flex items-center space-x-1 text-sm text-muted-foreground">
        {reactions.LIKE.count > 0 && (
          <Badge variant="secondary" className="text-xs">
            ❤️ {reactions.LIKE.count}
          </Badge>
        )}
        {reactions.FAVORITE.count > 0 && (
          <Badge variant="secondary" className="text-xs">
            ⭐ {reactions.FAVORITE.count}
          </Badge>
        )}
        {reactions.FOLLOW.count > 0 && (
          <Badge variant="secondary" className="text-xs">
            👥 {reactions.FOLLOW.count}
          </Badge>
        )}
      </div>
    </div>
  )
}