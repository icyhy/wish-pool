import { Page, expect } from '@playwright/test';

/**
 * 等待辅助工具
 * 提供各种等待条件的便捷方法
 */
export class WaitHelpers {

  /**
   * 等待元素可见
   */
  static async waitForVisible(page: Page, selector: string, timeout: number = 5000) {
    await expect(page.locator(selector)).toBeVisible({ timeout });
  }

  /**
   * 等待元素隐藏
   */
  static async waitForHidden(page: Page, selector: string, timeout: number = 5000) {
    await expect(page.locator(selector)).toBeHidden({ timeout });
  }

  /**
   * 等待文本出现
   */
  static async waitForText(
    page: Page, 
    selector: string, 
    text: string, 
    timeout: number = 5000
  ) {
    await expect(page.locator(selector)).toContainText(text, { timeout });
  }

  /**
   * 等待页面 URL 变化
   */
  static async waitForUrl(page: Page, url: string | RegExp, timeout: number = 5000) {
    await page.waitForURL(url, { timeout });
  }

  /**
   * 等待网络请求完成
   */
  static async waitForRequest(
    page: Page, 
    urlPattern: string | RegExp, 
    timeout: number = 10000
  ) {
    return await page.waitForRequest(urlPattern, { timeout });
  }

  /**
   * 等待网络响应
   */
  static async waitForResponse(
    page: Page, 
    urlPattern: string | RegExp, 
    timeout: number = 10000
  ) {
    return await page.waitForResponse(urlPattern, { timeout });
  }

  /**
   * 等待 API 响应成功
   */
  static async waitForAPIResponse(
    page: Page, 
    apiPath: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    timeout: number = 10000
  ) {
    const response = await page.waitForResponse(
      (response) => {
        const url = response.url();
        const requestMethod = response.request().method();
        return url.includes(apiPath) && requestMethod === method;
      },
      { timeout }
    );

    expect(response.ok()).toBeTruthy();
    return response;
  }

  /**
   * 等待加载状态结束
   */
  static async waitForLoadingComplete(page: Page, timeout: number = 10000) {
    // 等待网络空闲
    await page.waitForLoadState('networkidle', { timeout });
    
    // 等待常见的加载指示器隐藏
    const loadingSelectors = [
      '[data-testid=loading-spinner]',
      '[data-testid=loading]',
      '.loading',
      '.spinner'
    ];

    for (const selector of loadingSelectors) {
      try {
        await page.waitForSelector(selector, { state: 'hidden', timeout: 1000 });
      } catch {
        // 如果元素不存在或已隐藏，继续
      }
    }
  }

  /**
   * 等待表单提交完成
   */
  static async waitForFormSubmission(
    page: Page, 
    formSelector: string = 'form',
    timeout: number = 10000
  ) {
    // 等待表单提交按钮禁用状态结束
    const submitButton = page.locator(`${formSelector} [type="submit"]`);
    
    try {
      await submitButton.waitFor({ state: 'visible', timeout: 1000 });
      // 等待按钮重新启用
      await expect(submitButton).toBeEnabled({ timeout });
    } catch {
      // 如果没有提交按钮，等待网络空闲
      await page.waitForLoadState('networkidle', { timeout });
    }
  }

  /**
   * 等待模态框出现
   */
  static async waitForModal(
    page: Page, 
    modalSelector: string = '[role="dialog"]',
    timeout: number = 5000
  ) {
    await page.waitForSelector(modalSelector, { state: 'visible', timeout });
    
    // 等待模态框动画完成
    await page.waitForTimeout(300);
  }

  /**
   * 等待模态框关闭
   */
  static async waitForModalClose(
    page: Page, 
    modalSelector: string = '[role="dialog"]',
    timeout: number = 5000
  ) {
    await page.waitForSelector(modalSelector, { state: 'hidden', timeout });
  }

  /**
   * 等待通知消息出现
   */
  static async waitForNotification(
    page: Page, 
    message?: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'success',
    timeout: number = 5000
  ) {
    const notificationSelector = `[data-testid=${type}-message], [data-testid=notification]`;
    await page.waitForSelector(notificationSelector, { state: 'visible', timeout });
    
    if (message) {
      await this.waitForText(page, notificationSelector, message, timeout);
    }
  }

