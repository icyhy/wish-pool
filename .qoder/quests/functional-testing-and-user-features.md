# 功能测试和用户特性设计文档

## 1. 概述

本文档设计了wish-pool许愿池平台的功能测试体系和核心用户特性实现方案。基于Next.js 14 + Supabase + Prisma技术栈，使用Playwright进行端到端测试，确保数据新增、修改、保存等核心功能的稳定性和用户体验。

## 2. 技术架构

### 2.1 技术栈组成

```mermaid
graph TB
    A[前端层 - Next.js 14] --> B[API路由层]
    B --> C[服务层 - Services]
    C --> D[数据访问层 - Prisma ORM]
    D --> E[数据库层 - Supabase PostgreSQL]
    
    F[测试层 - Playwright] --> A
    F --> G[测试工具层]
    G --> H[页面对象模型]
    G --> I[测试数据管理器]
    G --> J[数据库验证器]
```

### 2.2 服务层架构

| 服务模块 | 职责范围 | 核心方法 |
|---------|---------|---------|
| WishService | 许愿CRUD操作 | createWish, updateWish, deleteWish, getWishes |
| CommentService | 评论系统管理 | addComment, editComment, deleteComment |
| ReactionService | 用户反应处理 | addReaction, removeReaction |
| TagService | 标签管理 | createTag, getTaggedWishes |
| HeatService | 热度计算 | calculateHeatScore, updateHeatSnapshot |

### 2.3 数据流架构

```mermaid
sequenceDiagram
    participant U as 用户界面
    participant A as API路由
    participant S as 服务层
    participant P as Prisma ORM
    participant D as Supabase数据库
    
    U->>A: 发起请求
    A->>S: 调用服务方法
    S->>P: 执行数据库操作
    P->>D: SQL查询/更新
    D-->>P: 返回结果
    P-->>S: 返回数据对象
    S-->>A: 返回业务数据
    A-->>U: 返回API响应
```

## 3. 核心功能测试设计

### 3.1 用户认证功能测试

#### 3.1.1 用户注册测试用例

```typescript
interface UserRegistrationTest {
  testCases: {
    successfulRegistration: {
      input: {
        username: string;
        email: string; 
        password: string;
      };
      expectedResult: {
        userCreated: boolean;
        databaseRecord: Profile;
        redirectToLogin: boolean;
      };
    };
    duplicateEmail: {
      input: { existingEmail: string };
      expectedError: "邮箱已存在";
    };
    duplicateUsername: {
      input: { existingUsername: string };
      expectedError: "用户名已存在";
    };
    passwordValidation: {
      weakPassword: { strength: "weak", minLength: 8 };
      strongPassword: { strength: "strong", complexity: true };
    };
  };
}
```

#### 3.1.2 用户登录测试用例

| 测试场景 | 输入数据 | 预期结果 | 数据库验证 |
|---------|---------|---------|------------|
| 成功登录 | 正确邮箱+密码 | 跳转到首页, 显示用户信息 | 会话记录创建 |
| 错误邮箱 | 不存在邮箱 | "邮箱或密码错误" | 无会话创建 |
| 错误密码 | 正确邮箱+错误密码 | "邮箱或密码错误" | 无会话创建 |
| 记住登录 | 勾选记住登录 | 刷新页面仍保持登录 | 持久会话创建 |

#### 3.1.3 权限验证测试

```mermaid
graph TD
    A[用户访问] --> B{是否登录?}
    B -->|否| C[重定向到登录页]
    B -->|是| D{访问权限检查}
    D -->|有权限| E[允许访问]
    D -->|无权限| F[显示权限错误]
    
    G[编辑操作] --> H{是否为资源所有者?}
    H -->|是| I[允许编辑]
    H -->|否| J[禁止编辑]
```

### 3.2 许愿管理功能测试

#### 3.2.1 许愿创建测试矩阵

| 测试维度 | 测试值 | 数据库验证点 |
|---------|-------|-------------|
| 标题长度 | 1-100字符 | wish.title字段 |
| 内容长度 | 1-1000字符 | wish.content字段 |
| 可见性 | PUBLIC/PRIVATE | wish.visibility字段 |
| 截止日期 | 未来日期 | wish.deadline字段 |
| 标签数量 | 0-10个标签 | wish_tags关联表 |

#### 3.2.2 许愿状态管理测试

