# 许愿池社交平台

一个基于 Next.js + Supabase + Vercel 架构的现代化社交网站，用户可以发布、管理和互动许愿内容。

## 技术栈

- **前端**: Next.js 14 + TypeScript + Tailwind CSS + shadcn/ui
- **后端**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **ORM**: Prisma
- **部署**: Vercel
- **状态管理**: React内置状态 + SWR

## 环境配置

### 1. 环境变量设置

复制 `.env.local.example` 为 `.env.local` 并填入以下配置：

```env
# Supabase配置
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# 数据库配置
DATABASE_URL=your_supabase_database_url
DIRECT_URL=your_supabase_direct_url

# Next.js配置
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
```

### 2. 数据库设置

#### 创建Supabase项目

1. 访问 [Supabase Dashboard](https://app.supabase.com)
2. 创建新项目
3. 记录项目URL和API密钥

#### 初始化数据库schema

在Supabase Dashboard的SQL编辑器中运行以下脚本：

1. **基础表结构**: 运行 `supabase/init.sql`
2. **行级安全策略**: 运行 `supabase/rls.sql`

或者使用Prisma迁移：

```bash
# 生成Prisma客户端
npx prisma generate

# 推送数据库schema
npx prisma db push

# 查看数据库
npx prisma studio
```

### 3. 安装依赖

```bash
npm install
```

### 4. 运行开发服务器

```bash
npm run dev
```

应用将在 http://localhost:3000 运行。

## 项目结构

```
src/
├── app/                 # Next.js App Router页面
│   ├── (auth)/         # 认证相关页面
│   ├── leaderboard/    # 排行榜页面
│   ├── me/             # 个人中心
│   ├── wish/           # 许愿详情页
│   ├── new/            # 创建许愿
│   ├── tags/           # 标签页面
│   └── api/            # API路由
├── components/         # React组件
│   ├── ui/             # 基础UI组件
│   ├── wish/           # 许愿相关组件
│   ├── comment/        # 评论组件
│   └── layout/         # 布局组件
├── lib/                # 工具函数和配置
├── types/              # TypeScript类型定义
└── styles/             # 样式文件
```

## 核心功能

### 🌟 许愿管理
- 创建、编辑、删除许愿
- 设置截止日期和可见性
- 标记许愿状态（实现/放弃/过期）
- 推迟截止日期

### 💬 社交互动
- 点赞、收藏、关注许愿
- 发表评论和回复
- 实时讨论和通知

### 🏆 排行榜系统
- 热度排行（基于互动数据）
- 最新许愿
- 即将到期排行
- 标签分类排行

### 🏷️ 标签分类
- 创建和管理标签
- 按标签筛选许愿
- 标签热度统计

### 👤 用户系统
- 用户注册/登录/登出
- 个人资料管理
- 个人许愿池
- 收藏夹管理

## 开发指南

### 代码规范

- 使用TypeScript进行类型检查
- 遵循ESLint规则
- 使用Prettier格式化代码
- 组件使用函数式编程

### API设计

所有API路由位于 `src/app/api/` 目录：

- `/api/auth/*` - 用户认证
- `/api/wishes/*` - 许愿CRUD
- `/api/comments/*` - 评论管理
- `/api/reactions/*` - 用户反应
- `/api/tags/*` - 标签管理
- `/api/leaderboard/*` - 排行榜

### 数据库查询

使用Prisma Client进行数据库操作：

```typescript
import { prisma } from '@/lib/prisma'

// 查询许愿列表
const wishes = await prisma.wish.findMany({
  include: {
    user: true,
    tags: true,
    _count: {
      select: {
        reactions: true,
        comments: true
      }
    }
  }
})
```

## 部署

### Vercel部署

1. 连接GitHub仓库到Vercel
2. 设置环境变量
3. 自动部署

### 环境变量配置

在Vercel Dashboard中设置所有 `.env.local` 中的环境变量。

## 贡献

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启Pull Request

## 许可证

本项目采用MIT许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。