  /**
   * 等待页面完全加载
   */
  static async waitForPageReady(page: Page, timeout: number = 15000) {
    // 等待 DOM 内容加载
    await page.waitForLoadState('domcontentloaded', { timeout });
    
    // 等待网络空闲
    await page.waitForLoadState('networkidle', { timeout });
    
    // 等待常见的 React/Next.js 应用就绪指示器
    await page.waitForFunction(
      () => {
        // 检查 React 是否已加载
        return window.React !== undefined || document.readyState === 'complete';
      },
      { timeout }
    );
  }

  /**
   * 等待数据加载完成
   */
  static async waitForDataLoaded(
    page: Page, 
    dataTestId: string,
    timeout: number = 10000
  ) {
    // 等待数据容器出现
    await page.waitForSelector(`[data-testid=${dataTestId}]`, { 
      state: 'visible', 
      timeout 
    });
    
    // 等待加载状态结束
    await this.waitForLoadingComplete(page, timeout);
    
    // 确保数据已填充
    await page.waitForFunction(
      (testId) => {
        const element = document.querySelector(`[data-testid=${testId}]`);
        return element && element.children.length > 0;
      },
      dataTestId,
      { timeout }
    );
  }

  /**
   * 等待列表项加载
   */
  static async waitForListItems(
    page: Page, 
    listSelector: string,
    minCount: number = 1,
    timeout: number = 10000
  ) {
    await page.waitForFunction(
      ({ selector, min }) => {
        const list = document.querySelector(selector);
        return list && list.children.length >= min;
      },
      { selector: listSelector, min: minCount },
      { timeout }
    );
  }

  /**
   * 等待指定时间
   */
  static async sleep(ms: number) {
    await new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 等待条件满足
   */
  static async waitForCondition(
    condition: () => Promise<boolean> | boolean,
    timeout: number = 5000,
    interval: number = 100
  ) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      if (await condition()) {
        return true;
      }
      await this.sleep(interval);
    }
    
    throw new Error(`等待条件超时 (${timeout}ms)`);
  }

  /**
   * 等待元素计数变化
   */
  static async waitForCountChange(
    page: Page,
    selector: string,
    expectedCount: number,
    timeout: number = 5000
  ) {
    await page.waitForFunction(
      ({ sel, count }) => {
        const elements = document.querySelectorAll(sel);
        return elements.length === count;
      },
      { sel: selector, count: expectedCount },
      { timeout }
    );
  }

  /**
   * 等待属性值变化
   */
  static async waitForAttributeValue(
    page: Page,
    selector: string,
    attributeName: string,
    expectedValue: string,
    timeout: number = 5000
  ) {
    await page.waitForFunction(
      ({ sel, attr, value }) => {
        const element = document.querySelector(sel);
        return element && element.getAttribute(attr) === value;
      },
      { sel: selector, attr: attributeName, value: expectedValue },
      { timeout }
    );
  }

  /**
   * 等待 CSS 类变化
   */
  static async waitForClass(
    page: Page,
    selector: string,
    className: string,
    shouldHave: boolean = true,
    timeout: number = 5000
  ) {
    await page.waitForFunction(
      ({ sel, cls, should }) => {
        const element = document.querySelector(sel);
        if (!element) return false;
        
        const hasClass = element.classList.contains(cls);
        return should ? hasClass : !hasClass;
      },
      { sel: selector, cls: className, should: shouldHave },
      { timeout }
    );
  }

  /**
   * 智能等待（自动检测页面状态）
   */
  static async smartWait(page: Page, timeout: number = 10000) {
    try {
      // 首先等待基本的页面就绪
      await this.waitForPageReady(page, timeout);
      
      // 等待任何正在进行的加载
      await this.waitForLoadingComplete(page, timeout);
      
      // 等待一小段时间让动画完成
      await this.sleep(200);
      
    } catch (error) {
      console.warn('智能等待失败，但继续执行:', error.message);
    }
  }
}