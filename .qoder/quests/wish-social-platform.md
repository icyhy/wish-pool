# 许愿社交平台设计文档

## 概述

许愿社交平台是一个基于 Next.js + Supabase + Vercel 架构的现代化社交网站，用户可以发布、管理和互动许愿内容。平台提供公共许愿池和个人许愿池两种模式，支持实时讨论、热度排名和标签分类。

### 核心价值
- **许愿管理**：用户可以创建、跟踪和管理个人愿望
- **社交互动**：支持点赞、评论、收藏等社交功能
- **热度排名**：基于互动数据的智能排序算法
- **标签分类**：便于发现和筛选相关内容

## 技术栈

### 前端技术
- **框架**：Next.js 14 (App Router) + TypeScript
- **样式**：Tailwind CSS + shadcn/ui 组件库
- **状态管理**：React内置状态 + SWR数据缓存
- **表单校验**：Zod (前后端共享)

### 后端技术
- **数据库**：Supabase Postgres (托管)
- **ORM**：Prisma (与Supabase集成)
- **认证**：Supabase Auth + @supabase/auth-helpers-nextjs
- **存储**：Supabase Storage (头像等文件)
- **实时通信**：Supabase Realtime (可选)

### 部署平台
- **托管**：Vercel
- **缓存**：ISR + Edge Runtime
- **定时任务**：Vercel Cron Jobs
- **监控**：基础请求日志 + 错误追踪

## 架构设计

### 系统架构图

```mermaid
graph TB
    A[客户端 Browser] --> B[Vercel CDN/Edge]
    B --> C[Next.js App Router]
    C --> D[Supabase Auth]
    C --> E[Supabase Database]
    C --> F[Supabase Storage]
    C --> G[Supabase Realtime]
    
    H[Vercel Cron] --> I[定时任务 API]
    I --> E
    
    J[Prisma ORM] --> E
    C --> J
```

### 核心业务流程

#### 许愿生命周期

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: 创建许愿
    ACTIVE --> REALIZED: 用户还愿
    ACTIVE --> ABANDONED: 用户放弃
    ACTIVE --> EXPIRED: 到达截止日期
    ACTIVE --> ACTIVE: 推迟截止日期(≤90天)
    
    REALIZED --> [*]
    ABANDONED --> [*] 
    EXPIRED --> [*]
    
    note right of ACTIVE: 参与公共池排名
    note right of REALIZED: 从公共池移除
    note right of ABANDONED: 从公共池移除  
    note right of EXPIRED: 自动移除
```

#### 用户权限模型

```mermaid
graph LR
    A[游客] --> B[浏览公共内容]
    A --> C[查看排行榜]
    A --> D[阅读讨论]
    
    E[已登录用户] --> F[创建许愿]
    E --> G[互动操作]
    E --> H[管理个人许愿]
    E --> I[参与讨论]
    
    J[许愿作者] --> K[编辑许愿]
    J --> L[更改状态]
    J --> M[删除许愿]
