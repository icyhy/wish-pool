# 端到端测试集成设计

## 概述

基于 Playwright 为 wish-pool 项目设计端到端测试方案，验证从前端用户交互到 Supabase 数据库数据持久化的完整数据流。确保所有核心功能在真实环境中正常运行，特别关注前端页面提交数据与数据库集成的完整性。

## 技术架构

### 测试技术栈
- **测试框架**: Playwright (支持 Chromium, Firefox, Safari)
- **断言库**: Playwright 内置 expect
- **测试运行环境**: Node.js v18+
- **数据库**: Supabase PostgreSQL (测试专用数据库)
- **前端**: Next.js 14 + TypeScript
- **认证**: Supabase Auth

### 架构设计

```mermaid
graph TD
    A[Playwright 测试脚本] --> B[浏览器自动化]
    B --> C[Next.js 前端应用]
    C --> D[API 路由层]
    D --> E[Prisma ORM]
    E --> F[Supabase 测试数据库]
    
    G[测试数据准备] --> F
    H[数据验证查询] --> F
    I[测试清理] --> F
    
    subgraph "测试环境"
        C
        D
        E
        F
    end
    
    subgraph "测试框架"
        A
        B
        G
        H
        I
    end
```

## 测试环境配置

### 环境变量配置

```
# 测试环境配置
NODE_ENV=test
NEXT_PUBLIC_SUPABASE_URL=https://your-test-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-test-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-test-service-key
DATABASE_URL=postgresql://postgres:[password]@db.[project-id].supabase.co:5432/postgres
DIRECT_URL=postgresql://postgres:[password]@db.[project-id].supabase.co:5432/postgres
NEXTAUTH_SECRET=test-secret-key
NEXTAUTH_URL=http://localhost:3000
```

### Playwright 配置结构

```typescript
// playwright.config.ts
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html'], ['json', { outputFile: 'test-results.json' }]],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup']
    }
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000
  }
});
```

## 核心功能测试设计

### 用户认证流程测试

#### 用户注册测试
```typescript
test('用户注册并验证数据库记录', async ({ page }) => {
  // 前端操作
  await page.goto('/auth/signup');
  await page.fill('[data-testid=username-input]', 'testuser123');
  await page.fill('[data-testid=email-input]', 'test@example.com');
  await page.fill('[data-testid=password-input]', 'password123');
  await page.click('[data-testid=signup-button]');
  
  // 验证前端反馈
  await expect(page.locator('[data-testid=success-message]')).toBeVisible();
  
  // 验证数据库记录
  const user = await prisma.profile.findUnique({
    where: { email: 'test@example.com' }
  });
  expect(user).toBeTruthy();
  expect(user.username).toBe('testuser123');
});
```

#### 用户登录测试
```typescript
test('用户登录并验证会话状态', async ({ page }) => {
  // 数据准备
  await createTestUser('testuser', 'test@example.com', 'password123');
  
  // 前端登录操作
  await page.goto('/auth/signin');
  await page.fill('[data-testid=email-input]', 'test@example.com');
  await page.fill('[data-testid=password-input]', 'password123');
  await page.click('[data-testid=signin-button]');
  
  // 验证登录成功
  await expect(page).toHaveURL('/');
  await expect(page.locator('[data-testid=user-avatar]')).toBeVisible();
});
```

### 许愿功能完整流程测试

#### 创建许愿测试
```typescript
test('创建许愿并验证数据持久化', async ({ page }) => {
  await loginAsTestUser(page);
  
  // 前端操作
  await page.goto('/new');
  await page.fill('[data-testid=wish-title]', '学会使用 Playwright');
  await page.fill('[data-testid=wish-content]', '希望能掌握端到端测试技术');
  await page.selectOption('[data-testid=visibility-select]', 'PUBLIC');
  await page.fill('[data-testid=deadline-input]', '2025-12-31');
  
  // 添加标签
  await page.click('[data-testid=add-tag-button]');
  await page.fill('[data-testid=tag-input]', '技术学习');
  await page.click('[data-testid=confirm-tag]');
  
  // 提交表单
  await page.click('[data-testid=submit-wish]');
  
  // 验证前端反馈
  await expect(page.locator('[data-testid=success-toast]')).toBeVisible();
  await expect(page).toHaveURL(/\/wish\/[\w-]+/);
  
  // 验证数据库记录
  const wish = await prisma.wish.findFirst({
    where: { title: '学会使用 Playwright' },
    include: { 
      wish_tags: { include: { tag: true } },
      user: true 
    }
  });
  
  expect(wish).toBeTruthy();
  expect(wish.content).toBe('希望能掌握端到端测试技术');
  expect(wish.visibility).toBe('PUBLIC');
  expect(wish.status).toBe('ACTIVE');
  expect(wish.wish_tags).toHaveLength(1);
  expect(wish.wish_tags[0].tag.name).toBe('技术学习');
});
```

