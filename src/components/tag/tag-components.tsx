'use client'

import React from 'react'
import Link from 'next/link'
import { Tag } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Hash, TrendingUp, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TagListProps {
  tags: Array<Tag & { _count?: { wishes: number } }>
  showCount?: boolean
  limit?: number
  className?: string
}

export function TagList({ tags, showCount = true, limit, className }: TagListProps) {
  const displayTags = limit ? tags.slice(0, limit) : tags

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {displayTags.map((tag) => (
        <Link key={tag.id} href={`/tags/${tag.slug}`}>
          <Badge
            variant="secondary"
            className="hover:bg-accent transition-colors cursor-pointer"
            style={{ 
              backgroundColor: `${tag.color}20`, 
              color: tag.color,
              borderColor: `${tag.color}40`
            }}
          >
            <Hash className="mr-1 h-3 w-3" />
            {tag.name}
            {showCount && tag._count && (
              <span className="ml-1 text-xs opacity-75">
                ({tag._count.wishes})
              </span>
            )}
          </Badge>
        </Link>
      ))}
    </div>
  )
}

interface TagCloudProps {
  tags: Array<Tag & { _count?: { wishes: number } }>
  maxItems?: number
  className?: string
}

export function TagCloud({ tags, maxItems = 50, className }: TagCloudProps) {
  // 按使用次数排序
  const sortedTags = [...tags]
    .sort((a, b) => (b._count?.wishes || 0) - (a._count?.wishes || 0))
    .slice(0, maxItems)

  // 计算字体大小权重
  const maxCount = Math.max(...sortedTags.map(tag => tag._count?.wishes || 0))
  const minCount = Math.min(...sortedTags.map(tag => tag._count?.wishes || 0))

  const getFontSize = (count: number) => {
    if (maxCount === minCount) return 'text-sm'
    const ratio = (count - minCount) / (maxCount - minCount)
    if (ratio > 0.8) return 'text-xl'
    if (ratio > 0.6) return 'text-lg'
    if (ratio > 0.4) return 'text-base'
    if (ratio > 0.2) return 'text-sm'
    return 'text-xs'
  }

  return (
    <div className={cn("flex flex-wrap gap-3 items-center", className)}>
      {sortedTags.map((tag) => (
        <Link key={tag.id} href={`/tags/${tag.slug}`}>
          <span
            className={cn(
              "transition-colors hover:opacity-80 cursor-pointer font-medium",
              getFontSize(tag._count?.wishes || 0)
            )}
            style={{ color: tag.color }}
          >
            #{tag.name}
          </span>
        </Link>
      ))}
    </div>
  )
}

interface PopularTagsProps {
  tags: Array<Tag & { _count?: { wishes: number } }>
  limit?: number
  showTrends?: boolean
}

export function PopularTags({ tags, limit = 10, showTrends = false }: PopularTagsProps) {
  const popularTags = tags
    .sort((a, b) => (b._count?.wishes || 0) - (a._count?.wishes || 0))
    .slice(0, limit)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center text-lg">
          <TrendingUp className="mr-2 h-5 w-5" />
          热门标签
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {popularTags.map((tag, index) => (
            <Link key={tag.id} href={`/tags/${tag.slug}`}>
              <div className="flex items-center justify-between p-2 rounded-lg hover:bg-accent transition-colors cursor-pointer">
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-medium text-muted-foreground w-6">
                    #{index + 1}
                  </span>
                  <Badge
                    variant="secondary"
                    style={{ 
                      backgroundColor: `${tag.color}20`, 
                      color: tag.color 
                    }}
                  >
                    {tag.name}
                  </Badge>
                </div>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span>{tag._count?.wishes || 0}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
        
        <div className="pt-4">
          <Button variant="outline" size="sm" asChild className="w-full">
            <Link href="/tags">查看全部标签</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

interface TagSelectorProps {
  selectedTags: string[]
  onTagsChange: (tags: string[]) => void
  suggestions?: Tag[]
  maxTags?: number
  placeholder?: string
}

export function TagSelector({
  selectedTags,
  onTagsChange,
  suggestions = [],
  maxTags = 5,
  placeholder = "输入标签..."
}: TagSelectorProps) {
  const [input, setInput] = React.useState('')
  const [showSuggestions, setShowSuggestions] = React.useState(false)

  const filteredSuggestions = suggestions.filter(tag =>
    tag.name.toLowerCase().includes(input.toLowerCase()) &&
    !selectedTags.includes(tag.name)
  )

  const addTag = (tagName: string) => {
    if (selectedTags.length < maxTags && !selectedTags.includes(tagName)) {
      onTagsChange([...selectedTags, tagName])
    }
    setInput('')
    setShowSuggestions(false)
  }

  const removeTag = (tagName: string) => {
    onTagsChange(selectedTags.filter(tag => tag !== tagName))
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && input.trim()) {
      e.preventDefault()
      addTag(input.trim())
    }
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder={placeholder}
          disabled={selectedTags.length >= maxTags}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        
        {showSuggestions && filteredSuggestions.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-40 overflow-y-auto">
            {filteredSuggestions.slice(0, 10).map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => addTag(tag.name)}
                className="w-full px-3 py-2 text-left hover:bg-accent transition-colors"
              >
                <Badge
                  variant="secondary"
                  style={{ 
                    backgroundColor: `${tag.color}20`, 
                    color: tag.color 
                  }}
                >
                  {tag.name}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedTags.map((tagName) => (
            <Badge key={tagName} variant="secondary" className="flex items-center gap-1">
              {tagName}
              <button
                type="button"
                onClick={() => removeTag(tagName)}
                className="ml-1 hover:text-destructive"
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      )}
      
      <p className="text-xs text-muted-foreground">
        {selectedTags.length}/{maxTags} 个标签
      </p>
    </div>
  )
}