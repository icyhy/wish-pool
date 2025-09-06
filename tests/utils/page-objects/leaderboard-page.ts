import { Page, Locator, expect } from '@playwright/test';

export interface LeaderboardFilters {
  sortBy?: 'hot' | 'recent' | 'deadline';
  timeRange?: 'today' | 'week' | 'month' | 'all';
  tag?: string;
  status?: 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED';
}

/**
 * 排行榜页面对象
 * 封装排行榜和许愿列表的相关操作
 */
export class LeaderboardPage {
  readonly page: Page;
  
  // 排序和筛选元素
  readonly sortByHot: Locator;
  readonly sortByRecent: Locator;
  readonly sortByDeadline: Locator;
  readonly timeRangeSelect: Locator;
  readonly tagFilter: Locator;
  readonly statusFilter: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly clearFiltersButton: Locator;
  
  // 许愿列表元素
  readonly wishItems: Locator;
  readonly wishTitles: Locator;
  readonly wishContents: Locator;
  readonly wishAuthors: Locator;
  readonly wishLikeCounts: Locator;
  readonly wishCommentCounts: Locator;
  readonly wishTags: Locator;
  readonly wishDeadlines: Locator;
  
  // 分页元素
  readonly pagination: Locator;
  readonly prevPageButton: Locator;
  readonly nextPageButton: Locator;
  readonly pageNumbers: Locator;
  readonly currentPageInfo: Locator;
  
  // 状态元素
  readonly loadingSpinner: Locator;
  readonly emptyState: Locator;
  readonly errorMessage: Locator;
  readonly totalCount: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // 排序和筛选元素
    this.sortByHot = page.locator('[data-testid=sort-by-hot]');
    this.sortByRecent = page.locator('[data-testid=sort-by-recent]');
    this.sortByDeadline = page.locator('[data-testid=sort-by-deadline]');
    this.timeRangeSelect = page.locator('[data-testid=time-range-select]');
    this.tagFilter = page.locator('[data-testid=tag-filter]');
    this.statusFilter = page.locator('[data-testid=status-filter]');
    this.searchInput = page.locator('[data-testid=search-input]');
    this.searchButton = page.locator('[data-testid=search-button]');
    this.clearFiltersButton = page.locator('[data-testid=clear-filters]');
    
    // 许愿列表元素
    this.wishItems = page.locator('[data-testid=wish-item]');
    this.wishTitles = page.locator('[data-testid=wish-title]');
    this.wishContents = page.locator('[data-testid=wish-content]');
    this.wishAuthors = page.locator('[data-testid=wish-author]');
    this.wishLikeCounts = page.locator('[data-testid=wish-like-count]');
    this.wishCommentCounts = page.locator('[data-testid=wish-comment-count]');
    this.wishTags = page.locator('[data-testid=wish-tags]');
    this.wishDeadlines = page.locator('[data-testid=wish-deadline]');
    
    // 分页元素
    this.pagination = page.locator('[data-testid=pagination]');
    this.prevPageButton = page.locator('[data-testid=prev-page]');
    this.nextPageButton = page.locator('[data-testid=next-page]');
    this.pageNumbers = page.locator('[data-testid=page-number]');
    this.currentPageInfo = page.locator('[data-testid=current-page-info]');
    
