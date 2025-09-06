'use client'

import React from 'react'
import Link from 'next/link'
import { formatTimeAgo, getTimeUntilDeadline } from '@/lib/utils'
import { Wish } from '@/types'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Heart, 
  MessageCircle, 
  Bookmark, 
  Clock, 
  Eye,
  MoreHorizontal,
  Flag
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface WishCardProps {
  wish: Wish & {
    tags?: Array<{ id: string; name: string; color: string; slug: string }>
    user?: { id: string; username: string; avatar_url?: string }
    _count?: { reactions: number; comments: number }
    heat_score?: number
  }
  currentUserId?: string
  showActions?: boolean
  compact?: boolean
  onReaction?: (wishId: string, type: 'LIKE' | 'FAVORITE' | 'FOLLOW') => Promise<void>
  onDelete?: (wishId: string) => Promise<void>
}

export function WishCard({ 
  wish, 
  currentUserId, 
  showActions = true, 
  compact = false,
  onReaction,
  onDelete
}: WishCardProps) {
  const [isReacting, setIsReacting] = React.useState(false)
  const timeUntil = getTimeUntilDeadline(wish.deadline)
  const isOwner = currentUserId === wish.user_id
  
  const handleReaction = async (type: 'LIKE' | 'FAVORITE' | 'FOLLOW') => {
    if (!onReaction || isReacting) return
    
    setIsReacting(true)
    try {
      await onReaction(wish.id, type)
    } catch (error) {
      console.error('Failed to react:', error)
    } finally {
      setIsReacting(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete || !isOwner) return
    
    if (confirm('确定要删除这个许愿吗？此操作不可撤销。')) {
      try {
        await onDelete(wish.id)
      } catch (error) {
        console.error('Failed to delete:', error)
      }
    }
  }

  const getStatusBadge = () => {
    switch (wish.status) {
      case 'REALIZED':
        return <Badge className="bg-green-100 text-green-800 border-green-200">已实现</Badge>
      case 'ABANDONED':
        return <Badge variant="secondary">已放弃</Badge>
      case 'EXPIRED':
        return <Badge variant="destructive">已过期</Badge>
      default:
        return null
    }
  }

  const getUrgencyBadge = () => {
    if (wish.status !== 'ACTIVE' || timeUntil.isExpired) return null
    
    if (timeUntil.days <= 1) {
      return <Badge variant="destructive" className="text-xs">紧急</Badge>
    } else if (timeUntil.days <= 7) {
      return <Badge className="bg-orange-100 text-orange-800 border-orange-200 text-xs">即将到期</Badge>
    }
    return null
  }

  return (
    <Card className={`transition-all hover:shadow-md ${compact ? 'p-4' : ''}`}>
      <CardHeader className={compact ? 'p-0 pb-3' : ''}>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={wish.user?.avatar_url} alt={wish.user?.username} />
              <AvatarFallback>
                {wish.user?.username?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{wish.user?.username}</p>
              <p className="text-xs text-muted-foreground">
                {formatTimeAgo(wish.created_at)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {getStatusBadge()}
            {getUrgencyBadge()}
            
            {showActions && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/wish/${wish.id}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      查看详情
                    </Link>
                  </DropdownMenuItem>
                  
                  {isOwner ? (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href={`/wish/${wish.id}/edit`}>
                          编辑
                        </Link>
                      </DropdownMenuItem>
                      {wish.status === 'ACTIVE' && (
                        <>
                          <DropdownMenuItem>
                            标记为已实现
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            标记为已放弃
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            推迟截止日期
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="text-destructive"
                        onClick={handleDelete}
                      >
                        删除
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <DropdownMenuItem>
                      <Flag className="mr-2 h-4 w-4" />
                      举报
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className={compact ? 'p-0 py-3' : ''}>
        <Link href={`/wish/${wish.id}`} className="block group">
          <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors line-clamp-2">
            {wish.title}
          </h3>
          <p className="text-muted-foreground mb-3 line-clamp-3">
            {wish.content}
          </p>
        </Link>
        
        {/* 标签 */}
        {wish.tags && wish.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {wish.tags.map((tag) => (
              <Link key={tag.id} href={`/tags/${tag.slug}`}>
                <Badge 
                  variant="secondary" 
                  className="text-xs hover:bg-accent"
                  style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                >
                  {tag.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}
        
        {/* 截止时间 */}
        {wish.status === 'ACTIVE' && (
          <div className="flex items-center text-sm text-muted-foreground mb-3">
            <Clock className="mr-1 h-4 w-4" />
            {timeUntil.isExpired ? (
              <span className="text-destructive">已过期</span>
            ) : (
              <span>
                还剩 {timeUntil.days > 0 && `${timeUntil.days}天`}
                {timeUntil.hours > 0 && `${timeUntil.hours}小时`}
                {timeUntil.minutes > 0 && `${timeUntil.minutes}分钟`}
              </span>
            )}
          </div>
        )}
      </CardContent>

      {showActions && (
        <CardFooter className={`flex items-center justify-between ${compact ? 'p-0 pt-3' : ''}`}>
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-muted-foreground hover:text-red-500"
              onClick={() => handleReaction('LIKE')}
              disabled={isReacting}
            >
              <Heart className="mr-1 h-4 w-4" />
              {wish._count?.reactions || 0}
            </Button>
            
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-muted-foreground hover:text-blue-500"
              asChild
            >
              <Link href={`/wish/${wish.id}#comments`}>
                <MessageCircle className="mr-1 h-4 w-4" />
                {wish._count?.comments || 0}
              </Link>
            </Button>
            
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-muted-foreground hover:text-yellow-500"
              onClick={() => handleReaction('FAVORITE')}
              disabled={isReacting}
            >
              <Bookmark className="h-4 w-4" />
            </Button>
          </div>
          
          {wish.heat_score !== undefined && (
            <div className="text-xs text-muted-foreground">
              热度: {wish.heat_score.toFixed(1)}
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  )
}