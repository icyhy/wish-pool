'use client'

import React from 'react'
import { Comment } from '@/types'
import { CommentItem } from './comment-item'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageCircle, Send } from 'lucide-react'

interface CommentSectionProps {
  wishId: string
  wishAuthorId: string
  comments: Array<Comment & {
    user?: { id: string; username: string; avatar_url?: string }
    replies?: Array<Comment & { user?: { id: string; username: string; avatar_url?: string } }>
  }>
  currentUserId?: string
  onAddComment?: (content: string) => Promise<void>
  onReplyComment?: (commentId: string, content: string) => Promise<void>
  onDeleteComment?: (commentId: string) => Promise<void>
  onLoadMore?: () => Promise<void>
  hasMore?: boolean
  isLoading?: boolean
}

export function CommentSection({
  wishId,
  wishAuthorId,
  comments,
  currentUserId,
  onAddComment,
  onReplyComment,
  onDeleteComment,
  onLoadMore,
  hasMore = false,
  isLoading = false
}: CommentSectionProps) {
  const [newComment, setNewComment] = React.useState('')
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmitComment = async () => {
    if (!onAddComment || !newComment.trim()) return
    
    setIsSubmitting(true)
    try {
      await onAddComment(newComment.trim())
      setNewComment('')
    } catch (error) {
      console.error('评论发送失败:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleSubmitComment()
    }
  }

  return (
    <div id="comments" className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <MessageCircle className="mr-2 h-5 w-5" />
            评论 ({comments.length})
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* 发表评论表单 */}
          {currentUserId ? (
            <div className="space-y-4">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="写下你的评论... (Ctrl+Enter 发送)"
                rows={4}
                className="resize-none"
              />
              <div className="flex justify-between items-center">
                <p className="text-xs text-muted-foreground">
                  按 Ctrl+Enter 快速发送
                </p>
                <Button
                  onClick={handleSubmitComment}
                  disabled={!newComment.trim() || isSubmitting}
                  size="sm"
                >
                  <Send className="mr-1 h-4 w-4" />
                  {isSubmitting ? '发送中...' : '发送评论'}
                </Button>
              </div>
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="text-center py-8">
                <MessageCircle className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground mb-4">
                  登录后即可参与评论讨论
                </p>
                <Button asChild>
                  <a href="/auth/login">登录</a>
                </Button>
              </CardContent>
            </Card>
          )}
          
          {/* 评论列表 */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageCircle className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p>还没有评论，来发表第一条吧！</p>
              </div>
            ) : (
              <>
                {comments.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    currentUserId={currentUserId}
                    wishAuthorId={wishAuthorId}
                    onReply={onReplyComment}
                    onDelete={onDeleteComment}
                  />
                ))}
                
                {hasMore && (
                  <div className="text-center pt-4">
                    <Button
                      variant="outline"
                      onClick={onLoadMore}
                      disabled={isLoading}
                    >
                      {isLoading ? '加载中...' : '加载更多评论'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}