'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  Home, 
  Trophy, 
  Plus, 
  User, 
  Heart,
  Search,
  Tag
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()

  const isActive = (path: string) => pathname === path || pathname.startsWith(path)

  const navigationItems = [
    {
      title: '首页',
      href: '/',
      icon: Home,
      description: '浏览所有公开许愿'
    },
    {
      title: '排行榜',
      href: '/leaderboard',
      icon: Trophy,
      description: '热门许愿排行'
    },
    {
      title: '标签',
      href: '/tags',
      icon: Tag,
      description: '按标签浏览'
    },
    {
      title: '搜索',
      href: '/search',
      icon: Search,
      description: '搜索许愿内容'
    }
  ]

  const userItems = [
    {
      title: '我的许愿',
      href: '/me/wishes',
      icon: User,
      description: '管理我的许愿'
    },
    {
      title: '我的收藏',
      href: '/me/favorites',
      icon: Heart,
      description: '查看收藏的许愿'
    }
  ]

  return (
    <aside className={`w-64 border-r bg-background ${className}`}>
      <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
        <div className="p-6">
          {/* 创建许愿按钮 */}
          <Button asChild className="w-full mb-6" size="lg">
            <Link href="/new">
              <Plus className="mr-2 h-4 w-4" />
              创建许愿
            </Link>
          </Button>

          {/* 主导航 */}
          <nav className="space-y-2">
            <div className="pb-2">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                浏览
              </h4>
            </div>
            {navigationItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
                  isActive(item.href)
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                <item.icon className="mr-3 h-4 w-4" />
                <div className="flex flex-col">
                  <span>{item.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </div>
              </Link>
            ))}
          </nav>

          {/* 用户导航 */}
          <nav className="space-y-2 mt-6">
            <div className="pb-2">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                个人
              </h4>
            </div>
            {userItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
                  isActive(item.href)
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                <item.icon className="mr-3 h-4 w-4" />
                <div className="flex flex-col">
                  <span>{item.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </div>
              </Link>
            ))}
          </nav>

          {/* 热门标签 */}
          <div className="mt-6">
            <div className="pb-2">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                热门标签
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {/* TODO: 从API获取热门标签 */}
              <Badge variant="secondary" className="text-xs">
                <Link href="/tags/学习">学习</Link>
              </Badge>
              <Badge variant="secondary" className="text-xs">
                <Link href="/tags/健康">健康</Link>
              </Badge>
              <Badge variant="secondary" className="text-xs">
                <Link href="/tags/旅行">旅行</Link>
              </Badge>
              <Badge variant="secondary" className="text-xs">
                <Link href="/tags/工作">工作</Link>
              </Badge>
              <Badge variant="secondary" className="text-xs">
                <Link href="/tags/生活">生活</Link>
              </Badge>
            </div>
          </div>

          {/* 统计信息 */}
          <div className="mt-6 rounded-lg bg-muted/50 p-4">
            <h4 className="text-sm font-semibold mb-3">今日数据</h4>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>新增许愿</span>
                <span className="font-medium">42</span>
              </div>
              <div className="flex justify-between">
                <span>实现许愿</span>
                <span className="font-medium">8</span>
              </div>
              <div className="flex justify-between">
                <span>活跃用户</span>
                <span className="font-medium">156</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}