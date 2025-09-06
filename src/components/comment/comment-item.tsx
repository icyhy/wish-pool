'use client'

import React from 'react'
import { formatTimeAgo } from '@/lib/utils'
import { Comment } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Textarea } from '@/components/ui/textarea'
import { Reply, MoreHorizontal, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface CommentItemProps {
  comment: Comment & {
    user?: { id: string; username: string; avatar_url?: string }
    replies?: Array<Comment & { user?: { id: string; username: string; avatar_url?: string } }>
  }
  currentUserId?: string
  wishAuthorId?: string
  onReply?: (commentId: string, content: string) => Promise<void>
  onDelete?: (commentId: string) => Promise<void>
  level?: number
}

export function CommentItem({ 
  comment, 
  currentUserId, 
  wishAuthorId,
  onReply, 
  onDelete,
  level = 0
}: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = React.useState(false)
  const [replyContent, setReplyContent] = React.useState('')
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const canDelete = currentUserId === comment.user_id || currentUserId === wishAuthorId
  const isAuthor = comment.user_id === wishAuthorId

  const handleReply = async () => {
    if (!onReply || !replyContent.trim()) return
    
    setIsSubmitting(true)
    try {
      await onReply(comment.id, replyContent.trim())
      setReplyContent('')
      setShowReplyForm(false)
    } catch (error) {
      console.error('回复失败:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete) return
    
    if (confirm('确定要删除这条评论吗？')) {
      try {
        await onDelete(comment.id)
      } catch (error) {
        console.error('删除失败:', error)
      }
    }
  }

  return (
    <div className={`${level > 0 ? 'ml-8 mt-4' : ''}`}>
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={comment.user?.avatar_url} alt={comment.user?.username} />
              <AvatarFallback>
                {comment.user?.username?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium">
                    {comment.user?.username}
                    {isAuthor && (
                      <span className="ml-2 px-2 py-0.5 text-xs bg-primary/10 text-primary rounded">
                        作者
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatTimeAgo(comment.created_at)}
                  </p>
                </div>
                
                {canDelete && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem 
                        className="text-destructive"
                        onClick={handleDelete}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              
              <p className="mt-2 text-sm text-foreground whitespace-pre-wrap">
                {comment.content}
              </p>
              
              {currentUserId && level < 2 && (
                <div className="mt-3 flex items-center space-x-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowReplyForm(!showReplyForm)}
                    className="text-muted-foreground hover:text-foreground h-8 px-2"
                  >
                    <Reply className="mr-1 h-3 w-3" />
                    回复
                  </Button>
                </div>
              )}
              
              {showReplyForm && (
                <div className="mt-4 space-y-3">
                  <Textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="写下你的回复..."
                    rows={3}
                  />
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowReplyForm(false)
                        setReplyContent('')
                      }}
                    >
                      取消
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleReply}
                      disabled={!replyContent.trim() || isSubmitting}
                    >
                      {isSubmitting ? '发送中...' : '回复'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* 回复列表 */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-2">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              wishAuthorId={wishAuthorId}
              onReply={onReply}
              onDelete={onDelete}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}