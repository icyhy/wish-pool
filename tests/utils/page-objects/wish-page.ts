import { Page, expect } from '@playwright/test';

export interface WishFormData {
  title: string;
  content: string;
  deadline?: Date;
  visibility?: 'PUBLIC' | 'PRIVATE';
  tags?: string[];
}

/**
 * 许愿页面对象
 * 封装许愿相关页面的操作和元素定位
 */
export class WishPage {
  constructor(private page: Page) {}

  /**
   * 导航到新建许愿页面
   */
  async navigateToCreateWish() {
    await this.page.goto('/new');
    await expect(this.page.locator('[data-testid="wish-form"]')).toBeVisible();
  }

  /**
   * 填写许愿表单
   */
  async fillWishForm(data: WishFormData) {
    await this.page.fill('[data-testid="title-input"]', data.title);
    await this.page.fill('[data-testid="content-input"]', data.content);
    
    if (data.deadline) {
      const dateString = data.deadline.toISOString().split('T')[0];
      await this.page.fill('[data-testid="deadline-input"]', dateString);
    }
    
    if (data.visibility) {
      await this.page.selectOption('[data-testid="visibility-select"]', data.visibility);
    }
    
    if (data.tags && data.tags.length > 0) {
      for (const tag of data.tags) {
        await this.addTag(tag);
      }
    }
  }

  /**
   * 添加标签
   */
  async addTag(tagName: string) {
    await this.page.fill('[data-testid="tag-input"]', tagName);
    await this.page.press('[data-testid="tag-input"]', 'Enter');
    
    // 等待标签添加完成
    await expect(this.page.locator(`[data-testid="tag-${tagName}"]`)).toBeVisible();
  }

  /**
   * 提交许愿
   */
  async submitWish() {
    await this.page.click('[data-testid="submit-button"]');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * 点赞许愿
   */
  async likeWish() {
    await this.page.click('[data-testid="like-button"]');
    await expect(this.page.locator('[data-testid="like-button"]')).toHaveAttribute('data-liked', 'true');
  }

  /**
   * 取消点赞
   */
  async unlikeWish() {
    await this.page.click('[data-testid="like-button"]');
    await expect(this.page.locator('[data-testid="like-button"]')).toHaveAttribute('data-liked', 'false');
  }

  /**
   * 收藏许愿
   */
  async favoriteWish() {
    await this.page.click('[data-testid="favorite-button"]');
    await expect(this.page.locator('[data-testid="favorite-button"]')).toHaveAttribute('data-favorited', 'true');
  }

  /**
   * 关注许愿
   */
  async followWish() {
    await this.page.click('[data-testid="follow-button"]');
    await expect(this.page.locator('[data-testid="follow-button"]')).toHaveAttribute('data-followed', 'true');
  }

  /**
   * 发表评论
   */
  async addComment(content: string) {
    await this.page.fill('[data-testid="comment-input"]', content);
    await this.page.click('[data-testid="submit-comment-button"]');
    
    // 等待评论添加完成
    await expect(this.page.locator(`[data-testid="comment-item"]:has-text("${content}")`)).toBeVisible();
  }

  /**
   * 编辑许愿
   */
  async editWish() {
    await this.page.click('[data-testid="edit-wish-button"]');
    await expect(this.page.locator('[data-testid="wish-form"]')).toBeVisible();
  }

  /**
   * 删除许愿
   */
  async deleteWish(confirmText: string = '确认删除') {
    await this.page.click('[data-testid="delete-wish-button"]');
    await this.page.fill('[data-testid="delete-confirm-input"]', confirmText);
    await this.page.click('[data-testid="confirm-delete-button"]');
  }

  /**
   * 获取许愿数据
   */
  async getWishData() {
    return {
      title: await this.page.locator('[data-testid="wish-title"]').textContent(),
      content: await this.page.locator('[data-testid="wish-content"]').textContent(),
      status: await this.page.locator('[data-testid="wish-status"]').textContent()
    };
  }

  /**
   * 验证许愿创建成功
   */
  async verifyWishCreated(expectedTitle: string) {
    await expect(this.page).toHaveURL(/\/wish\/[\w-]+/);
    await expect(this.page.locator('[data-testid="wish-title"]')).toContainText(expectedTitle);
  }

  /**
   * 验证许愿更新成功
   */
  async verifyWishUpdated(expectedTitle: string) {
    await expect(this.page.locator('[data-testid="wish-title"]')).toContainText(expectedTitle);
  }

  /**
   * 验证错误消息
   */
  async verifyError(expectedMessage: string) {
    await expect(this.page.locator('[data-testid="error-message"]')).toContainText(expectedMessage);
  }

  /**
   * 等待加载完成
   */
  async waitForLoad() {
    await this.page.waitForLoadState('networkidle');
    await expect(this.page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
  }
}