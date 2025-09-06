import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Layout } from '@/components/layout'
import { AuthProvider } from '@/hooks/useAuth'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '许愿池 - 分享你的愿望',
  description: '一个温暖的许愿社交平台，在这里分享你的愿望，见证彼此的成长',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <AuthProvider>
          <Layout>
            {children}
          </Layout>
        </AuthProvider>
      </body>
    </html>
  )
}