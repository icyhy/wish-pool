import React from 'react'
import Link from 'next/link'
import { Heart, Github, Twitter, Mail } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t bg-background">
      <div className="container py-8 md:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          {/* 品牌信息 */}
          <div className="flex flex-col space-y-3">
            <Link href="/" className="flex items-center space-x-2">
              <Heart className="h-6 w-6 text-primary" />
              <span className="font-bold">许愿池</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              分享你的愿望，见证彼此的成长
            </p>
          </div>

          {/* 功能导航 */}
          <div className="flex flex-col space-y-3">
            <h4 className="text-sm font-semibold">功能</h4>
            <nav className="flex flex-col space-y-2">
              <Link 
                href="/" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                许愿池
              </Link>
              <Link 
                href="/leaderboard" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                排行榜
              </Link>
              <Link 
                href="/new" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                创建许愿
              </Link>
            </nav>
          </div>

          {/* 用户相关 */}
          <div className="flex flex-col space-y-3">
            <h4 className="text-sm font-semibold">用户</h4>
            <nav className="flex flex-col space-y-2">
              <Link 
                href="/me/wishes" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                我的许愿
              </Link>
              <Link 
                href="/me/favorites" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                我的收藏
              </Link>
              <Link 
                href="/me/profile" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                个人设置
              </Link>
            </nav>
          </div>

          {/* 帮助与支持 */}
          <div className="flex flex-col space-y-3">
            <h4 className="text-sm font-semibold">帮助</h4>
            <nav className="flex flex-col space-y-2">
              <Link 
                href="/about" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                关于我们
              </Link>
              <Link 
                href="/privacy" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                隐私政策
              </Link>
              <Link 
                href="/terms" 
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                服务条款
              </Link>
            </nav>
          </div>
        </div>

        {/* 底部信息 */}
        <div className="mt-8 flex flex-col items-center justify-between border-t pt-8 sm:flex-row">
          <div className="flex flex-col items-center space-y-2 sm:items-start">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} 许愿池. 保留所有权利.
            </p>
            <p className="text-xs text-muted-foreground">
              让每一个愿望都值得被听见
            </p>
          </div>

          {/* 社交媒体链接 */}
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <Link 
              href="https://github.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Github className="h-5 w-5" />
              <span className="sr-only">GitHub</span>
            </Link>
            <Link 
              href="https://twitter.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Twitter className="h-5 w-5" />
              <span className="sr-only">Twitter</span>
            </Link>
            <Link 
              href="mailto:contact@wishpool.com"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Mail className="h-5 w-5" />
              <span className="sr-only">邮件联系</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}