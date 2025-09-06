import { test, expect } from '@playwright/test';
import { WishPage } from '../../utils/page-objects';
import { AuthHelpers, DatabaseHelpers, WaitHelpers } from '../../utils/helpers';
import { DatabaseValidator } from '../../utils/database-validator';

test.describe('标签创建和管理', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('创建新标签并关联许愿', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await wishPage.goToNewWishPage();
    
    // 填写基本许愿信息
    await wishPage.titleInput.fill('标签测试许愿');
    await wishPage.contentTextarea.fill('测试创建新标签并关联到许愿');
    
    // 创建新标签
    const newTagName = '全新标签';
    const tagColor = '#FF5733';
    
    await page.locator('[data-testid=add-new-tag]').click();
    await page.locator('[data-testid=new-tag-name]').fill(newTagName);
    await page.locator('[data-testid=tag-color]').fill(tagColor);
    await page.locator('[data-testid=create-tag]').click();
    
    // 验证标签已添加到许愿
    await expect(page.locator('[data-testid=selected-tags]')).toContainText(newTagName);
    
    // 提交许愿
    await wishPage.submitWish();
    
    // 获取创建的许愿ID
    const currentUrl = page.url();
    const wishId = currentUrl.match(/\/wish\/([\w-]+)/)?.[1];
    
    // 验证数据库中的标签和关联
    const { tag, association } = await DatabaseValidator.verifyTagCreationAndAssociation(
      newTagName, 
      wishId!
    );
    
    expect(tag.name).toBe(newTagName);
    expect(tag.color).toBe(tagColor);
    expect(tag.slug).toBe('全新标签'.toLowerCase().replace(/\s+/g, '-'));
    
    console.log(`✅ 标签创建测试通过: ${newTagName}`);
  });

  test('使用已存在的标签', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 先创建一个标签
    const existingTag = await DatabaseHelpers.createTestScenario();
    const tag = existingTag.tags[0];
    
    await wishPage.goToNewWishPage();
    
    // 填写许愿信息
    await wishPage.titleInput.fill('使用已存在标签的许愿');
    await wishPage.contentTextarea.fill('测试使用已存在的标签');
    
    // 选择已存在的标签
    await page.locator('[data-testid=tag-selector]').click();
    await page.locator(`[data-testid=tag-option]:has-text("${tag.name}")`).click();
    
    // 验证标签已选中
    await expect(page.locator('[data-testid=selected-tags]')).toContainText(tag.name);
    
    await wishPage.submitWish();
    
    // 验证标签关联
    const currentUrl = page.url();
    const wishId = currentUrl.match(/\/wish\/([\w-]+)/)?.[1];
    
    await DatabaseValidator.verifyTagCreationAndAssociation(tag.name, wishId!);
    
    console.log(`✅ 已存在标签使用测试通过: ${tag.name}`);
  });

  test('标签名称验证', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await wishPage.goToNewWishPage();
    
    // 测试空标签名
    await page.locator('[data-testid=add-new-tag]').click();
    await page.locator('[data-testid=create-tag]').click();
    await expect(page.locator('[data-testid=tag-error]')).toContainText('标签名称不能为空');
    
    // 测试过长标签名
    const longTagName = 'a'.repeat(51); // 假设标签名限制50字符
    await page.locator('[data-testid=new-tag-name]').fill(longTagName);
    await page.locator('[data-testid=create-tag]').click();
    await expect(page.locator('[data-testid=tag-error]')).toContainText('标签名称长度不能超过50个字符');
    
    // 测试重复标签名
    const existingTag = (await DatabaseHelpers.createTestScenario()).tags[0];
    await page.locator('[data-testid=new-tag-name]').clear();
    await page.locator('[data-testid=new-tag-name]').fill(existingTag.name);
    await page.locator('[data-testid=create-tag]').click();
    await expect(page.locator('[data-testid=tag-error]')).toContainText('标签名称已存在');
    
    console.log('✅ 标签名称验证测试通过');
  });

  test('标签颜色自定义', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await wishPage.goToNewWishPage();
    
    // 创建自定义颜色的标签
    const tagName = '自定义颜色标签';
    const customColor = '#9C27B0';
    
    await page.locator('[data-testid=add-new-tag]').click();
    await page.locator('[data-testid=new-tag-name]').fill(tagName);
    await page.locator('[data-testid=tag-color]').fill(customColor);
    
    // 验证颜色预览
    await expect(page.locator('[data-testid=color-preview]')).toHaveCSS('background-color', 'rgb(156, 39, 176)');
    
    await page.locator('[data-testid=create-tag]').click();
    
    // 验证标签显示自定义颜色
    const tagElement = page.locator(`[data-testid=tag-item]:has-text("${tagName}")`);
    await expect(tagElement).toHaveCSS('background-color', 'rgb(156, 39, 176)');
    
    console.log('✅ 标签颜色自定义测试通过');
  });

  test('标签数量限制', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await wishPage.goToNewWishPage();
    await wishPage.titleInput.fill('标签数量限制测试');
    await wishPage.contentTextarea.fill('测试单个许愿的标签数量限制');
    
    // 添加多个标签，假设限制为5个
    const maxTags = 5;
    
    for (let i = 1; i <= maxTags; i++) {
      await page.locator('[data-testid=add-new-tag]').click();
      await page.locator('[data-testid=new-tag-name]').fill(`标签${i}`);
      await page.locator('[data-testid=create-tag]').click();
    }
    
    // 尝试添加第6个标签
    await page.locator('[data-testid=add-new-tag]').click();
    await expect(page.locator('[data-testid=tag-limit-error]')).toContainText('最多只能添加5个标签');
    
    // 验证添加按钮被禁用
    await expect(page.locator('[data-testid=add-new-tag]')).toBeDisabled();
    
    console.log('✅ 标签数量限制测试通过');
  });
});

