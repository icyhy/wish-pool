'use client'

import React from 'react'
import { Leaderboard, QuickStats } from '@/components/leaderboard'
// import { HeatService } from '@/services'

export default function LeaderboardPage() {
  const [sortType, setSortType] = React.useState<'hot' | 'recent' | 'expiring'>('hot')
  const [wishes, setWishes] = React.useState([])
  const [isLoading, setIsLoading] = React.useState(true)

  // Mock data for demonstration
  React.useEffect(() => {
    // TODO: Replace with actual API calls
    setIsLoading(false)
  }, [sortType])

  const mockStats = {
    totalWishes: 1234,
    activeWishes: 567,
    realizedWishes: 89,
    averageHeat: 42.5
  }

  const handleReaction = async (wishId: string, type: 'LIKE' | 'FAVORITE' | 'FOLLOW') => {
    // TODO: Implement reaction handling
    console.log('Reaction:', wishId, type)
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">排行榜</h1>
        <p className="text-muted-foreground">
          发现最受欢迎的许愿，见证他人的梦想与坚持
        </p>
      </div>

      <QuickStats stats={mockStats} />

      <Leaderboard
        wishes={wishes}
        sortType={sortType}
        onSortChange={setSortType}
        onReaction={handleReaction}
        isLoading={isLoading}
      />
    </div>
  )
}