```typescript
interface WishStatusTest {
  initialState: "ACTIVE";
  transitions: {
    realize: {
      from: "ACTIVE";
      to: "REALIZED";
      trigger: "用户标记实现";
      verification: "数据库status字段更新";
    };
    abandon: {
      from: "ACTIVE";
      to: "ABANDONED";
      trigger: "用户标记放弃";
      verification: "数据库status字段更新";
    };
    expire: {
      from: "ACTIVE";
      to: "EXPIRED";
      trigger: "系统自动过期";
      verification: "定时任务执行";
    };
  };
}
```

#### 3.2.3 许愿CRUD操作测试

| 操作类型 | 前端验证 | 后端验证 | 数据库验证 |
|---------|---------|---------|------------|
| 创建(Create) | 表单验证通过 | 数据格式校验 | 记录插入成功 |
| 查询(Read) | 数据正确显示 | 权限检查通过 | 数据查询准确 |
| 更新(Update) | UI状态更新 | 所有者权限验证 | 字段更新正确 |
| 删除(Delete) | 确认对话框 | 级联删除处理 | 相关数据清理 |

### 3.3 社交互动功能测试

#### 3.3.1 反应系统测试

```mermaid
stateDiagram-v2
    [*] --> 无反应
    无反应 --> 已点赞: 点击点赞
    无反应 --> 已收藏: 点击收藏
    无反应 --> 已关注: 点击关注
    已点赞 --> 无反应: 取消点赞
    已收藏 --> 无反应: 取消收藏
    已关注 --> 无反应: 取消关注
    已点赞 --> 已收藏: 点击收藏
    已收藏 --> 已关注: 点击关注
```

#### 3.3.2 评论系统测试用例

| 测试场景 | 操作流程 | 数据验证 |
|---------|---------|---------|
| 添加评论 | 输入内容→提交→显示评论 | comments表插入记录 |
| 回复评论 | 点击回复→输入内容→提交 | parent_id字段关联 |
| 编辑评论 | 点击编辑→修改内容→保存 | content字段更新 |
| 删除评论 | 点击删除→确认→移除显示 | 记录软删除或物理删除 |

## 4. 数据一致性测试设计

### 4.1 事务性操作测试

```typescript
interface TransactionTest {
  wishCreationWithTags: {
    operations: [
      "创建许愿记录",
      "创建/查找标签", 
      "建立许愿-标签关联"
    ];
    rollbackScenarios: [
      "标签创建失败",
      "关联建立失败"
    ];
    verification: "要么全部成功,要么全部回滚";
  };
}
```

### 4.2 级联删除测试

```mermaid
graph TD
    A[删除许愿] --> B[删除评论]
    A --> C[删除反应]
    A --> D[删除热度快照]
    A --> E[删除标签关联]
    B --> F[删除评论回复]
    
    G[数据一致性验证] --> H[孤儿记录检查]
    G --> I[外键约束检查]
    G --> J[引用完整性验证]
```

### 4.3 并发操作测试

| 并发场景 | 测试方法 | 预期行为 |
|---------|---------|---------|
| 同时点赞同一许愿 | 多用户并发操作 | 数据库唯一约束保护 |
| 同时编辑同一许愿 | 时间戳检查 | 乐观锁冲突检测 |
| 同时删除相关数据 | 事务隔离级别 | 数据一致性保持 |

## 5. 性能测试设计

### 5.1 响应时间测试基准

| 功能模块 | 响应时间目标 | 测试条件 |
|---------|-------------|---------|
| 用户登录 | < 500ms | 正常网络条件 |
| 许愿列表加载 | < 1000ms | 20条记录分页 |
| 许愿详情页 | < 800ms | 包含评论和反应 |
| 许愿创建 | < 1500ms | 包含标签处理 |
| 搜索功能 | < 1200ms | 全文搜索 |

### 5.2 负载测试场景

```mermaid
graph LR
    A[轻负载] --> B[10并发用户]
    C[中负载] --> D[50并发用户]  
    E[高负载] --> F[200并发用户]
    
    B --> G[响应时间监控]
    D --> G
    F --> G
    
    G --> H[性能指标收集]
```

## 6. 测试环境配置

### 6.1 测试数据库配置

```typescript
interface TestDatabaseConfig {
  environment: "test";
  database: {
    url: "postgresql://test_user:password@localhost:5432/wish_pool_test";
    schema: "public";
    isolation: "READ_COMMITTED";
  };
  testData: {
    users: Array<Profile>;
    wishes: Array<Wish>;
    tags: Array<Tag>;
    seedScript: "test/seed-database.js";
  };
}
```

### 6.2 Playwright测试配置