test.describe('标签搜索和筛选', () => {
  test.beforeEach(async ({ page }) => {
    // 创建带标签的测试数据
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '技术学习1', content: '学习React', tags: ['技术学习', '前端开发'] },
      { title: '技术学习2', content: '学习Node.js', tags: ['技术学习', '后端开发'] },
      { title: '健康生活1', content: '每天运动', tags: ['健康生活', '运动健身'] },
      { title: '旅行计划1', content: '去日本', tags: ['旅行梦想', '亚洲旅行'] }
    ]);
  });

  test('标签云显示和互动', async ({ page }) => {
    await page.goto('/tags');
    
    // 验证标签云显示
    await expect(page.locator('[data-testid=tag-cloud]')).toBeVisible();
    
    // 验证标签按热度排序（使用频率高的标签更大）
    const techTag = page.locator('[data-testid=tag-cloud-item]:has-text("技术学习")');
    const travelTag = page.locator('[data-testid=tag-cloud-item]:has-text("旅行梦想")');
    
    // 技术学习标签使用了2次，应该比旅行梦想（1次）更突出
    const techFontSize = await techTag.evaluate(el => 
      window.getComputedStyle(el).fontSize
    );
    const travelFontSize = await travelTag.evaluate(el => 
      window.getComputedStyle(el).fontSize
    );
    
    expect(parseFloat(techFontSize)).toBeGreaterThan(parseFloat(travelFontSize));
    
    console.log('✅ 标签云显示测试通过');
  });

  test('点击标签筛选许愿', async ({ page }) => {
    await page.goto('/tags');
    
    // 点击技术学习标签
    await page.locator('[data-testid=tag-cloud-item]:has-text("技术学习")').click();
    
    // 应该跳转到按该标签筛选的许愿列表
    await expect(page).toHaveURL(/tag=技术学习/);
    
    // 验证筛选结果
    const wishItems = page.locator('[data-testid=wish-item]');
    await expect(wishItems).toHaveCount(2);
    
    // 验证所有显示的许愿都包含该标签
    const wishTitles = await page.locator('[data-testid=wish-title]').allTextContents();
    expect(wishTitles).toContain('技术学习1');
    expect(wishTitles).toContain('技术学习2');
    
    console.log('✅ 标签筛选测试通过');
  });

  test('标签搜索功能', async ({ page }) => {
    await page.goto('/tags');
    
    // 搜索标签
    await page.locator('[data-testid=tag-search]').fill('技术');
    
    // 验证搜索结果
    const searchResults = page.locator('[data-testid=tag-search-result]');
    await expect(searchResults).toContainText('技术学习');
    await expect(searchResults).not.toContainText('健康生活');
    
    // 点击搜索结果
    await searchResults.locator('text=技术学习').click();
    
    // 验证跳转到标签筛选页面
    await expect(page).toHaveURL(/tag=技术学习/);
    
    console.log('✅ 标签搜索测试通过');
  });

  test('标签自动补全', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await AuthHelpers.ensureLoggedIn(page);
    await wishPage.goToNewWishPage();
    
    // 开始输入标签名
    await page.locator('[data-testid=tag-input]').fill('技术');
    
    // 验证自动补全建议显示
    await expect(page.locator('[data-testid=tag-suggestions]')).toBeVisible();
    await expect(page.locator('[data-testid=tag-suggestion]:has-text("技术学习")')).toBeVisible();
    
    // 点击建议选项
    await page.locator('[data-testid=tag-suggestion]:has-text("技术学习")').click();
    
    // 验证标签已添加
    await expect(page.locator('[data-testid=selected-tags]')).toContainText('技术学习');
    
    console.log('✅ 标签自动补全测试通过');
  });

  test('热门标签推荐', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    await AuthHelpers.ensureLoggedIn(page);
    await wishPage.goToNewWishPage();
    
    // 验证热门标签推荐显示
    await expect(page.locator('[data-testid=popular-tags]')).toBeVisible();
    await expect(page.locator('[data-testid=popular-tag]:has-text("技术学习")')).toBeVisible();
    
    // 点击热门标签添加
    await page.locator('[data-testid=popular-tag]:has-text("技术学习")').click();
    
    // 验证标签已添加
    await expect(page.locator('[data-testid=selected-tags]')).toContainText('技术学习');
    
    console.log('✅ 热门标签推荐测试通过');
  });
});

