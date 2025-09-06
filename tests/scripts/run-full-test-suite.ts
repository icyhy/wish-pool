#!/usr/bin/env ts-node

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';

const execAsync = promisify(exec);

/**
 * 完整测试套件执行脚本
 * 按照指定顺序执行所有测试类别，生成综合报告
 */
class FullTestSuiteRunner {
  private testResults: any[] = [];
  private startTime: number = 0;
  private testSuites = [
    {
      name: '用户认证测试',
      pattern: 'tests/e2e/auth/*.spec.ts',
      priority: 1,
      timeout: 300000 // 5分钟
    },
    {
      name: '许愿管理测试', 
      pattern: 'tests/e2e/wishes/*.spec.ts',
      priority: 2,
      timeout: 600000 // 10分钟
    },
    {
      name: '社交互动测试',
      pattern: 'tests/e2e/social/*.spec.ts', 
      priority: 3,
      timeout: 400000 // 6.5分钟
    },
    {
      name: '数据一致性测试',
      pattern: 'tests/e2e/data-integrity/*.spec.ts',
      priority: 4,
      timeout: 500000 // 8分钟
    },
    {
      name: '导航系统测试',
      pattern: 'tests/e2e/navigation/*.spec.ts',
      priority: 5,
      timeout: 300000 // 5分钟
    },
    {
      name: '核心功能流程测试',
      pattern: 'tests/e2e/features/*.spec.ts',
      priority: 6,
      timeout: 800000 // 13分钟
    },
    {
      name: '性能测试',
      pattern: 'tests/e2e/performance/*.spec.ts',
      priority: 7,
      timeout: 1200000 // 20分钟
    }
  ];

  /**
   * 执行完整测试套件
   */
  async runFullSuite() {
    console.log('🚀 开始执行完整测试套件...');
    this.startTime = Date.now();

    try {
      // 1. 预检查
      await this.preCheck();

      // 2. 按优先级顺序执行测试套件
      for (const suite of this.testSuites) {
        await this.runTestSuite(suite);
      }

      // 3. 生成综合报告
      await this.generateComprehensiveReport();

      // 4. 执行后清理
      await this.postCleanup();

      console.log('✅ 完整测试套件执行完成！');
    } catch (error) {
      console.error('❌ 测试套件执行失败:', error);
      process.exit(1);
    }
  }

  /**
   * 执行前预检查
   */
  private async preCheck() {
    console.log('🔍 执行预检查...');

    // 检查环境变量
    const requiredEnvVars = ['DATABASE_URL', 'NEXTAUTH_SECRET'];
    for (const envVar of requiredEnvVars) {
      if (!process.env[envVar]) {
        throw new Error(`缺少必需的环境变量: ${envVar}`);
      }
    }

    // 检查应用服务是否运行
    try {
      const { stdout } = await execAsync('curl -f http://localhost:3000 || echo \"Service not running\"');
      if (stdout.includes('Service not running')) {
        console.log('⚠️  应用服务未运行，尝试启动...');
        // 这里可以添加启动应用的逻辑
      }
    } catch (error) {
      console.warn('⚠️  无法检查应用服务状态');
    }

    // 清理之前的测试结果
    await this.cleanupPreviousResults();

    console.log('✅ 预检查完成');
  }

  /**
   * 执行单个测试套件
   */
  private async runTestSuite(suite: any) {
    console.log(`\n📋 执行 ${suite.name}...`);
    const suiteStartTime = Date.now();

    try {
      // 构建Playwright命令
      const command = `npx playwright test ${suite.pattern} --timeout=${suite.timeout} --reporter=json`;
      
      console.log(`🔧 执行命令: ${command}`);
      
      const { stdout, stderr } = await execAsync(command, {
        timeout: suite.timeout + 30000 // 额外30秒缓冲时间
      });

      const suiteEndTime = Date.now();
      const suiteDuration = suiteEndTime - suiteStartTime;

      // 解析测试结果
      let results;
      try {
        results = JSON.parse(stdout);
      } catch (parseError) {
        console.warn('⚠️  无法解析测试结果JSON，使用stderr输出');
        results = { stderr, stdout };
      }

      const suiteResult = {
        name: suite.name,
        pattern: suite.pattern,
        startTime: suiteStartTime,
        endTime: suiteEndTime,
        duration: suiteDuration,
        success: !stderr.includes('failed'),
        results: results,
        stderr: stderr
      };

      this.testResults.push(suiteResult);

      if (suiteResult.success) {
        console.log(`✅ ${suite.name} 执行成功 (${suiteDuration}ms)`);
      } else {
        console.log(`❌ ${suite.name} 执行失败 (${suiteDuration}ms)`);
        console.log('错误信息:', stderr);
        
        // 根据配置决定是否继续执行
        if (process.env.FAIL_FAST === 'true') {
          throw new Error(`${suite.name} 执行失败，停止后续测试`);
        }
      }

    } catch (error) {
      console.error(`❌ ${suite.name} 执行出错:`, error);
      
      const suiteResult = {
        name: suite.name,
        pattern: suite.pattern,
        startTime: suiteStartTime,
        endTime: Date.now(),
        duration: Date.now() - suiteStartTime,
        success: false,
        error: error.message,
        results: null
      };
      
      this.testResults.push(suiteResult);

      if (process.env.FAIL_FAST === 'true') {
        throw error;
      }
    }
  }