#### 许愿编辑测试
```typescript
test('编辑许愿并验证更新', async ({ page }) => {
  const wish = await createTestWish('原始标题', '原始内容');
  await loginAsTestUser(page);
  
  // 前端编辑操作
  await page.goto(`/wish/${wish.id}/edit`);
  await page.fill('[data-testid=wish-title]', '更新后的标题');
  await page.fill('[data-testid=wish-content]', '更新后的内容');
  await page.click('[data-testid=update-wish]');
  
  // 验证前端更新
  await expect(page.locator('h1')).toContainText('更新后的标题');
  
  // 验证数据库更新
  const updatedWish = await prisma.wish.findUnique({
    where: { id: wish.id }
  });
  expect(updatedWish.title).toBe('更新后的标题');
  expect(updatedWish.content).toBe('更新后的内容');
  expect(updatedWish.updated_at).not.toBe(wish.updated_at);
});
```

### 社交互动功能测试

#### 点赞功能测试
```typescript
test('点赞许愿并验证反应记录', async ({ page }) => {
  const wish = await createTestWish('测试许愿', '测试内容');
  await loginAsTestUser(page);
  
  // 前端点赞操作
  await page.goto(`/wish/${wish.id}`);
  await page.click('[data-testid=like-button]');
  
  // 验证前端反馈
  await expect(page.locator('[data-testid=like-button]')).toHaveAttribute('data-liked', 'true');
  await expect(page.locator('[data-testid=like-count]')).toContainText('1');
  
  // 验证数据库记录
  const reaction = await prisma.reaction.findFirst({
    where: {
      wish_id: wish.id,
      type: 'LIKE'
    }
  });
  expect(reaction).toBeTruthy();
  expect(reaction.user_id).toBe(testUser.id);
});
```

#### 评论功能测试
```typescript
test('发表评论并验证数据存储', async ({ page }) => {
  const wish = await createTestWish('测试许愿', '测试内容');
  await loginAsTestUser(page);
  
  // 前端评论操作
  await page.goto(`/wish/${wish.id}`);
  await page.fill('[data-testid=comment-input]', '这是一条测试评论');
  await page.click('[data-testid=submit-comment]');
  
  // 验证前端显示
  await expect(page.locator('[data-testid=comment-item]')).toContainText('这是一条测试评论');
  
  // 验证数据库记录
  const comment = await prisma.comment.findFirst({
    where: {
      wish_id: wish.id,
      content: '这是一条测试评论'
    },
    include: { user: true }
  });
  expect(comment).toBeTruthy();
  expect(comment.user.id).toBe(testUser.id);
});
```

### 数据展示与排序测试

#### 排行榜功能测试
```typescript
test('排行榜数据展示与排序验证', async ({ page }) => {
  // 准备测试数据
  const wishes = await createMultipleTestWishes([
    { title: '热门许愿1', reactions: 10 },
    { title: '热门许愿2', reactions: 5 },
    { title: '新许愿', reactions: 1 }
  ]);
  
  // 前端访问排行榜
  await page.goto('/leaderboard');
  
  // 验证热度排序
  await page.click('[data-testid=sort-by-hot]');
  const hotWishes = page.locator('[data-testid=wish-item]');
  await expect(hotWishes.first()).toContainText('热门许愿1');
  
  // 验证最新排序
  await page.click('[data-testid=sort-by-recent]');
  const recentWishes = page.locator('[data-testid=wish-item]');
  await expect(recentWishes.first()).toContainText('新许愿');
  
  // 验证数据库查询一致性
  const hotWishesFromDB = await getHotWishes(10);
  expect(hotWishesFromDB[0].title).toBe('热门许愿1');
});
```