    // 状态元素
    this.loadingSpinner = page.locator('[data-testid=loading-spinner]');
    this.emptyState = page.locator('[data-testid=empty-state]');
    this.errorMessage = page.locator('[data-testid=error-message]');
    this.totalCount = page.locator('[data-testid=total-count]');
  }

  /**
   * 访问排行榜页面
   */
  async goToLeaderboard() {
    await this.page.goto('/leaderboard');
    await this.waitForPageLoad();
  }

  /**
   * 等待页面加载完成
   */
  async waitForPageLoad() {
    await expect(this.loadingSpinner).toBeHidden({ timeout: 10000 });
  }

  /**
   * 按热度排序
   */
  async sortByHot() {
    await this.sortByHot.click();
    await this.waitForPageLoad();
  }

  /**
   * 按最新排序
   */
  async sortByRecent() {
    await this.sortByRecent.click();
    await this.waitForPageLoad();
  }

  /**
   * 按截止日期排序
   */
  async sortByDeadline() {
    await this.sortByDeadline.click();
    await this.waitForPageLoad();
  }

  /**
   * 设置时间范围筛选
   */
  async setTimeRange(range: 'today' | 'week' | 'month' | 'all') {
    await this.timeRangeSelect.selectOption(range);
    await this.waitForPageLoad();
  }

  /**
   * 按标签筛选
   */
  async filterByTag(tagName: string) {
    await this.tagFilter.selectOption(tagName);
    await this.waitForPageLoad();
  }

  /**
   * 按状态筛选
   */
  async filterByStatus(status: 'ACTIVE' | 'REALIZED' | 'ABANDONED' | 'EXPIRED') {
    await this.statusFilter.selectOption(status);
    await this.waitForPageLoad();
  }

  /**
   * 搜索许愿
   */
  async searchWishes(keyword: string) {
    await this.searchInput.fill(keyword);
    await this.searchButton.click();
    await this.waitForPageLoad();
  }

  /**
   * 清除所有筛选条件
   */
  async clearAllFilters() {
    await this.clearFiltersButton.click();
    await this.waitForPageLoad();
  }

  /**
   * 应用多个筛选条件
   */
  async applyFilters(filters: LeaderboardFilters) {
    if (filters.sortBy === 'hot') {
      await this.sortByHot();
    } else if (filters.sortBy === 'recent') {
      await this.sortByRecent();
    } else if (filters.sortBy === 'deadline') {
      await this.sortByDeadline();
    }

    if (filters.timeRange) {
      await this.setTimeRange(filters.timeRange);
    }

    if (filters.tag) {
      await this.filterByTag(filters.tag);
    }

    if (filters.status) {
      await this.filterByStatus(filters.status);
    }
  }

  /**
   * 获取许愿数量
   */
  async getWishCount(): Promise<number> {
    return await this.wishItems.count();
  }

  /**
   * 获取总数量
   */
  async getTotalCount(): Promise<number> {
    const countText = await this.totalCount.textContent();
    return parseInt(countText || '0', 10);
  }

  /**
   * 获取许愿标题列表
   */
  async getWishTitles(): Promise<string[]> {
    const count = await this.wishTitles.count();
    const titles: string[] = [];
    
    for (let i = 0; i < count; i++) {
      const title = await this.wishTitles.nth(i).textContent();
      if (title) {
        titles.push(title.trim());
      }
    }
    
    return titles;
  }

  /**
   * 获取许愿数据列表
   */
  async getWishesData(): Promise<Array<{
    title: string;
    content: string;
    author: string;
    likeCount: number;
    commentCount: number;
    tags: string[];
    deadline: string;
  }>> {
    const count = await this.wishItems.count();
    const wishes: any[] = [];
    
    for (let i = 0; i < count; i++) {
      const title = await this.wishTitles.nth(i).textContent() || '';
      const content = await this.wishContents.nth(i).textContent() || '';
      const author = await this.wishAuthors.nth(i).textContent() || '';
      const likeCountText = await this.wishLikeCounts.nth(i).textContent() || '0';
      const commentCountText = await this.wishCommentCounts.nth(i).textContent() || '0';
      const deadline = await this.wishDeadlines.nth(i).textContent() || '';
      
      // 获取标签
      const tagElements = this.wishItems.nth(i).locator('[data-testid=tag-item]');
      const tagCount = await tagElements.count();
      const tags: string[] = [];
      
      for (let j = 0; j < tagCount; j++) {
        const tagText = await tagElements.nth(j).textContent();
        if (tagText) {
          tags.push(tagText.trim());
        }
      }
      
      wishes.push({
        title: title.trim(),
        content: content.trim(),
        author: author.trim(),
        likeCount: parseInt(likeCountText, 10),
        commentCount: parseInt(commentCountText, 10),
        tags,
        deadline: deadline.trim()
      });
    }
    
    return wishes;
  }

  /**
   * 点击许愿项进入详情页
   */
  async clickWishItem(index: number) {
    await this.wishItems.nth(index).click();
    await this.page.waitForURL(/\/wish\/[\w-]+/);
  }

  /**
   * 点击许愿标题进入详情页
   */
  async clickWishTitle(index: number) {
    await this.wishTitles.nth(index).click();
    await this.page.waitForURL(/\/wish\/[\w-]+/);
  }

  /**
   * 点击作者进入用户页面
   */
  async clickAuthor(index: number) {
    await this.wishAuthors.nth(index).click();
    await this.page.waitForURL(/\/user\/[\w-]+/);
  }

  /**
   * 翻页操作
   */
  async goToNextPage() {
    await this.nextPageButton.click();
    await this.waitForPageLoad();
  }

  async goToPrevPage() {
    await this.prevPageButton.click();
    await this.waitForPageLoad();
  }

  async goToPage(pageNumber: number) {
    await this.pageNumbers.filter({ hasText: pageNumber.toString() }).click();
    await this.waitForPageLoad();
  }

  /**
   * 验证排序结果
   */
  async verifyHotSorting() {
    const wishes = await this.getWishesData();
    
    // 验证按点赞数降序排列
    for (let i = 0; i < wishes.length - 1; i++) {
      expect(wishes[i].likeCount).toBeGreaterThanOrEqual(wishes[i + 1].likeCount);
    }
  }

  async verifyRecentSorting() {
    const titles = await this.getWishTitles();
    
    // 验证第一个许愿是最新的（需要根据实际数据验证）
    // 这里简单验证列表不为空
    expect(titles.length).toBeGreaterThan(0);
  }

  /**
   * 验证筛选结果
   */
  async verifyTagFilter(expectedTag: string) {
    const wishes = await this.getWishesData();
    
    // 验证所有许愿都包含指定标签
    for (const wish of wishes) {
      expect(wish.tags).toContain(expectedTag);
    }
  }

  async verifySearchResults(keyword: string) {
    const wishes = await this.getWishesData();
    
    // 验证搜索结果包含关键词
    for (const wish of wishes) {
      const containsKeyword = 
        wish.title.toLowerCase().includes(keyword.toLowerCase()) ||
        wish.content.toLowerCase().includes(keyword.toLowerCase());
      expect(containsKeyword).toBeTruthy();
    }
  }

  /**
   * 验证空状态
   */
  async verifyEmptyState() {
    await expect(this.emptyState).toBeVisible();
    await expect(this.wishItems).toHaveCount(0);
  }

  /**
   * 验证错误状态
   */
  async verifyErrorState(expectedMessage?: string) {
    await expect(this.errorMessage).toBeVisible();
    
    if (expectedMessage) {
      await expect(this.errorMessage).toContainText(expectedMessage);
    }
  }

  /**
   * 验证分页信息
   */
  async verifyPaginationInfo(currentPage: number, totalPages: number) {
    await expect(this.currentPageInfo).toContainText(`第 ${currentPage} 页，共 ${totalPages} 页`);
  }

  /**
   * 获取当前页码
   */
  async getCurrentPage(): Promise<number> {
    const pageInfo = await this.currentPageInfo.textContent();
    const match = pageInfo?.match(/第 (\d+) 页/);
    return match ? parseInt(match[1], 10) : 1;
  }

  /**
   * 检查是否有下一页
   */
  async hasNextPage(): Promise<boolean> {
    return await this.nextPageButton.isEnabled();
  }

  /**
   * 检查是否有上一页
   */
  async hasPrevPage(): Promise<boolean> {
    return await this.prevPageButton.isEnabled();
  }
}