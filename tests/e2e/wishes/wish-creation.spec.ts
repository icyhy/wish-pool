import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects/wish-page';
import { AuthPage } from '../../utils/page-objects/auth-page';
import { DatabaseValidator, TestDataManager } from '../../utils';

/**
 * 许愿创建功能测试套件
 * 测试许愿创建流程的各种场景
 */
test.describe('许愿创建功能测试', () => {
  let wishPage: WishPage;
  let authPage: AuthPage;
  let testUser: any;

  test.beforeEach(async ({ page }) => {
    wishPage = new WishPage(page);
    authPage = new AuthPage(page);
    
    // 创建测试用户并登录
    testUser = await TestDataManager.createTestUser({
      username: 'wishcreator',
      email: 'wishcreator@example.com'
    });
    
    await authPage.navigateToLogin();
    await authPage.fillLoginForm({
      email: testUser.email,
      password: 'Test123456'
    });
    await authPage.submitLogin();
    
    // 导航到新建许愿页面
    await wishPage.navigateToCreateWish();
  });

  test.afterEach(async () => {
    await TestDataManager.cleanup();
  });

  /**
   * 测试成功创建许愿
   */
  test('成功创建新许愿', async ({ page }) => {
    const wishData = {
      title: '学习Playwright自动化测试',
      content: '希望能够掌握Playwright进行端到端测试，提高测试效率和质量',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30天后
      visibility: 'PUBLIC',
      tags: ['技术学习', '自动化测试']
    };

    // 填写许愿表单
    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证页面跳转到许愿详情页
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    
    // 验证许愿内容正确显示
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText(wishData.title);
    await expect(page.locator('[data-testid=\"wish-content\"]')).toContainText(wishData.content);
    
    // 验证标签显示
    for (const tag of wishData.tags) {
      await expect(page.locator(`[data-testid=\"tag-${tag}\"]`)).toBeVisible();
    }

    // 验证数据库记录
    const createdWish = await DatabaseValidator.verifyWishCreation({
      title: wishData.title,
      content: wishData.content,
      visibility: wishData.visibility,
      status: 'ACTIVE',
      deadline: wishData.deadline,
      user_id: testUser.id,
      tags: wishData.tags
    });
    
    expect(createdWish.title).toBe(wishData.title);
    expect(createdWish.user_id).toBe(testUser.id);
  });

  /**
   * 测试标题长度验证
   */
  test('标题超出长度限制时显示错误', async ({ page }) => {
    const longTitle = 'a'.repeat(101); // 超过100字符限制
    
    const wishData = {
      title: longTitle,
      content: '测试内容',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC'
    };

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证错误提示
    await expect(page.locator('[data-testid=\"title-error\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"title-error\"]')).toContainText('标题长度不能超过100个字符');
    
    // 验证停留在创建页面
    await expect(page).toHaveURL('/new');
  });

  /**
   * 测试内容长度验证
   */
  test('内容超出长度限制时显示错误', async ({ page }) => {
    const longContent = 'a'.repeat(1001); // 超过1000字符限制
    
    const wishData = {
      title: '测试标题',
      content: longContent,
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC'
    };

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证错误提示
    await expect(page.locator('[data-testid=\"content-error\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"content-error\"]')).toContainText('内容长度不能超过1000个字符');
  });

  /**
   * 测试必填字段验证
   */
  test('必填字段为空时显示验证错误', async ({ page }) => {
    // 不填写任何内容直接提交
    await wishPage.submitWish();

    // 验证必填字段错误提示
    await expect(page.locator('[data-testid=\"title-error\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"title-error\"]')).toContainText('请输入许愿标题');
    
    await expect(page.locator('[data-testid=\"content-error\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"content-error\"]')).toContainText('请输入许愿内容');
  });

  /**
   * 测试截止日期验证
   */
  test('选择过去日期时显示错误', async ({ page }) => {
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 昨天
    
    const wishData = {
      title: '测试标题',
      content: '测试内容',
      deadline: pastDate,
      visibility: 'PUBLIC'
    };

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证日期错误提示
    await expect(page.locator('[data-testid=\"deadline-error\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"deadline-error\"]')).toContainText('截止日期不能早于今天');
  });

  /**
   * 测试可见性设置
   */
  test('创建私有许愿', async ({ page }) => {
    const wishData = {
      title: '私有许愿测试',
      content: '这是一个私有许愿，只有我自己能看到',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PRIVATE'
    };

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证许愿创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    
    // 验证私有标识显示
    await expect(page.locator('[data-testid=\"visibility-indicator\"]')).toContainText('私有');

    // 验证数据库记录
    await DatabaseValidator.verifyWishCreation({
      title: wishData.title,
      content: wishData.content,
      visibility: 'PRIVATE',
      status: 'ACTIVE',
      user_id: testUser.id
    });
  });

  /**
   * 测试标签创建和关联
   */
  test('创建许愿时添加新标签', async ({ page }) => {
    const wishData = {
      title: '标签测试许愿',
      content: '测试标签功能的许愿',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC',
      tags: ['新标签1', '新标签2', '技术学习']
    };

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证许愿创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    
    // 获取创建的许愿ID
    const url = page.url();
    const wishId = url.split('/').pop();

    // 验证标签创建和关联
    for (const tagName of wishData.tags) {
      await DatabaseValidator.verifyTagCreationAndAssociation(tagName, wishId!);
    }
  });

  /**
   * 测试标签数量限制
   */
  test('标签数量超过限制时显示错误', async ({ page }) => {
    const manyTags = Array.from({ length: 11 }, (_, i) => `标签${i + 1}`); // 11个标签，超过10个限制
    
    const wishData = {
      title: '标签限制测试',
      content: '测试标签数量限制',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC',
      tags: manyTags
    };

    await wishPage.fillWishForm(wishData);
    await wishPage.submitWish();

    // 验证标签数量错误提示
    await expect(page.locator('[data-testid=\"tags-error\"]')).toBeVisible();
    await expect(page.locator('[data-testid=\"tags-error\"]')).toContainText('标签数量不能超过10个');
  });

  /**
   * 测试草稿保存功能
   */
  test('保存草稿并稍后继续编辑', async ({ page }) => {
    const draftData = {
      title: '草稿许愿',
      content: '这是一个草稿，还没有完成',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC'
    };

    // 填写表单但保存为草稿
    await wishPage.fillWishForm(draftData);
    await page.click('[data-testid=\"save-draft-button\"]');

    // 验证草稿保存成功提示
    await expect(page.locator('[data-testid=\"success-message\"]')).toContainText('草稿已保存');
    
    // 导航到草稿列表
    await page.goto('/drafts');
    
    // 验证草稿出现在列表中
    await expect(page.locator(`[data-testid=\"draft-${draftData.title}\"]`)).toBeVisible();
    
    // 点击继续编辑
    await page.click(`[data-testid=\"edit-draft-${draftData.title}\"]`);
    
    // 验证表单数据恢复
    await expect(page.locator('[data-testid=\"title-input\"]')).toHaveValue(draftData.title);
    await expect(page.locator('[data-testid=\"content-input\"]')).toHaveValue(draftData.content);
  });

  /**
   * 测试许愿模板功能
   */
  test('使用许愿模板创建许愿', async ({ page }) => {
    // 选择模板
    await page.click('[data-testid=\"template-selector\"]');
    await page.click('[data-testid=\"template-learning\"]');
    
    // 验证模板内容自动填充
    await expect(page.locator('[data-testid=\"title-input\"]')).toHaveValue(/学习/);
    await expect(page.locator('[data-testid=\"content-input\"]')).not.toBeEmpty();
    
    // 修改模板内容
    await page.fill('[data-testid=\"title-input\"]', '基于模板的学习许愿');
    
    // 提交许愿
    await wishPage.submitWish();
    
    // 验证创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
    await expect(page.locator('[data-testid=\"wish-title\"]')).toContainText('基于模板的学习许愿');
  });

  /**
   * 测试图片上传功能（如果支持）
   */
  test('上传许愿配图', async ({ page }) => {
    const wishData = {
      title: '带图片的许愿',
      content: '这个许愿包含配图',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC'
    };

    await wishPage.fillWishForm(wishData);
    
    // 模拟上传图片
    const fileInput = page.locator('[data-testid=\"image-upload\"]');
    if (await fileInput.isVisible()) {
      // 这里应该上传实际的测试图片文件
      // await fileInput.setInputFiles('path/to/test-image.jpg');
      
      // 验证图片预览显示
      await expect(page.locator('[data-testid=\"image-preview\"]')).toBeVisible();
    }
    
    await wishPage.submitWish();
    
    // 验证许愿创建成功
    await expect(page).toHaveURL(/\\/wish\\/[\\w-]+/);
  });
});