  /**
   * 生成综合报告
   */
  private async generateComprehensiveReport() {
    console.log('\n📊 生成综合测试报告...');

    const totalDuration = Date.now() - this.startTime;
    const successfulSuites = this.testResults.filter(r => r.success).length;
    const failedSuites = this.testResults.filter(r => !r.success).length;

    const report = {
      summary: {
        timestamp: new Date().toISOString(),
        totalDuration,
        totalSuites: this.testResults.length,
        successfulSuites,
        failedSuites,
        successRate: (successfulSuites / this.testResults.length * 100).toFixed(2)
      },
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        nodeEnv: process.env.NODE_ENV
      },
      suiteResults: this.testResults,
      recommendations: this.generateRecommendations()
    };

    // 保存JSON报告
    await this.saveReport(report, 'comprehensive-test-report.json');

    // 生成HTML报告
    await this.generateHTMLReport(report);

    // 生成执行摘要
    await this.generateExecutionSummary(report);

    console.log('✅ 综合测试报告生成完成');
  }

  /**
   * 生成建议
   */
  private generateRecommendations(): string[] {
    const recommendations: string[] = [];

    const failedSuites = this.testResults.filter(r => !r.success);
    if (failedSuites.length > 0) {
      recommendations.push('存在失败的测试套件，建议检查错误日志并修复问题');
    }

    const slowSuites = this.testResults.filter(r => r.duration > 600000); // 超过10分钟
    if (slowSuites.length > 0) {
      recommendations.push('部分测试套件执行时间较长，建议优化测试性能');
    }

    const totalDuration = Date.now() - this.startTime;
    if (totalDuration > 3600000) { // 超过1小时
      recommendations.push('整体测试执行时间超过1小时，建议考虑并行执行或测试优化');
    }

    if (recommendations.length === 0) {
      recommendations.push('所有测试套件执行正常，系统状态良好');
    }

    return recommendations;
  }

  /**
   * 保存报告文件
   */
  private async saveReport(report: any, filename: string) {
    const reportDir = path.join(process.cwd(), 'test-results');
    await fs.mkdir(reportDir, { recursive: true });
    
    const filePath = path.join(reportDir, filename);
    await fs.writeFile(filePath, JSON.stringify(report, null, 2));
    
    console.log(`📄 报告已保存: ${filePath}`);
  }

  /**
   * 生成HTML报告
   */
  private async generateHTMLReport(report: any) {
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Wish Pool 综合测试报告</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
            .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .metric { background: #e3f2fd; padding: 20px; border-radius: 8px; text-align: center; }
            .metric-value { font-size: 28px; font-weight: bold; color: #1976d2; }
            .metric-label { font-size: 14px; color: #666; margin-top: 5px; }
            .suite-results { margin-bottom: 30px; }
            .suite-item { background: #f9f9f9; margin: 10px 0; padding: 15px; border-radius: 5px; border-left: 4px solid #ddd; }
            .suite-success { border-left-color: #4caf50; }
            .suite-failed { border-left-color: #f44336; }
            .suite-name { font-weight: bold; font-size: 16px; }
            .suite-duration { color: #666; font-size: 14px; }
            .recommendations { background: #fff3e0; padding: 20px; border-radius: 8px; border-left: 4px solid #ff9800; }
            .recommendations h3 { margin-top: 0; color: #ef6c00; }
            .recommendations ul { margin: 0; padding-left: 20px; }
            .timestamp { color: #666; font-size: 12px; text-align: center; margin-top: 20px; }
        </style>
    </head>
    <body>
        <div class=\"container\">
            <div class=\"header\">
                <h1>🎯 Wish Pool 综合测试报告</h1>
                <p>生成时间: ${report.summary.timestamp}</p>
            </div>
            
            <div class=\"summary\">
                <div class=\"metric\">
                    <div class=\"metric-value\">${report.summary.totalSuites}</div>
                    <div class=\"metric-label\">测试套件总数</div>
                </div>
                <div class=\"metric\">
                    <div class=\"metric-value\">${report.summary.successfulSuites}</div>
                    <div class=\"metric-label\">成功套件</div>
                </div>
                <div class=\"metric\">
                    <div class=\"metric-value\">${report.summary.failedSuites}</div>
                    <div class=\"metric-label\">失败套件</div>
                </div>
                <div class=\"metric\">
                    <div class=\"metric-value\">${report.summary.successRate}%</div>
                    <div class=\"metric-label\">成功率</div>
                </div>
                <div class=\"metric\">
                    <div class=\"metric-value\">${Math.round(report.summary.totalDuration / 1000)}s</div>
                    <div class=\"metric-label\">总执行时间</div>
                </div>
            </div>
            
            <div class=\"suite-results\">
                <h2>📋 测试套件结果</h2>
                ${report.suiteResults.map((suite: any) => `
                    <div class=\"suite-item ${suite.success ? 'suite-success' : 'suite-failed'}\">
                        <div class=\"suite-name\">${suite.success ? '✅' : '❌'} ${suite.name}</div>
                        <div class=\"suite-duration\">执行时间: ${Math.round(suite.duration / 1000)}秒</div>
                        ${suite.error ? `<div style=\"color: #f44336; margin-top: 10px;\">错误: ${suite.error}</div>` : ''}
                    </div>
                `).join('')}
            </div>
            
            <div class=\"recommendations\">
                <h3>📌 建议和改进</h3>
                <ul>
                    ${report.recommendations.map((rec: string) => `<li>${rec}</li>`).join('')}
                </ul>
            </div>
            
            <div class=\"timestamp\">
                报告生成于: ${new Date().toLocaleString()}
            </div>
        </div>
    </body>
    </html>
    `;

    await this.saveReport(htmlContent, 'comprehensive-test-report.html');
  }

  /**
   * 生成执行摘要
   */
  private async generateExecutionSummary(report: any) {
    const summary = `
# Wish Pool 测试执行摘要

## 📊 总体统计
- **执行时间**: ${new Date(report.summary.timestamp).toLocaleString()}
- **总测试套件**: ${report.summary.totalSuites}
- **成功套件**: ${report.summary.successfulSuites}
- **失败套件**: ${report.summary.failedSuites}
- **成功率**: ${report.summary.successRate}%
- **总执行时间**: ${Math.round(report.summary.totalDuration / 1000)}秒

## 📋 套件执行结果
${report.suiteResults.map((suite: any) => 
`### ${suite.success ? '✅' : '❌'} ${suite.name}
- **执行时间**: ${Math.round(suite.duration / 1000)}秒
- **状态**: ${suite.success ? '成功' : '失败'}
${suite.error ? `- **错误**: ${suite.error}` : ''}
`).join('\n')}

## 🔧 环境信息
- **Node.js版本**: ${report.environment.nodeVersion}
- **平台**: ${report.environment.platform}
- **架构**: ${report.environment.arch}
- **环境**: ${report.environment.nodeEnv}

## 📌 建议和改进
${report.recommendations.map((rec: string) => `- ${rec}`).join('\n')}

---
*报告生成时间: ${new Date().toLocaleString()}*
    `;

    await this.saveReport(summary, 'execution-summary.md');
  }

  /**
   * 清理之前的测试结果
   */
  private async cleanupPreviousResults() {
    const resultDirs = ['test-results', 'playwright-report'];
    
    for (const dir of resultDirs) {
      try {
        const dirPath = path.join(process.cwd(), dir);
        await fs.rm(dirPath, { recursive: true, force: true });
        await fs.mkdir(dirPath, { recursive: true });
      } catch (error) {
        console.warn(`⚠️  清理目录 ${dir} 时出现警告:`, error);
      }
    }
  }

  /**
   * 执行后清理
   */
  private async postCleanup() {
    console.log('🧹 执行后清理...');
    
    try {
      // 清理测试数据
      await execAsync('npx ts-node tests/utils/cleanup-test-data.ts');
      console.log('✅ 测试数据清理完成');
    } catch (error) {
      console.warn('⚠️  测试数据清理警告:', error);
    }
  }
}

// 执行测试套件
if (require.main === module) {
  const runner = new FullTestSuiteRunner();
  runner.runFullSuite().catch(error => {
    console.error('❌ 测试套件执行失败:', error);
    process.exit(1);
  });
}

export { FullTestSuiteRunner };"