| 配置项 | 值 | 说明 |
|-------|----|----|
| 浏览器 | Chromium, Firefox, Safari | 跨浏览器兼容性 |
| 视窗尺寸 | 1280x720 | 标准桌面分辨率 |
| 超时设置 | 30秒 | 网络请求超时 |
| 重试次数 | 2次 | 失败重试机制 |
| 并行执行 | 4个worker | 提高执行效率 |

### 6.3 测试辅助工具

```mermaid
classDiagram
    class PageObjectModel {
        +AuthPage
        +WishPage  
        +LeaderboardPage
        +navigateTo()
        +fillForm()
        +verifyContent()
    }
    
    class TestHelpers {
        +AuthHelpers
        +DatabaseHelpers
        +WaitHelpers
        +generateTestData()
        +cleanupTestData()
    }
    
    class DatabaseValidator {
        +verifyUserCreation()
        +verifyWishCreation()
        +verifyDataConsistency()
    }
    
    PageObjectModel --> TestHelpers
    TestHelpers --> DatabaseValidator
```

## 7. 测试执行策略

### 7.1 测试分层执行

```mermaid
pyramid
    title 测试金字塔
    
    "E2E测试" : 20
    "集成测试" : 40  
    "单元测试" : 40
```

### 7.2 持续集成流水线

| 阶段 | 执行内容 | 触发条件 |
|------|---------|---------|
| 代码提交 | Lint检查, 单元测试 | 每次push |
| 构建阶段 | 编译构建, 集成测试 | PR创建 |
| 部署前 | E2E测试, 性能测试 | merge到main分支 |
| 部署后 | 冒烟测试, 监控检查 | 生产环境部署 |

### 7.3 测试报告生成

```typescript
interface TestReport {
  summary: {
    totalTests: number;
    passed: number;
    failed: number;
    skipped: number;
    duration: string;
  };
  coverage: {
    statements: number;
    branches: number;
    functions: number;
    lines: number;
  };
  performance: {
    avgResponseTime: number;
    p95ResponseTime: number;
    errorRate: number;
  };
}
```

## 8. 用户特性实现

### 8.1 核心用户流程

```mermaid
journey
    title 用户核心使用流程
    section 新用户
      注册账号: 5: 用户
      验证邮箱: 3: 用户
      完善资料: 4: 用户
    section 日常使用  
      浏览许愿: 5: 用户
      发布许愿: 5: 用户
      互动评论: 4: 用户
      管理许愿: 4: 用户
    section 高级功能
      标签筛选: 4: 用户
      分享许愿: 3: 用户
      查看排行: 4: 用户
```

### 8.2 用户权限模型

| 用户类型 | 权限范围 | 操作限制 |
|---------|---------|---------|
| 未登录用户 | 浏览公开许愿 | 不能互动、创建 |
| 注册用户 | 完整功能访问 | 只能编辑自己的内容 |
| 管理员 | 系统管理权限 | 可管理所有内容 |

### 8.3 数据安全特性

```mermaid
graph TB
    A[数据输入] --> B[前端验证]
    B --> C[后端验证] 
    C --> D[数据库约束]
    D --> E[行级安全RLS]
    
    F[敏感数据] --> G[加密存储]
    F --> H[访问日志]
    F --> I[权限检查]
```

## 9. 测试维护策略

### 9.1 测试代码质量保证

| 质量指标 | 标准 | 检查方式 |
|---------|------|---------|
| 代码覆盖率 | > 80% | 自动化工具检查 |
| 测试可读性 | 清晰的命名和注释 | Code Review |
| 测试独立性 | 测试间无依赖 | 并行执行验证 |
| 数据清理 | 每次测试后清理 | Setup/Teardown钩子 |

### 9.2 测试数据管理

```typescript
interface TestDataManager {
  createTestScenario(): {
    users: Profile[];
    wishes: Wish[];
    comments: Comment[];
    reactions: Reaction[];
  };
  
  cleanupTestData(): void;
  resetDatabase(): void;
  
  generateRandomData<T>(template: T): T;
}
```

### 9.3 失败测试诊断

```mermaid
flowchart TD
    A[测试失败] --> B{是否环境问题?}
    B -->|是| C[检查配置和依赖]
    B -->|否| D{是否数据问题?}
    D -->|是| E[检查测试数据状态]
    D -->|否| F{是否代码问题?}
    F -->|是| G[分析代码逻辑]
    F -->|否| H[检查测试用例设计]
    
    C --> I[修复环境问题]
    E --> J[修复数据问题]  
    G --> K[修复业务逻辑]
    H --> L[优化测试设计]
```