### 标签系统测试

#### 标签创建与关联测试
```typescript
test('创建标签并关联许愿', async ({ page }) => {
  await loginAsTestUser(page);
  
  // 创建新标签
  await page.goto('/new');
  await page.fill('[data-testid=wish-title]', '技术学习许愿');
  await page.click('[data-testid=add-new-tag]');
  await page.fill('[data-testid=new-tag-name]', '编程技能');
  await page.fill('[data-testid=tag-color]', '#FF5733');
  await page.click('[data-testid=create-tag]');
  
  // 验证标签创建
  await expect(page.locator('[data-testid=selected-tags]')).toContainText('编程技能');
  
  // 提交许愿
  await page.fill('[data-testid=wish-content]', '希望提升编程能力');
  await page.click('[data-testid=submit-wish]');
  
  // 验证数据库中的标签和关联
  const tag = await prisma.tag.findUnique({
    where: { name: '编程技能' }
  });
  expect(tag).toBeTruthy();
  expect(tag.color).toBe('#FF5733');
  
  const wishTag = await prisma.wishTag.findFirst({
    where: { tag_id: tag.id },
    include: { wish: true }
  });
  expect(wishTag.wish.title).toBe('技术学习许愿');
});
```

## 数据验证策略

### 数据库状态验证

#### 直接数据库查询验证
```typescript
class DatabaseValidator {
  static async verifyWishCreation(wishData: CreateWishData) {
    const wish = await prisma.wish.findFirst({
      where: { title: wishData.title },
      include: {
        user: true,
        wish_tags: { include: { tag: true } },
        reactions: true,
        comments: true
      }
    });
    
    expect(wish).toBeTruthy();
    expect(wish.content).toBe(wishData.content);
    expect(wish.deadline.toISOString()).toBe(wishData.deadline);
    expect(wish.visibility).toBe(wishData.visibility);
    expect(wish.status).toBe('ACTIVE');
    
    return wish;
  }
  
  static async verifyReactionCreation(wishId: string, userId: string, type: ReactionType) {
    const reaction = await prisma.reaction.findUnique({
      where: {
        wish_id_user_id_type: {
          wish_id: wishId,
          user_id: userId,
          type: type
        }
      }
    });
    
    expect(reaction).toBeTruthy();
    return reaction;
  }
}
```

#### API 响应验证
```typescript
class APIValidator {
  static async verifyWishAPI(page: Page, wishId: string) {
    const response = await page.request.get(`/api/wishes/${wishId}`);
    expect(response.ok()).toBeTruthy();
    
    const wishData = await response.json();
    expect(wishData.data.id).toBe(wishId);
    expect(wishData.data.user).toBeDefined();
    expect(wishData.data._count).toBeDefined();
    
    return wishData.data;
  }
}
```

### 数据一致性检查

#### 前端显示与数据库一致性
```typescript
test('前端数据展示与数据库数据一致性', async ({ page }) => {
  const wish = await createTestWish('一致性测试', '测试内容');
  await addTestReactions(wish.id, 5);
  await addTestComments(wish.id, 3);
  
  await page.goto(`/wish/${wish.id}`);
  
  // 前端显示验证
  const titleElement = page.locator('[data-testid=wish-title]');
  const likeCount = page.locator('[data-testid=like-count]');
  const commentCount = page.locator('[data-testid=comment-count]');
  
  await expect(titleElement).toContainText('一致性测试');
  await expect(likeCount).toContainText('5');
  await expect(commentCount).toContainText('3');
  
  // 数据库数据验证
  const dbWish = await prisma.wish.findUnique({
    where: { id: wish.id },
    include: {
      _count: {
        select: {
          reactions: { where: { type: 'LIKE' } },
          comments: true
        }
      }
    }
  });
  
  expect(dbWish._count.reactions).toBe(5);
  expect(dbWish._count.comments).toBe(3);
});
```

## 测试数据管理

### 测试数据创建工具