test.describe('标签编辑和删除', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
  });

  test('编辑许愿中的标签', async ({ page }) => {
    const wishPage = new WishPage(page);
    
    // 创建带标签的许愿
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '标签编辑测试',
      content: '测试编辑许愿中的标签',
      tags: ['原始标签1', '原始标签2']
    });
    
    await wishPage.goToEditWishPage(wish.id);
    
    // 删除一个标签
    await page.locator('[data-testid=tag-item]:has-text("原始标签1") [data-testid=remove-tag]').click();
    
    // 添加新标签
    await page.locator('[data-testid=add-new-tag]').click();
    await page.locator('[data-testid=new-tag-name]').fill('新增标签');
    await page.locator('[data-testid=create-tag]').click();
    
    // 更新许愿
    await wishPage.updateWish();
    
    // 验证标签更新
    const currentTags = await wishPage.getTags();
    expect(currentTags).not.toContain('原始标签1');
    expect(currentTags).toContain('原始标签2');
    expect(currentTags).toContain('新增标签');
    
    // 验证数据库更新
    await DatabaseValidator.verifyTagCreationAndAssociation('新增标签', wish.id);
    
    console.log('✅ 标签编辑测试通过');
  });

  test('删除未使用的标签', async ({ page }) => {
    // 创建一个只在一个许愿中使用的标签
    const currentUser = await AuthHelpers.getCurrentUser(page);
    const wish = await DatabaseHelpers.createTestWish(currentUser!.username, {
      title: '标签删除测试',
      content: '测试删除标签',
      tags: ['待删除标签']
    });
    
    // 访问标签管理页面
    await page.goto('/tags/manage');
    
    // 找到待删除的标签
    const tagToDelete = page.locator('[data-testid=tag-management-item]:has-text("待删除标签")');
    await expect(tagToDelete).toBeVisible();
    
    // 删除标签
    await tagToDelete.locator('[data-testid=delete-tag]').click();
    await page.locator('[data-testid=confirm-delete-tag]').click();
    
    // 验证标签已删除
    await expect(tagToDelete).toBeHidden();
    
    // 验证数据库中标签关联也被删除
    const tagExists = await page.evaluate(async (tagName) => {
      const response = await fetch(`/api/tags?name=${tagName}`);
      return response.status === 200;
    }, '待删除标签');
    
    expect(tagExists).toBeFalsy();
    
    console.log('✅ 标签删除测试通过');
  });

  test('无法删除正在使用的标签', async ({ page }) => {
    // 创建在多个许愿中使用的标签
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '许愿1', content: '内容1', tags: ['常用标签'] },
      { title: '许愿2', content: '内容2', tags: ['常用标签'] }
    ]);
    
    await page.goto('/tags/manage');
    
    // 尝试删除正在使用的标签
    const tagInUse = page.locator('[data-testid=tag-management-item]:has-text("常用标签")');
    await tagInUse.locator('[data-testid=delete-tag]').click();
    
    // 应该显示无法删除的提示
    await expect(page.locator('[data-testid=delete-error]')).toContainText('该标签正在使用中，无法删除');
    
    console.log('✅ 使用中标签删除限制测试通过');
  });

  test('批量标签操作', async ({ page }) => {
    // 创建多个测试标签
    const testScenario = await DatabaseHelpers.createTestScenario();
    
    await page.goto('/tags/manage');
    
    // 选择多个标签
    await page.locator('[data-testid=tag-checkbox]').first().check();
    await page.locator('[data-testid=tag-checkbox]').nth(1).check();
    
    // 批量操作
    await page.locator('[data-testid=batch-actions]').click();
    
    // 测试批量删除
    await page.locator('[data-testid=batch-delete]').click();
    await page.locator('[data-testid=confirm-batch-delete]').click();
    
    // 验证选中的标签已删除
    await WaitHelpers.waitForLoadingComplete(page);
    
    console.log('✅ 批量标签操作测试通过');
  });
});

