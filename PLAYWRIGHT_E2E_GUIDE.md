# Playwright 端到端测试集成指南

## 概述

本项目已成功集成 Playwright 端到端测试框架，用于验证 wish-pool 应用从前端用户交互到 Supabase 数据库数据持久化的完整数据流。

## 测试架构

### 技术栈
- **测试框架**: Playwright (支持 Chromium, Firefox, Safari)
- **断言库**: Playwright 内置 expect
- **数据库**: Supabase PostgreSQL
- **ORM**: Prisma
- **前端**: Next.js 14 + TypeScript

### 目录结构

```
tests/
├── e2e/                          # 端到端测试
│   ├── auth/                     # 认证相关测试
│   │   └── auth-flow.spec.ts
│   ├── wishes/                   # 许愿功能测试
│   │   └── wish-management.spec.ts
│   ├── social/                   # 社交互动测试
│   │   └── social-interactions.spec.ts
│   ├── navigation/               # 导航和数据展示测试
│   │   ├── leaderboard.spec.ts
│   │   └── tag-system.spec.ts
│   └── data-integrity/           # 数据一致性测试
│       └── data-consistency.spec.ts
├── utils/                        # 测试工具
│   ├── page-objects/            # 页面对象模式
│   │   ├── auth-page.ts
│   │   ├── wish-page.ts
│   │   ├── leaderboard-page.ts
│   │   └── index.ts
│   ├── helpers/                 # 测试辅助工具
│   │   ├── auth-helpers.ts
│   │   ├── database-helpers.ts
│   │   ├── wait-helpers.ts
│   │   └── index.ts
│   ├── test-data-manager.ts     # 测试数据管理
│   └── database-validator.ts    # 数据库验证工具
├── setup/                       # 全局设置
│   ├── global.setup.ts
│   └── global.cleanup.ts
└── fixtures/                    # 测试固定数据
```

## 环境配置

### 1. 环境变量

创建 `.env.test` 文件：

```env
NODE_ENV=test
NEXT_PUBLIC_SUPABASE_URL=https://your-test-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-test-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-test-service-key
DATABASE_URL=postgresql://postgres:[password]@db.[project-id].supabase.co:5432/postgres
DIRECT_URL=postgresql://postgres:[password]@db.[project-id].supabase.co:5432/postgres
NEXTAUTH_SECRET=test-secret-key-for-playwright-e2e-testing
NEXTAUTH_URL=http://localhost:3000
PLAYWRIGHT_TEST=true
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Playwright 配置

配置文件 `playwright.config.ts` 已设置：
- 自动启动开发服务器
- 支持多浏览器测试
- 配置测试报告
- 设置全局设置和清理

## 运行测试

### 基本命令

```bash
# 运行所有测试
npm run test:e2e

# 运行测试并显示浏览器界面
npm run test:e2e:headed

# 使用 UI 模式运行测试
npm run test:e2e:ui

# 调试模式运行测试
npm run test:e2e:debug

# 查看测试报告
npm run test:e2e:report
```

### 运行特定测试

```bash
# 运行认证测试
npx playwright test auth

# 运行许愿功能测试
npx playwright test wishes

# 运行社交互动测试
npx playwright test social

# 运行数据一致性测试
npx playwright test data-integrity
```

### 指定浏览器运行

```bash
# 只在 Chrome 中运行
npx playwright test --project=chromium

# 只在 Firefox 中运行
npx playwright test --project=firefox