```typescript
class TestDataManager {
  static async createTestUser(username: string, email: string): Promise<Profile> {
    return await prisma.profile.create({
      data: {
        username,
        email,
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`
      }
    });
  }
  
  static async createTestWish(userId: string, wishData: Partial<Wish>): Promise<Wish> {
    return await prisma.wish.create({
      data: {
        user_id: userId,
        title: wishData.title || '测试许愿',
        content: wishData.content || '测试内容',
        deadline: wishData.deadline || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        visibility: wishData.visibility || 'PUBLIC',
        status: wishData.status || 'ACTIVE'
      }
    });
  }
  
  static async createTestTag(name: string, color: string = '#3B82F6'): Promise<Tag> {
    return await prisma.tag.create({
      data: {
        name,
        slug: name.toLowerCase().replace(/\s+/g, '-'),
        color
      }
    });
  }
}
```

### 测试数据清理策略

```typescript
class TestDataCleaner {
  static async cleanupTestData() {
    // 按依赖关系顺序删除
    await prisma.reaction.deleteMany({
      where: { user: { email: { contains: 'test' } } }
    });
    
    await prisma.comment.deleteMany({
      where: { user: { email: { contains: 'test' } } }
    });
    
    await prisma.wishTag.deleteMany({
      where: { wish: { user: { email: { contains: 'test' } } } }
    });
    
    await prisma.wish.deleteMany({
      where: { user: { email: { contains: 'test' } } }
    });
    
    await prisma.profile.deleteMany({
      where: { email: { contains: 'test' } }
    });
    
    await prisma.tag.deleteMany({
      where: { name: { contains: 'test' } }
    });
  }
}
```

## 测试套件组织

### 测试文件结构

```
tests/
├── e2e/
│   ├── auth/
│   │   ├── signup.spec.ts
│   │   ├── signin.spec.ts
│   │   └── auth.setup.ts
│   ├── wishes/
│   │   ├── create-wish.spec.ts
│   │   ├── edit-wish.spec.ts
│   │   ├── wish-interactions.spec.ts
│   │   └── wish-status.spec.ts
│   ├── social/
│   │   ├── reactions.spec.ts
│   │   ├── comments.spec.ts
│   │   └── following.spec.ts
│   ├── navigation/
│   │   ├── leaderboard.spec.ts
│   │   ├── search.spec.ts
│   │   └── filtering.spec.ts
│   └── data-integrity/
│       ├── database-consistency.spec.ts
│       ├── api-responses.spec.ts
│       └── concurrent-operations.spec.ts
├── fixtures/
│   ├── test-users.json
│   ├── test-wishes.json
│   └── test-tags.json
├── utils/
│   ├── test-data-manager.ts
│   ├── database-validator.ts
│   ├── page-objects/
│   │   ├── wish-page.ts
│   │   ├── auth-page.ts
│   │   └── leaderboard-page.ts
│   └── helpers/
│       ├── auth-helpers.ts
│       ├── database-helpers.ts
│       └── wait-helpers.ts
└── setup/
    ├── global-setup.ts
    ├── global-teardown.ts
    └── test-environment.ts
```

### 页面对象模式

```typescript
export class WishPage {
  constructor(private page: Page) {}
  
  async createWish(wishData: CreateWishData) {
    await this.page.goto('/new');
    await this.page.fill('[data-testid=wish-title]', wishData.title);
    await this.page.fill('[data-testid=wish-content]', wishData.content);
    await this.page.selectOption('[data-testid=visibility-select]', wishData.visibility);
    await this.page.fill('[data-testid=deadline-input]', wishData.deadline);
    
    if (wishData.tags) {
      for (const tag of wishData.tags) {
        await this.addTag(tag);
      }
    }
    
    await this.page.click('[data-testid=submit-wish]');
    await this.page.waitForURL(/\/wish\/[\w-]+/);
    
    return this.getCurrentWishId();
  }
  
  async addTag(tagName: string) {
    await this.page.click('[data-testid=add-tag-button]');
    await this.page.fill('[data-testid=tag-input]', tagName);
    await this.page.click('[data-testid=confirm-tag]');
  }
  
  async likeWish() {
    await this.page.click('[data-testid=like-button]');
    await this.page.waitForSelector('[data-testid=like-button][data-liked="true"]');
  }
  
