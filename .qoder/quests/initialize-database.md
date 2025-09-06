# 初始化数据库与项目启动设计文档

## 概述

本文档提供了许愿池社交平台的数据库初始化、本地环境搭建和基本功能测试的完整指导。项目采用Next.js 14 + Supabase + Prisma的技术架构，需要完成数据库Schema部署、环境配置和功能验证。

## 技术栈

```mermaid
graph TB
    A[Next.js 14 App Router] --> B[TypeScript]
    A --> C[Tailwind CSS]
    A --> D[shadcn/ui组件库]
    
    E[Supabase] --> F[PostgreSQL数据库]
    E --> G[Authentication认证]
    E --> H[Row Level Security]
    
    I[Prisma ORM] --> F
    J[SWR状态管理] --> A
    K[Vercel部署] --> A
```

## 数据库架构设计

### 核心数据模型

```mermaid
erDiagram
    profiles ||--o{ wishes : "用户创建"
    profiles ||--o{ comments : "用户评论"
    profiles ||--o{ reactions : "用户反应"
    
    wishes ||--o{ wish_tags : "许愿标签"
    tags ||--o{ wish_tags : "标签关联"
    wishes ||--o{ comments : "许愿评论"
    wishes ||--o{ reactions : "许愿反应"
    wishes ||--o{ heat_snapshots : "热度快照"
    
    comments ||--o{ comments : "评论回复"
    
    profiles {
        uuid id PK
        text username UK
        text email UK
        text avatar_url
        timestamp created_at
        timestamp updated_at
    }
    
    wishes {
        uuid id PK
        uuid user_id FK
        text title
        text content
        timestamp deadline
        visibility visibility
        wish_status status
        timestamp created_at
        timestamp updated_at
    }
    
    tags {
        uuid id PK
        text name UK
        text slug UK
        text color
        timestamp created_at
    }
    
    comments {
        uuid id PK
        uuid wish_id FK
        uuid user_id FK
        text content
        uuid parent_id FK
        timestamp created_at
    }
    
    reactions {
        uuid id PK
        uuid wish_id FK
        uuid user_id FK
        reaction_type type
        timestamp created_at
    }
```

### 数据库初始化流程

```mermaid
flowchart TD
    A[开始] --> B[创建Supabase项目]
    B --> C[获取数据库连接信息]
    C --> D[配置环境变量]
    D --> E[执行init.sql - 创建表结构]
    E --> F[执行rls.sql - 配置安全策略]
    F --> G[运行Prisma生成客户端]
    G --> H[验证数据库连接]
    H --> I[数据库初始化完成]
```

## 环境配置

### 必需环境变量

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase项目URL | `https://xxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 匿名访问密钥 | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `SUPABASE_SERVICE_ROLE_KEY` | 服务角色密钥 | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `DATABASE_URL` | 数据库连接字符串 | `postgresql://user:pass@host:5432/db?pgbouncer=true` |
| `DIRECT_URL` | 直连数据库URL | `postgresql://user:pass@host:5432/db` |
| `NEXTAUTH_SECRET` | NextAuth加密密钥 | `your-secret-key` |
| `NEXTAUTH_URL` | 应用基础URL | `http://localhost:3000` |

### 环境配置流程

```mermaid
sequenceDiagram
    participant Dev as 开发者
    participant Supabase as Supabase平台
    participant Local as 本地环境
    participant DB as PostgreSQL数据库
    
    Dev->>Supabase: 1. 创建新项目
    Supabase->>Dev: 2. 返回项目URL和API密钥
    Dev->>Local: 3. 创建.env.local文件
    Dev->>Local: 4. 配置环境变量
    Dev->>Supabase: 5. 执行SQL初始化脚本
    Supabase->>DB: 6. 创建数据表和索引
    Dev->>Local: 7. 运行prisma generate
    Local->>DB: 8. 建立数据库连接
```

## 数据库初始化步骤

### 1. 创建Supabase项目