```

## 数据模型

### 核心实体关系

```mermaid
erDiagram
    PROFILES {
        uuid id PK
        text username UK
        text email
        text avatar_url
        timestamp created_at
    }
    
    WISHES {
        uuid id PK
        uuid user_id FK
        text title
        text content
        timestamp deadline
        enum visibility
        enum status
        timestamp created_at
        timestamp updated_at
    }
    
    TAGS {
        uuid id PK
        text name UK
        text slug UK
        text color
        timestamp created_at
    }
    
    WISH_TAGS {
        uuid wish_id FK
        uuid tag_id FK
    }
    
    COMMENTS {
        uuid id PK
        uuid wish_id FK
        uuid user_id FK
        text content
        uuid parent_id FK
        timestamp created_at
    }
    
    REACTIONS {
        uuid id PK
        uuid wish_id FK
        uuid user_id FK
        enum type
        timestamp created_at
    }
    
    HEAT_SNAPSHOTS {
        uuid id PK
        uuid wish_id FK
        numeric score
        timestamp captured_at
    }
    
    PROFILES ||--o{ WISHES : creates
    PROFILES ||--o{ COMMENTS : writes
    PROFILES ||--o{ REACTIONS : gives
    WISHES ||--o{ WISH_TAGS : has
    TAGS ||--o{ WISH_TAGS : belongs_to
    WISHES ||--o{ COMMENTS : receives
    WISHES ||--o{ REACTIONS : receives
    WISHES ||--o{ HEAT_SNAPSHOTS : tracked
    COMMENTS ||--o{ COMMENTS : replies_to
```

### 数据库枚举类型

| 枚举类型 | 值 | 说明 |
|---------|---|------|
| Visibility | PUBLIC, PRIVATE | 许愿可见性 |
| WishStatus | ACTIVE, REALIZED, ABANDONED, EXPIRED | 许愿状态 |
| ReactionType | LIKE, FAVORITE, FOLLOW | 用户反应类型 |

### 行级安全策略 (RLS)

#### Profiles表策略
- **读取**：公开资料所有人可读，私人信息仅本人可读
- **写入**：仅用户本人可以更新自己的资料
- **插入**：自动创建，关联auth.users

#### Wishes表策略  
- **读取**：公开许愿所有人可读，私有许愿仅作者可读
- **写入**：仅作者可以修改自己的许愿
- **删除**：仅作者可以删除自己的许愿

#### Comments表策略
- **读取**：对应许愿可见的评论可读
- **写入**：仅登录用户可评论
- **删除**：仅评论作者可删除

#### Reactions表策略
- **读取**：所有人可读
- **写入**：仅登录用户可操作
- **删除**：仅反应者本人可取消

## API接口设计

### 认证相关接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| POST | /api/auth/register | 用户注册 | 公开 |
| POST | /api/auth/login | 用户登录 | 公开 |
| POST | /api/auth/logout | 用户登出 | 已登录 |
| GET | /api/auth/profile | 获取用户信息 | 已登录 |

### 许愿相关接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| GET | /api/wishes | 获取许愿列表 | 公开 |
| POST | /api/wishes | 创建许愿 | 已登录 |
| GET | /api/wishes/[id] | 获取许愿详情 | 公开 |
| PATCH | /api/wishes/[id] | 更新许愿 | 作者 |
| DELETE | /api/wishes/[id] | 删除许愿 | 作者 |
| PATCH | /api/wishes/[id]/realize | 标记已实现 | 作者 |
| PATCH | /api/wishes/[id]/abandon | 标记已放弃 | 作者 |
| PATCH | /api/wishes/[id]/postpone | 推迟截止日期 | 作者 |

### 排行榜接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| GET | /api/leaderboard | 获取排行榜 | 公开 |
| GET | /api/leaderboard/hot | 热门排行 | 公开 |
| GET | /api/leaderboard/recent | 最新排行 | 公开 |
| GET | /api/leaderboard/expiring | 即将到期 | 公开 |

### 标签相关接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| GET | /api/tags | 获取标签列表 | 公开 |
| GET | /api/tags/[slug] | 获取标签详情 | 公开 |
| GET | /api/tags/[slug]/wishes | 获取标签下许愿 | 公开 |

### 评论相关接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| GET | /api/wishes/[id]/comments | 获取评论列表 | 公开 |
| POST | /api/wishes/[id]/comments | 发表评论 | 已登录 |
| DELETE | /api/comments/[id] | 删除评论 | 作者 |

### 互动相关接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| POST | /api/wishes/[id]/reactions | 添加反应 | 已登录 |
| DELETE | /api/wishes/[id]/reactions | 取消反应 | 已登录 |
| GET | /api/wishes/[id]/reactions | 获取反应统计 | 公开 |

### 系统任务接口

| 方法 | 路径 | 功能 | 权限 |
|-----|------|------|------|
| POST | /api/tasks/expire | 处理过期许愿 | 系统 |
| POST | /api/tasks/heat | 更新热度分数 | 系统 |

## 页面架构设计

### 页面路由结构

```
/                          - 首页 (公共许愿池概览)
├── /leaderboard          - 排行榜页面
│   ├── ?sort=hot         - 按热度排序
│   ├── ?sort=recent      - 按时间排序  
│   └── ?sort=expiring    - 按到期时间排序
├── /wish/[id]            - 许愿详情页
├── /new                  - 创建许愿页
├── /me/                  - 个人中心
│   ├── /wishes           - 我的许愿管理
│   ├── /favorites        - 我的收藏
│   └── /profile          - 个人资料
├── /tags/[slug]          - 标签聚合页
├── /auth/
│   ├── /login            - 登录页
│   ├── /register         - 注册页
│   └── /reset            - 重置密码页
└── /search               - 搜索结果页
```

### 组件层次结构

```mermaid
graph TD
    A[Layout] --> B[Header]
    A --> C[Main Content]
    A --> D[Footer]
    
    B --> E[Navigation]
    B --> F[Search Bar]
    B --> G[User Menu]
    B --> H[Theme Toggle]
    
    C --> I[Page Components]
    I --> J[WishCard]
    I --> K[CommentList]
    I --> L[TagList]
    I --> M[LeaderBoard]
    
    J --> N[WishActions]
    J --> O[WishMeta]
    
    K --> P[Comment]
    P --> Q[CommentActions]
```

## 业务逻辑层

### 热度计算算法

热度分数计算公式：
```
heat_score = (like_count * 1.0) + 
             (comment_count * 0.5) + 
             (favorite_count * 2.0) + 
             time_decay_factor
```

时间衰减因子：
```
time_decay = 1 / (1 + (hours_since_created / 168))  // 7天完全衰减
```

### 许愿状态管理

#### 状态转换规则
1. **ACTIVE** → **REALIZED**：用户手动标记完成
2. **ACTIVE** → **ABANDONED**：用户手动放弃
3. **ACTIVE** → **EXPIRED**：系统自动过期
4. **ACTIVE** → **ACTIVE**：推迟截止日期（≤90天）

#### 推迟规则
- 单次推迟最多90天
- 可多次推迟，但需要合理理由
- 推迟操作有频率限制

### 权限控制逻辑

#### 许愿权限矩阵

| 操作 | 游客 | 登录用户 | 作者 | 管理员 |
|------|------|----------|------|--------|
| 查看公开许愿 | ✓ | ✓ | ✓ | ✓ |
| 查看私有许愿 | ✗ | ✗ | ✓ | ✓ |
| 创建许愿 | ✗ | ✓ | ✓ | ✓ |
| 编辑许愿 | ✗ | ✗ | ✓ | ✓ |
| 删除许愿 | ✗ | ✗ | ✓ | ✓ |
| 点赞/收藏 | ✗ | ✓ | ✓ | ✓ |
| 发表评论 | ✗ | ✓ | ✓ | ✓ |

## 前端组件设计

### 核心组件架构

#### WishCard 组件
```typescript
interface WishCardProps {
  wish: Wish
  showActions?: boolean
  compact?: boolean
}
```

功能：
- 显示许愿基本信息
- 支持点赞、收藏、分享操作
- 显示剩余时间倒计时
- 响应式布局适配

#### CommentSection 组件
```typescript
interface CommentSectionProps {
  wishId: string
  initialComments?: Comment[]
  allowReply?: boolean
}
```

功能：
- 评论列表显示和分页
- 实时评论更新
- 支持@提及功能
- 防刷新和节流控制

#### TagSelector 组件
```typescript
interface TagSelectorProps {
  selectedTags: Tag[]
  onTagChange: (tags: Tag[]) => void
  maxTags?: number
}
```

功能：
- 标签选择和搜索
- 支持创建新标签
- 标签颜色自定义
- 最大标签数量限制

### 响应式布局策略

#### 断点设置
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px  
- **Desktop**: > 1024px

#### 布局适配
- 移动端：单列布局，底部导航
- 平板端：两列布局，侧边导航
- 桌面端：三列布局，固定侧边栏

## 数据流管理

### 状态管理策略

#### 全局状态
- 用户认证状态
- 主题设置
- 语言设置

#### 页面状态
- 列表数据缓存
- 分页状态
- 搜索过滤条件

#### 组件状态
- 表单输入状态
- UI交互状态
- 临时数据

### 缓存策略

#### 前端缓存
- SWR数据缓存：1分钟
- 图片资源缓存：24小时
- 静态资源缓存：7天

#### 后端缓存
- 排行榜数据：5分钟
- 标签列表：1小时
- 用户资料：30分钟

## 性能优化

### 前端优化

#### 代码分割
- 路由级代码分割
- 组件懒加载
- 第三方库按需引入

#### 图片优化
- Next.js Image组件
- WebP格式支持
- 响应式图片

#### 渲染优化
- 虚拟滚动（长列表）
- 骨架屏加载
- 预加载关键资源

### 后端优化

#### 数据库优化
- 合理索引设计
- 查询语句优化
- 连接池配置

#### API优化
- 响应压缩
- 并发控制
- 请求合并

#### 缓存优化
- Redis缓存层
- CDN静态资源
- 边缘计算

## 安全与合规

### 数据安全

#### 输入验证
- 前后端双重校验
- XSS防护
- SQL注入防护
- CSRF令牌验证

#### 权限控制
- 基于角色的访问控制
- 行级安全策略
- API访问频率限制

#### 数据保护
- 敏感信息加密
- 个人数据脱敏
- 日志安全存储

### 内容安全

#### 内容审核
- 敏感词过滤
- 垃圾内容检测
- 用户举报机制

#### 防刷机制
- IP频率限制
- 用户行为分析
- 验证码保护

## 监控与运维

### 应用监控

#### 性能监控
- 页面加载时间
- API响应时间
- 错误率统计

#### 业务监控
- 用户活跃度
- 功能使用率
- 转化率分析

### 日志系统

#### 日志分类
- 应用日志：业务操作记录
- 错误日志：异常和错误信息  
- 访问日志：用户行为轨迹
- 安全日志：安全相关事件

#### 日志格式
```json
{
  "timestamp": "2024-01-01T00:00:00Z",
  "level": "INFO",
  "requestId": "uuid",
  "userId": "uuid",
  "action": "create_wish",
  "message": "用户创建新许愿",
  "metadata": {}
}
```

## 测试策略

### 测试类型

#### 单元测试
- 业务逻辑函数
- 工具函数
- 组件渲染

#### 集成测试
- API接口测试
- 数据库操作测试
- 第三方服务集成

#### 端到端测试
- 关键用户流程
- 跨浏览器兼容性
- 性能基准测试

### 测试覆盖率

| 测试类型 | 目标覆盖率 |
|---------|------------|
| 单元测试 | 80% |
| 集成测试 | 70% |
| 端到端测试 | 主要流程100% |

## 部署与运维

### 环境配置

#### 开发环境
- 本地数据库
- 热重载开发服务器
- 调试工具配置

#### 测试环境
- 模拟生产数据
- 自动化测试流水线
- 性能测试环境

#### 生产环境
- 高可用部署
- 负载均衡配置
- 备份恢复策略

### CI/CD流程

```mermaid
graph LR
    A[代码提交] --> B[自动化测试]
    B --> C[构建打包]
    C --> D[部署到测试环境]
    D --> E[集成测试]
    E --> F[部署到生产环境]
    F --> G[健康检查]
    G --> H[监控报警]
```

### 备份策略

#### 数据备份
- 每日自动备份
- 增量备份策略
- 异地备份存储

#### 代码备份
- Git版本控制
- 多个远程仓库
- 标签发布管理

## 扩展规划

### 功能扩展

#### 短期规划（1-3个月）
- 移动端App
- 推送通知系统
- 高级搜索功能

#### 中期规划（3-6个月）
- 社群功能
- 内容推荐算法
- 数据统计看板

#### 长期规划（6-12个月）
- 国际化支持
- AI内容助手
- 区块链积分系统

### 技术优化

#### 架构升级
- 微服务化改造
- 事件驱动架构
- 实时数据处理

#### 性能提升
- 数据库分片
- 读写分离
- 缓存层优化