  async addComment(content: string) {
    await this.page.fill('[data-testid=comment-input]', content);
    await this.page.click('[data-testid=submit-comment]');
    await this.page.waitForSelector(`[data-testid=comment-item]:has-text("${content}")`);
  }
  
  private getCurrentWishId(): string {
    const url = this.page.url();
    const match = url.match(/\/wish\/([\w-]+)/);
    return match ? match[1] : '';
  }
}
```

## 性能与可靠性测试

### 并发操作测试

```typescript
test('并发创建许愿数据一致性', async ({ browser }) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext()
  ]);
  
  const pages = await Promise.all(
    contexts.map(context => context.newPage())
  );
  
  // 并发创建许愿
  const createPromises = pages.map((page, index) => 
    new WishPage(page).createWish({
      title: `并发许愿 ${index + 1}`,
      content: `并发测试内容 ${index + 1}`,
      visibility: 'PUBLIC',
      deadline: '2025-12-31'
    })
  );
  
  const wishIds = await Promise.all(createPromises);
  
  // 验证所有许愿都成功创建
  expect(wishIds).toHaveLength(3);
  expect(new Set(wishIds).size).toBe(3); // 确保ID唯一
  
  // 验证数据库一致性
  for (const wishId of wishIds) {
    const wish = await prisma.wish.findUnique({
      where: { id: wishId }
    });
    expect(wish).toBeTruthy();
  }
  
  await Promise.all(contexts.map(context => context.close()));
});
```

### 数据库事务一致性测试

```typescript
test('许愿创建事务完整性', async ({ page }) => {
  await loginAsTestUser(page);
  
  // 模拟网络中断场景
  await page.route('/api/wishes', route => {
    if (route.request().method() === 'POST') {
      // 模拟服务器错误
      route.fulfill({ status: 500, body: 'Server Error' });
    } else {
      route.continue();
    }
  });
  
  await page.goto('/new');
  await page.fill('[data-testid=wish-title]', '事务测试许愿');
  await page.fill('[data-testid=wish-content]', '测试事务回滚');
  await page.click('[data-testid=submit-wish]');
  
  // 验证前端错误处理
  await expect(page.locator('[data-testid=error-message]')).toBeVisible();
  
  // 验证数据库无脏数据
  const wish = await prisma.wish.findFirst({
    where: { title: '事务测试许愿' }
  });
  expect(wish).toBeNull();
});
```

## 测试报告与监控

### 测试结果报告结构

```typescript
interface TestReport {
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    duration: number;
  };
  categories: {
    auth: TestCategoryResult;
    wishes: TestCategoryResult;
    social: TestCategoryResult;
    dataIntegrity: TestCategoryResult;
  };
  databaseValidation: {
    consistency: boolean;
    orphanedRecords: number;
    dataIntegrityIssues: string[];
  };
  performance: {
    averagePageLoad: number;
    apiResponseTimes: number[];
    databaseQueryTimes: number[];
  };
}
```

### 持续集成配置

```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on: [push, pull_request]

jobs:
  e2e-tests:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: wish_pool_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'
      
      - run: npm ci
      - run: npx playwright install --with-deps
      
      - name: Setup test database
        run: |
          npx prisma generate
          npx prisma db push
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/wish_pool_test
      
      - name: Run E2E tests
        run: npx playwright test
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/wish_pool_test
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.TEST_SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.TEST_SUPABASE_ANON_KEY }}
      
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```

## 实施步骤

### 第一阶段：基础环境搭建
1. 安装 Playwright 依赖包
2. 配置测试环境变量
3. 设置测试数据库
4. 创建基础测试工具类

### 第二阶段：核心功能测试
1. 实现用户认证流程测试
2. 实现许愿 CRUD 操作测试
3. 实现社交互动功能测试
4. 验证数据库数据一致性

### 第三阶段：高级功能测试
1. 实现排行榜和搜索功能测试
2. 实现并发操作测试
3. 实现性能基准测试
4. 建立完整的测试报告体系

### 第四阶段：持续集成
1. 配置 CI/CD 管道
2. 集成测试报告生成
3. 建立测试失败告警机制
4. 优化测试执行效率