# 在移动设备上运行
npx playwright test --project="Mobile Chrome"
```

## 测试功能覆盖

### 1. 用户认证流程
- ✅ 用户注册和数据库记录验证
- ✅ 用户登录和会话管理
- ✅ 权限验证和访问控制
- ✅ 会话过期处理

### 2. 许愿功能完整流程
- ✅ 许愿创建和数据持久化
- ✅ 许愿编辑和更新验证
- ✅ 许愿状态管理（实现/放弃/延期）
- ✅ 许愿删除和级联清理

### 3. 社交互动功能
- ✅ 点赞/取消点赞数据同步
- ✅ 收藏功能和用户收藏列表
- ✅ 评论发表和回复功能
- ✅ 多用户并发操作验证

### 4. 数据展示与排序
- ✅ 热度排序准确性验证
- ✅ 时间排序和筛选功能
- ✅ 标签筛选和搜索功能
- ✅ 分页功能和数据一致性

### 5. 标签系统
- ✅ 标签创建和关联验证
- ✅ 标签编辑和删除功能
- ✅ 标签搜索和自动补全
- ✅ 标签统计和热度分析

### 6. 数据一致性
- ✅ 前端显示与数据库数据一致性
- ✅ API 响应与数据库同步验证
- ✅ 并发操作数据完整性
- ✅ 事务完整性和级联删除

## 核心测试工具

### 页面对象模式 (Page Objects)

```typescript
// 使用示例
const wishPage = new WishPage(page);
await wishPage.goToNewWishPage();
await wishPage.fillWishForm({
  title: '测试许愿',
  content: '测试内容'
});
await wishPage.submitWish();
await wishPage.verifyWishCreated(expectedData);
```

### 数据库验证工具

```typescript
// 验证许愿创建
await DatabaseValidator.verifyWishCreation({
  title: '测试许愿',
  content: '测试内容',
  visibility: 'PUBLIC',
  status: 'ACTIVE'
});

// 验证反应记录
await DatabaseValidator.verifyReactionCreation({
  wish_id: wishId,
  user_id: userId,
  type: 'LIKE'
});
```

### 测试数据管理

```typescript
// 创建测试场景
const scenario = await TestDataManager.createTestScenario();

// 创建测试许愿
const wish = await TestDataManager.createTestWish(userId, {
  title: '测试许愿',
  content: '测试内容',
  tags: ['测试标签']
});

// 清理测试数据
await TestDataManager.cleanup();
```

## 最佳实践

### 1. 测试数据隔离
- 每个测试使用独立的测试数据
- 测试结束后自动清理数据
- 使用测试专用数据库

### 2. 可靠的等待策略
```typescript
// 等待页面加载完成
await WaitHelpers.waitForPageReady(page);

// 等待数据加载
await WaitHelpers.waitForDataLoaded(page, 'wish-list');

// 等待 API 响应
await WaitHelpers.waitForAPIResponse(page, '/api/wishes');
```

### 3. 错误处理和重试
- 网络错误自动重试
- 截图和视频记录失败测试
- 详细的错误报告

### 4. 并发测试控制
- 使用 `workers: 1` 避免数据竞争
- 合理的测试执行顺序
- 资源清理和状态重置

## 故障排除

### 常见问题

1. **数据库连接失败**
   ```bash
   # 检查环境变量配置
   # 确保测试数据库可访问
   # 验证 Prisma 配置
   ```

2. **测试超时**
   ```bash
   # 增加超时配置
   # 检查网络连接
   # 优化测试数据量
   ```

3. **元素定位失败**
   ```bash
   # 检查 data-testid 属性
   # 更新页面对象选择器
   # 验证页面加载状态
   ```

### 调试技巧

```bash
# 启用调试模式
DEBUG=pw:api npx playwright test

# 生成测试代码
npx playwright codegen localhost:3000

# 查看测试痕迹
npx playwright show-trace trace.zip
```

## 性能优化

### 1. 测试执行优化
- 合理分组相关测试
- 复用浏览器上下文
- 并行运行独立测试

### 2. 数据操作优化
- 批量创建测试数据
- 使用数据库直接操作
- 缓存常用测试数据

### 3. 报告和监控
- HTML 报告查看详细结果
- JSON 报告集成 CI/CD
- 监控测试执行时间

## 持续集成

### GitHub Actions 配置示例

```yaml
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npx playwright install
      - run: npm run test:e2e
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.TEST_SUPABASE_KEY }}
```

## 维护和扩展

### 添加新测试

1. 确定测试类别和目录
2. 创建相应的测试文件
3. 使用现有的页面对象和工具
4. 添加必要的数据验证

### 更新测试工具

1. 保持页面对象与 UI 同步
2. 更新数据验证逻辑
3. 优化测试性能
4. 补充文档说明

## 结论

通过这个端到端测试集成，wish-pool 项目现在具备了：

- **全面的功能验证**: 覆盖所有核心用户流程
- **数据完整性保证**: 验证前端与数据库的一致性
- **高质量的测试代码**: 可维护的页面对象模式
- **自动化测试流程**: 支持 CI/CD 集成
- **详细的测试报告**: 便于问题定位和质量监控

这套测试方案确保了应用的可靠性和用户体验质量，为持续开发和部署提供了坚实的质量保障。