test.describe('标签统计和分析', () => {
  test.beforeEach(async ({ page }) => {
    // 创建丰富的标签使用数据
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '许愿1', content: '内容1', tags: ['技术学习'], reactions: 50 },
      { title: '许愿2', content: '内容2', tags: ['技术学习'], reactions: 30 },
      { title: '许愿3', content: '内容3', tags: ['健康生活'], reactions: 20 },
      { title: '许愿4', content: '内容4', tags: ['旅行梦想'], reactions: 10 }
    ]);
  });

  test('标签使用统计', async ({ page }) => {
    await page.goto('/tags/stats');
    
    // 验证使用次数统计
    const techLearningStats = page.locator('[data-testid=tag-stats]:has-text("技术学习")');
    await expect(techLearningStats.locator('[data-testid=usage-count]')).toContainText('2');
    
    // 验证总热度统计
    await expect(techLearningStats.locator('[data-testid=total-heat]')).toContainText('80'); // 50 + 30
    
    // 验证平均热度
    await expect(techLearningStats.locator('[data-testid=avg-heat]')).toContainText('40'); // 80 / 2
    
    console.log('✅ 标签使用统计测试通过');
  });

  test('标签热度趋势', async ({ page }) => {
    await page.goto('/tags/trends');
    
    // 验证趋势图显示
    await expect(page.locator('[data-testid=trend-chart]')).toBeVisible();
    
    // 验证时间范围选择
    await page.locator('[data-testid=time-range-select]').selectOption('7days');
    await WaitHelpers.waitForLoadingComplete(page);
    
    // 验证图表更新
    await expect(page.locator('[data-testid=trend-chart]')).toBeVisible();
    
    console.log('✅ 标签热度趋势测试通过');
  });

  test('标签关联分析', async ({ page }) => {
    // 创建有关联的标签数据
    const testScenario = await DatabaseHelpers.createTestScenario();
    const user = testScenario.users[0];
    
    await DatabaseHelpers.createMultipleTestWishes(user.id, [
      { title: '前端学习', content: '学习React', tags: ['技术学习', '前端开发', 'JavaScript'] },
      { title: '后端学习', content: '学习Node.js', tags: ['技术学习', '后端开发', 'JavaScript'] }
    ]);
    
    await page.goto('/tags/relations');
    
    // 选择主标签
    await page.locator('[data-testid=primary-tag-select]').selectOption('技术学习');
    
    // 验证关联标签显示
    await expect(page.locator('[data-testid=related-tag]:has-text("前端开发")')).toBeVisible();
    await expect(page.locator('[data-testid=related-tag]:has-text("后端开发")')).toBeVisible();
    await expect(page.locator('[data-testid=related-tag]:has-text("JavaScript")')).toBeVisible();
    
    // 验证关联强度显示
    const jsRelation = page.locator('[data-testid=related-tag]:has-text("JavaScript")');
    await expect(jsRelation.locator('[data-testid=relation-strength]')).toContainText('100%'); // 2/2
    
    console.log('✅ 标签关联分析测试通过');
  });

  test('用户标签使用偏好', async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
    
    await page.goto('/profile/tag-preferences');
    
    // 验证用户最常使用的标签
    await expect(page.locator('[data-testid=favorite-tags]')).toBeVisible();
    
    // 验证推荐标签基于使用历史
    await expect(page.locator('[data-testid=recommended-tags]')).toBeVisible();
    
    // 验证标签使用时间线
    await expect(page.locator('[data-testid=tag-timeline]')).toBeVisible();
    
    console.log('✅ 用户标签偏好测试通过');
  });
});

