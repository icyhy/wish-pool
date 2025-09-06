import { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';

/**
 * 性能监控报告器
 * 收集和分析测试过程中的性能指标
 */
class PerformanceReporter implements Reporter {
  private performanceData: any[] = [];
  private startTime: number = 0;

  onBegin(config: FullConfig, suite: Suite) {
    this.startTime = Date.now();
    console.log('\n🚀 开始性能监控...');
  }

  onTestEnd(test: TestCase, result: TestResult) {
    // 收集性能数据
    const performanceMetrics = {
      testTitle: test.title,
      testFile: test.location.file,
      duration: result.duration,
      status: result.status,
      startTime: result.startTime,
      retry: result.retry,
      // 添加自定义性能指标
      isPerformanceTest: test.title.includes('性能') || test.title.includes('响应时间') || test.title.includes('负载'),
      // 分类性能测试
      category: this.categorizeTest(test.title)
    };

    this.performanceData.push(performanceMetrics);

    // 对慢测试发出警告
    if (result.duration > 30000) { // 30秒
      console.log(`⚠️  慢测试警告: ${test.title} 耗时 ${result.duration}ms`);
    }
  }

  async onEnd(result: FullResult) {
    const totalDuration = Date.now() - this.startTime;
    
    console.log('\n📊 性能数据分析报告:');
    console.log('='.repeat(60));

    // 基本统计
    const totalTests = this.performanceData.length;
    const avgDuration = this.performanceData.reduce((sum, test) => sum + test.duration, 0) / totalTests;
    const slowTests = this.performanceData.filter(test => test.duration > 10000);
    const performanceTests = this.performanceData.filter(test => test.isPerformanceTest);

    console.log(`总测试数: ${totalTests}`);
    console.log(`平均执行时间: ${avgDuration.toFixed(2)}ms`);
    console.log(`慢测试数量 (>10s): ${slowTests.length}`);
    console.log(`性能测试数量: ${performanceTests.length}`);
    console.log(`总耗时: ${totalDuration}ms`);

    // 按类别分析
    this.analyzeByCategory();

    // 最慢的测试
    const slowestTests = this.performanceData
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 5);

    if (slowestTests.length > 0) {
      console.log('\n🐌 最慢的 5 个测试:');
      slowestTests.forEach((test, index) => {
        console.log(`${index + 1}. ${test.testTitle}: ${test.duration}ms`);
      });
    }

    // 失败测试分析
    const failedTests = this.performanceData.filter(test => test.status === 'failed');
    if (failedTests.length > 0) {
      console.log(`\n❌ 失败测试: ${failedTests.length} 个`);
    }

    // 生成详细报告
    await this.generateDetailedReport();

    console.log('='.repeat(60));
  }

  private categorizeTest(testTitle: string): string {
    if (testTitle.includes('登录') || testTitle.includes('注册') || testTitle.includes('认证')) {
      return '用户认证';
    }
    if (testTitle.includes('许愿') && (testTitle.includes('创建') || testTitle.includes('编辑') || testTitle.includes('删除'))) {
      return '许愿管理';
    }
    if (testTitle.includes('点赞') || testTitle.includes('评论') || testTitle.includes('收藏') || testTitle.includes('关注')) {
      return '社交互动';
    }
    if (testTitle.includes('性能') || testTitle.includes('响应时间') || testTitle.includes('负载')) {
      return '性能测试';
    }
    if (testTitle.includes('数据') || testTitle.includes('事务') || testTitle.includes('一致性')) {
      return '数据一致性';
    }
    return '其他';
  }

  private analyzeByCategory() {
    const categories = this.performanceData.reduce((acc, test) => {
      const category = test.category;
      if (!acc[category]) {
        acc[category] = {
          count: 0,
          totalDuration: 0,
          failed: 0
        };
      }
      acc[category].count++;
      acc[category].totalDuration += test.duration;
      if (test.status === 'failed') {
        acc[category].failed++;
      }
      return acc;
    }, {} as Record<string, { count: number; totalDuration: number; failed: number }>);

    console.log('\n📊 按类别分析:');
    Object.entries(categories).forEach(([category, stats]) => {
      const avgDuration = stats.totalDuration / stats.count;
      const successRate = ((stats.count - stats.failed) / stats.count * 100).toFixed(1);
      console.log(`${category}: ${stats.count}个测试, 平均${avgDuration.toFixed(2)}ms, 成功率${successRate}%`);
    });
  }

  private async generateDetailedReport() {
    try {
      const fs = require('fs').promises;
      const path = require('path');

      const reportData = {
        timestamp: new Date().toISOString(),
        summary: {
          totalTests: this.performanceData.length,
          totalDuration: Date.now() - this.startTime,
          avgTestDuration: this.performanceData.reduce((sum, test) => sum + test.duration, 0) / this.performanceData.length,
          slowTests: this.performanceData.filter(test => test.duration > 10000).length,
          failedTests: this.performanceData.filter(test => test.status === 'failed').length
        },
        categories: this.getCategoryStats(),
        slowestTests: this.performanceData
          .sort((a, b) => b.duration - a.duration)
          .slice(0, 10),
        performanceTests: this.performanceData.filter(test => test.isPerformanceTest),
        allTests: this.performanceData
      };

      // 确保目录存在
      const reportDir = path.join(process.cwd(), 'test-results');
      await fs.mkdir(reportDir, { recursive: true });

      // 保存 JSON 报告
      const jsonReportPath = path.join(reportDir, 'performance-report.json');
      await fs.writeFile(jsonReportPath, JSON.stringify(reportData, null, 2));

      // 生成 HTML 报告
      const htmlReport = this.generateHTMLReport(reportData);
      const htmlReportPath = path.join(reportDir, 'performance-report.html');
      await fs.writeFile(htmlReportPath, htmlReport);

      console.log(`\n📄 详细性能报告已生成:`);
      console.log(`  JSON: ${jsonReportPath}`);
      console.log(`  HTML: ${htmlReportPath}`);

    } catch (error) {
      console.error('⚠️  生成性能报告失败:', error);
    }
  }

  private getCategoryStats() {
    return this.performanceData.reduce((acc, test) => {
      const category = test.category;
      if (!acc[category]) {
        acc[category] = {
          count: 0,
          totalDuration: 0,
          avgDuration: 0,
          failed: 0,
          successRate: 0
        };
      }
      acc[category].count++;
      acc[category].totalDuration += test.duration;
      acc[category].avgDuration = acc[category].totalDuration / acc[category].count;
      if (test.status === 'failed') {
        acc[category].failed++;
      }
      acc[category].successRate = ((acc[category].count - acc[category].failed) / acc[category].count * 100);
      return acc;
    }, {} as Record<string, any>);
  }

  private generateHTMLReport(data: any): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>性能测试报告</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { background-color: #f5f5f5; padding: 20px; border-radius: 5px; }
            .summary { display: flex; gap: 20px; margin: 20px 0; }
            .metric { background-color: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center; }
            .metric-value { font-size: 24px; font-weight: bold; color: #1976d2; }
            .metric-label { font-size: 14px; color: #666; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
            th { background-color: #f5f5f5; }
            .slow { color: #f44336; }
            .fast { color: #4caf50; }
            .chart { margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>📊 Wish Pool 性能测试报告</h1>
            <p>生成时间: ${data.timestamp}</p>
        </div>
        
        <div class="summary">
            <div class="metric">
                <div class="metric-value">${data.summary.totalTests}</div>
                <div class="metric-label">总测试数</div>
            </div>
            <div class="metric">
                <div class="metric-value">${data.summary.avgTestDuration.toFixed(0)}ms</div>
                <div class="metric-label">平均执行时间</div>
            </div>
            <div class="metric">
                <div class="metric-value">${data.summary.slowTests}</div>
                <div class="metric-label">慢测试数量</div>
            </div>
            <div class="metric">
                <div class="metric-value">${data.summary.failedTests}</div>
                <div class="metric-label">失败测试数</div>
            </div>
        </div>
        
        <h2>📊 按类别统计</h2>
        <table>
            <tr>
                <th>类别</th>
                <th>测试数量</th>
                <th>平均时间</th>
                <th>成功率</th>
            </tr>
            ${Object.entries(data.categories).map(([category, stats]: [string, any]) => `
                <tr>
                    <td>${category}</td>
                    <td>${stats.count}</td>
                    <td>${stats.avgDuration.toFixed(2)}ms</td>
                    <td>${stats.successRate.toFixed(1)}%</td>
                </tr>
            `).join('')}
        </table>
        
        <h2>🐌 最慢的测试</h2>
        <table>
            <tr>
                <th>测试名称</th>
                <th>执行时间</th>
                <th>状态</th>
                <th>类别</th>
            </tr>
            ${data.slowestTests.map((test: any) => `
                <tr>
                    <td>${test.testTitle}</td>
                    <td class="${test.duration > 10000 ? 'slow' : 'fast'}">${test.duration}ms</td>
                    <td>${test.status}</td>
                    <td>${test.category}</td>
                </tr>
            `).join('')}
        </table>
        
    </body>
    </html>
    `;
  }
}

export default PerformanceReporter;