访问[Supabase Dashboard](https://app.supabase.com)并创建新项目：
- 选择组织
- 输入项目名称：`wish-pool`
- 选择数据库密码
- 选择地区（建议选择离用户最近的区域）

### 2. 获取连接信息

在项目设置中获取以下信息：
- Project URL
- Project API keys (anon public, service_role)
- Database URL

### 3. 执行数据库脚本

#### 基础表结构初始化 (init.sql)

```sql
-- 关键表创建示例
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE wishes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    visibility visibility DEFAULT 'PUBLIC',
    status wish_status DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 行级安全策略配置 (rls.sql)

```sql
-- 启用RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;

-- 基础安全策略
CREATE POLICY "Public profiles are viewable by everyone" ON profiles
    FOR SELECT USING (true);

CREATE POLICY "Public wishes are viewable by everyone" ON wishes
    FOR SELECT USING (visibility = 'PUBLIC' OR auth.uid()::text = user_id::text);
```

### 4. Prisma客户端配置

安装依赖并生成客户端：

```bash
npm install
npx prisma generate
npx prisma db push  # 同步Schema到数据库
```

## 本地启动流程

### 启动前检查列表

```mermaid
flowchart TD
    A[环境检查] --> B{Node.js >= 18?}
    B -->|否| C[安装Node.js]
    B -->|是| D[检查npm版本]
    C --> D
    D --> E{npm >= 7?}
    E -->|否| F[升级npm]
    E -->|是| G[检查环境变量]
    F --> G
    G --> H{.env.local存在?}
    H -->|否| I[创建环境变量文件]
    H -->|是| J[验证变量完整性]
    I --> J
    J --> K[安装项目依赖]
    K --> L[启动开发服务器]
```

### 启动命令序列

```bash
# 1. 验证Node.js环境
node --version  # 应该 >= 18

# 2. 安装项目依赖
npm install

# 3. 生成Prisma客户端
npx prisma generate

# 4. 验证数据库连接
npx prisma db push

# 5. 启动开发服务器
npm run dev
```

### 启动验证检查

项目启动后访问 `http://localhost:3000` 验证以下内容：

| 检查项 | 期望结果 | 验证方法 |
|--------|----------|----------|
| 页面加载 | 正常显示首页 | 浏览器访问根路径 |
| 数据库连接 | 无连接错误 | 检查控制台日志 |
| 认证系统 | 登录/注册功能可用 | 点击登录按钮 |
| API路由 | 返回正确响应 | 检查网络请求 |

## 基本功能测试

### 功能测试流程

```mermaid
graph TD
    A[用户认证测试] --> B[许愿创建测试]
    B --> C[许愿展示测试]
    C --> D[互动功能测试]
    D --> E[评论系统测试]
    E --> F[标签功能测试]
    F --> G[排行榜测试]
    G --> H[个人中心测试]
```

### 1. 用户认证功能测试

#### 注册流程测试

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant S as Supabase Auth
    participant D as 数据库
    
    U->>F: 1. 提交注册信息
    F->>S: 2. 调用signUp API
    S->>U: 3. 发送验证邮件
    U->>S: 4. 点击邮件链接验证
    S->>D: 5. 创建用户记录
    S->>F: 6. 返回认证状态
    F->>U: 7. 跳转到首页
```

#### 测试用例

| 测试场景 | 输入数据 | 期望结果 |
|----------|----------|----------|
| 正常注册 | 有效邮箱+密码 | 发送验证邮件 |
| 邮箱重复 | 已存在邮箱 | 显示错误提示 |
| 密码太短 | 少于6位密码 | 显示验证错误 |
| 登录成功 | 正确凭据 | 跳转首页 |
| 登录失败 | 错误凭据 | 显示错误信息 |

### 2. 许愿管理功能测试

#### 创建许愿测试

测试路径：`/new` → 填写表单 → 提交

| 字段 | 测试数据 | 验证规则 |
|------|----------|----------|
| 标题 | "学会弹吉他" | 长度1-30字符 |
| 内容 | "希望在年底前学会..." | 长度1-500字符 |
| 截止日期 | 未来日期 | 必须大于当前时间 |
| 可见性 | PUBLIC/PRIVATE | 枚举值验证 |
| 标签 | ["音乐", "技能"] | 可选，多选 |

#### 许愿展示测试

```mermaid
flowchart LR
    A[首页列表] --> B[许愿详情页]
    B --> C[展示完整信息]
    C --> D[加载相关评论]
    D --> E[显示互动数据]
    E --> F[检查权限控制]
```

### 3. 社交互动功能测试

#### 反应系统测试

测试反应类型：
- 👍 点赞 (LIKE)
- ⭐ 收藏 (FAVORITE)  
- 👁️ 关注 (FOLLOW)

验证逻辑：
- 用户可以对同一许愿进行多种反应
- 重复点击应该取消反应
- 实时更新反应计数
- 未登录用户无法进行反应

#### 评论系统测试

```mermaid
stateDiagram-v2
    [*] --> 发表评论
    发表评论 --> 评论已发布
    评论已发布 --> 回复评论
    回复评论 --> 嵌套回复
    嵌套回复 --> 删除评论
    删除评论 --> [*]
```

测试场景：
- 发表根级评论
- 回复他人评论  
- 嵌套回复（二级回复）
- 删除自己的评论
- 权限控制验证

### 4. 标签系统测试

#### 标签创建和关联

| 功能 | 测试步骤 | 验证点 |
|------|----------|--------|
| 创建标签 | 在许愿表单中输入新标签 | 自动创建新标签记录 |
| 标签关联 | 选择已存在标签 | 建立many-to-many关系 |
| 标签搜索 | 按标签筛选许愿 | 返回正确的许愿列表 |
| 标签统计 | 查看标签使用次数 | 显示准确的计数 |

### 5. 排行榜功能测试

#### 热度计算验证

热度评分算法验证：
```
热度分数 = (点赞数 × 1) + (收藏数 × 2) + (关注数 × 3) + (评论数 × 1.5)
时间衰减 = 1 / (1 + 小时差 / 24)
最终分数 = 热度分数 × 时间衰减
```

测试数据准备：
- 创建多个测试许愿
- 模拟不同的互动数据
- 验证排序准确性

### 6. 数据持久性测试

#### 数据库约束验证

```mermaid
graph TD
    A[外键约束测试] --> B[删除用户]
    B --> C[级联删除许愿]
    C --> D[级联删除评论]
    D --> E[级联删除反应]
    
    F[唯一约束测试] --> G[重复用户名]
    G --> H[重复邮箱]
    H --> I[重复标签名]
    
    J[非空约束测试] --> K[必填字段验证]
    K --> L[数据类型验证]
```

## 常见问题排查

### 数据库连接问题

| 错误类型 | 可能原因 | 解决方案 |
|----------|----------|----------|
| 连接超时 | 网络问题或URL错误 | 检查DATABASE_URL格式 |
| 认证失败 | 密码错误 | 重新获取数据库密码 |
| SSL错误 | SSL配置问题 | 添加`?sslmode=require`参数 |

### 环境变量问题

```bash
# 验证环境变量加载
npm run dev --verbose

# 检查特定变量
echo $NEXT_PUBLIC_SUPABASE_URL
```

### Prisma相关问题

```bash
# 重新生成客户端
npx prisma generate --force

# 重置数据库（开发环境）
npx prisma db push --force-reset

# 查看数据库状态
npx prisma studio
```

## 性能监控

### 关键指标监控

| 指标类型 | 监控内容 | 正常范围 |
|----------|----------|----------|
| 页面加载 | 首屏渲染时间 | < 2秒 |
| API响应 | 数据库查询时间 | < 500ms |
| 内存使用 | Node.js内存占用 | < 512MB |
| 数据库 | 连接池使用率 | < 80% |

### 监控工具配置

```mermaid
graph LR
    A[Next.js内置分析] --> B[Vercel Analytics]
    C[Supabase监控] --> D[数据库指标]
    E[浏览器DevTools] --> F[性能分析]
    G[日志系统] --> H[错误追踪]
```