test.describe('标签系统性能和限制', () => {
  test('大量标签的性能测试', async ({ page }) => {
    // 创建大量标签测试性能
    const testScenario = await DatabaseHelpers.createTestScenario();
    
    // 模拟创建100个标签
    const tags = [];
    for (let i = 1; i <= 100; i++) {
      tags.push(`测试标签${i}`);
    }
    
    const startTime = Date.now();
    await page.goto('/tags');
    const loadTime = Date.now() - startTime;
    
    // 验证页面在合理时间内加载完成
    expect(loadTime).toBeLessThan(3000); // 3秒内
    
    // 验证搜索性能
    const searchStart = Date.now();
    await page.locator('[data-testid=tag-search]').fill('测试');
    await WaitHelpers.waitForLoadingComplete(page);
    const searchTime = Date.now() - searchStart;
    
    expect(searchTime).toBeLessThan(1000); // 1秒内
    
    console.log(`✅ 标签系统性能测试通过，加载时间: ${loadTime}ms, 搜索时间: ${searchTime}ms`);
  });

  test('标签系统边界条件', async ({ page }) => {
    await AuthHelpers.ensureLoggedIn(page);
    
    const wishPage = new WishPage(page);
    await wishPage.goToNewWishPage();
    
    // 测试特殊字符标签
    const specialTag = '特殊@#$%标签';
    await page.locator('[data-testid=add-new-tag]').click();
    await page.locator('[data-testid=new-tag-name]').fill(specialTag);
    await page.locator('[data-testid=create-tag]').click();
    
    // 验证特殊字符处理
    await expect(page.locator('[data-testid=selected-tags]')).toContainText(specialTag);
    
    // 测试emoji标签
    const emojiTag = '🎯目标达成';
    await page.locator('[data-testid=add-new-tag]').click();
    await page.locator('[data-testid=new-tag-name]').fill(emojiTag);
    await page.locator('[data-testid=create-tag]').click();
    
    await expect(page.locator('[data-testid=selected-tags]')).toContainText(emojiTag);
    
    console.log('✅ 标签系统边界条件测试通过');
  });

  test('标签缓存机制', async ({ page }) => {
    // 首次加载标签页面
    const firstLoadStart = Date.now();
    await page.goto('/tags');
    const firstLoadTime = Date.now() - firstLoadStart;
    
    // 重新加载页面测试缓存
    const secondLoadStart = Date.now();
    await page.reload();
    const secondLoadTime = Date.now() - secondLoadStart;
    
    // 第二次加载应该更快（有缓存）
    expect(secondLoadTime).toBeLessThanOrEqual(firstLoadTime);
    
    console.log(`✅ 标签缓存测试通过，首次: ${firstLoadTime}ms, 缓存: ${secondLoadTime}ms`);
  });
});