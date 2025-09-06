'use client'

import React from 'react'
import { useParams } from 'next/navigation'
import { WishCard } from '@/components/wish/wish-card'
import { CommentSection } from '@/components/comment'
import { ReactionButtons } from '@/components/reaction'
import { TagList } from '@/components/tag'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Share2, Flag } from 'lucide-react'
// import { WishService, CommentService, ReactionService } from '@/services'

export default function WishDetailPage() {
  const params = useParams()
  const wishId = params.id as string

  const [wish, setWish] = React.useState<any>(null)
  const [comments, setComments] = React.useState([])
  const [reactions, setReactions] = React.useState({
    LIKE: { count: 0, users: [] },
    FAVORITE: { count: 0, users: [] },
    FOLLOW: { count: 0, users: [] }
  })
  const [userReactions, setUserReactions] = React.useState<any[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  // TODO: Replace with actual data fetching
  React.useEffect(() => {
    const fetchWishData = async () => {
      try {
        // Mock data
        setWish({
          id: wishId,
          title: '学会弹钢琴',
          content: '我一直梦想着能够流畅地弹奏钢琴。希望在今年内能够掌握基础的钢琴演奏技巧，并能够完整演奏一首喜欢的曲子。',
          deadline: '2024-12-31T23:59:59.000Z',
          status: 'ACTIVE',
          visibility: 'PUBLIC',
          created_at: '2024-01-01T00:00:00.000Z',
          updated_at: '2024-01-01T00:00:00.000Z',
          user: {
            id: 'user1',
            username: '音乐爱好者',
            avatar_url: null
          },
          tags: [
            { id: '1', name: '音乐', color: '#3b82f6', slug: 'music' },
            { id: '2', name: '学习', color: '#10b981', slug: 'learning' }
          ]
        })
        setIsLoading(false)
      } catch (error) {
        console.error('Failed to fetch wish:', error)
        setIsLoading(false)
      }
    }

    fetchWishData()
  }, [wishId])

  const handleReaction = async (type: 'LIKE' | 'FAVORITE' | 'FOLLOW') => {
    // TODO: Implement reaction handling
    console.log('Reaction:', type)
  }

  const handleAddComment = async (content: string) => {
    // TODO: Implement comment creation
    console.log('Adding comment:', content)
  }

  const handleReplyComment = async (commentId: string, content: string) => {
    // TODO: Implement comment reply
    console.log('Replying to comment:', commentId, content)
  }

  const handleDeleteComment = async (commentId: string) => {
    // TODO: Implement comment deletion
    console.log('Deleting comment:', commentId)
  }

  const handleShare = () => {
    if (navigator.share && wish) {
      navigator.share({
        title: wish.title,
        text: wish.content,
        url: window.location.href
      })
    } else {
      // Fallback to copying URL
      navigator.clipboard.writeText(window.location.href)
      alert('链接已复制到剪贴板')
    }
  }

  if (isLoading) {
    return (
      <div className="container max-w-4xl mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="h-64 bg-muted rounded" />
          <div className="h-32 bg-muted rounded" />
        </div>
      </div>
    )
  }

  if (!wish) {
    return (
      <div className="container max-w-4xl mx-auto py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">许愿不存在</h1>
        <p className="text-muted-foreground mb-6">
          抱歉，您访问的许愿可能已被删除或不存在。
        </p>
        <Button asChild>
          <a href="/">返回首页</a>
        </Button>
      </div>
    )
  }

  return (
    <div className="container max-w-4xl mx-auto py-8 space-y-8">
      {/* 返回按钮 */}
      <Button
        variant="ghost"
        onClick={() => window.history.back()}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        返回
      </Button>

      {/* 许愿详情 */}
      <div className="space-y-6">
        <WishCard
          wish={wish}
          showActions={false}
        />

        {/* 标签 */}
        {wish.tags && wish.tags.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-3">相关标签</h3>
              <TagList tags={wish.tags} />
            </CardContent>
          </Card>
        )}

        {/* 互动按钮 */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <ReactionButtons
                wishId={wish.id}
                reactions={reactions}
                userReactions={userReactions}
                onReaction={handleReaction}
              />
              
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" onClick={handleShare}>
                  <Share2 className="mr-1 h-4 w-4" />
                  分享
                </Button>
                <Button variant="outline" size="sm">
                  <Flag className="mr-1 h-4 w-4" />
                  举报
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 评论区 */}
        <CommentSection
          wishId={wish.id}
          wishAuthorId={wish.user_id}
          comments={comments}
          onAddComment={handleAddComment}
          onReplyComment={handleReplyComment}
          onDeleteComment={handleDeleteComment}
        />
      </div>
    </div>
  )
}