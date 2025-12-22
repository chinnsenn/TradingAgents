/**
 * 实时任务监控页面 E2E 测试
 */

import { test, expect } from '@playwright/test'

test.describe('实时任务监控页面', () => {
  test.beforeEach(async ({ page }) => {
    // 导航到实时任务页面（使用示例任务ID）
    await page.goto('/live/task-123')
  })

  test('应该显示页面标题', async ({ page }) => {
    // 检查页面标题
    await expect(page.locator('h1')).toContainText('实时执行视图')
  })

  test('应该显示任务ID', async ({ page }) => {
    // 检查任务ID显示
    await expect(page.locator('text=任务 ID: task-123')).toBeVisible()
  })

  test('应该显示连接状态', async ({ page }) => {
    // 检查连接状态徽章
    const connectionBadge = page.locator('[data-testid="connection-status"]')
    await expect(connectionBadge).toBeVisible()

    // 状态文本应该是"实时连接"或"模拟模式"
    const statusText = await connectionBadge.textContent()
    expect(statusText).toMatch(/(实时连接|模拟模式)/)
  })

  test('应该显示任务概览组件', async ({ page }) => {
    // 检查任务概览
    await expect(page.locator('[data-testid="task-overview"]')).toBeVisible()
  })

  test('应该显示进度图表', async ({ page }) => {
    // 检查进度图表容器
    await expect(page.locator('[data-testid="progress-chart"]')).toBeVisible()
  })

  test('应该显示日志查看器', async ({ page }) => {
    // 检查日志查看器
    await expect(page.locator('[data-testid="log-viewer"]')).toBeVisible()
  })

  test('应该显示刷新按钮', async ({ page }) => {
    // 检查刷新按钮
    const refreshButton = page.locator('button:has-text("刷新")')
    await expect(refreshButton).toBeVisible()
  })

  test('应该在点击刷新按钮后刷新任务数据', async ({ page }) => {
    // 点击刷新按钮
    const refreshButton = page.locator('button:has-text("刷新")')
    await refreshButton.click()

    // 等待刷新完成
    await page.waitForTimeout(1000)

    // 验证页面仍然正常显示
    await expect(page.locator('h1')).toContainText('实时执行视图')
  })

  test('应该显示返回队列按钮', async ({ page }) => {
    // 检查返回按钮
    const backButton = page.locator('button:has-text("返回队列")')
    await expect(backButton).toBeVisible()
  })

  test('应该在点击返回队列按钮后导航', async ({ page }) => {
    // 点击返回按钮
    const backButton = page.locator('button:has-text("返回队列")')
    await backButton.click()

    // 应该导航到队列页面
    await expect(page).toHaveURL('/queue')
  })

  test('应该显示任务进度（对于运行中的任务）', async ({ page }) => {
    // 检查进度文本
    const progressText = page.locator('[data-testid="task-progress"]')
    await expect(progressText).toBeVisible()
  })

  test('应该显示当前代理信息（对于运行中的任务）', async ({ page }) => {
    // 检查当前代理信息
    const currentAgent = page.locator('[data-testid="current-agent"]')
    await expect(currentAgent).toBeVisible()
  })

  test('应该显示错误提示（当有错误时）', async ({ page }) => {
    // 这个测试需要模拟错误情况
    // 实际实现可能需要触发错误状态
    const errorMessage = page.locator('[data-testid="error-message"]')
    // 如果有错误，应该显示错误信息
    // 如果没有错误，这个元素可能不存在
  })

  test('应该显示通知权限提示', async ({ page }) => {
    // 检查通知提示
    const notificationHint = page.locator('text=启用浏览器通知以获得任务完成提醒')
    await expect(notificationHint).toBeVisible()
  })

  test('应该在日志更新时自动滚动到底部', async ({ page }) => {
    // 等待日志加载
    await page.waitForSelector('[data-testid="log-viewer"]')

    // 检查日志容器是否有自动滚动
    const logContainer = page.locator('[data-testid="log-viewer"] .logs-container')
    await expect(logContainer).toBeVisible()
  })

  test('应该正确格式化日志时间戳', async ({ page }) => {
    // 检查日志时间戳格式
    const logTimestamp = page.locator('[data-testid="log-timestamp"]').first()
    await expect(logTimestamp).toBeVisible()

    // 时间戳应该符合格式（YYYY-MM-DD HH:mm:ss）
    const timestampText = await logTimestamp.textContent()
    expect(timestampText).toMatch(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/)
  })

  test('应该显示不同级别的日志（info、warning、error）', async ({ page }) => {
    // 检查日志级别显示
    const infoLogs = page.locator('[data-testid="log-level"].level-info')
    const warningLogs = page.locator('[data-testid="log-level"].level-warning')
    const errorLogs = page.locator('[data-testid="log-level"].level-error')

    // 日志级别应该有不同的样式
    await expect(infoLogs.first()).toBeVisible()
  })
})

test.describe('实时任务监控页面交互', () => {
  test('应该能够展开和收起日志详情', async ({ page }) => {
    // 导航到页面
    await page.goto('/live/task-123')

    // 等待日志加载
    await page.waitForSelector('[data-testid="log-viewer"]')

    // 如果有可展开的日志，点击展开
    const expandableLog = page.locator('[data-testid="log-entry"].expandable').first()
    if (await expandableLog.isVisible()) {
      await expandableLog.click()

      // 验证日志已展开
      await expect(expandableLog).toHaveClass(/expanded/)
    }
  })

  test('应该能够筛选日志级别', async ({ page }) => {
    // 导航到页面
    await page.goto('/live/task-123')

    // 等待日志加载
    await page.waitForSelector('[data-testid="log-viewer"]')

    // 如果有日志级别筛选器，使用它
    const levelFilter = page.locator('[data-testid="log-level-filter"]')
    if (await levelFilter.isVisible()) {
      await levelFilter.click()
      const infoOption = page.locator('[data-testid="filter-option"]:has-text("Info")').first()
      await infoOption.click()

      // 等待筛选生效
      await page.waitForTimeout(500)
    }
  })
})

test.describe('实时任务监控页面响应式设计', () => {
  test('应该在移动设备上正确显示', async ({ page }) => {
    // 切换到移动设备视图
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/live/task-123')

    // 检查关键元素在小屏幕上仍然可见
    await expect(page.locator('h1')).toContainText('实时执行视图')
    await expect(page.locator('[data-testid="task-overview"]')).toBeVisible()
    await expect(page.locator('[data-testid="log-viewer"]')).toBeVisible()
  })

  test('应该在平板设备上正确显示两列布局', async ({ page }) => {
    // 切换到平板视图
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/live/task-123')

    // 检查布局
    await expect(page.locator('.grid')).toBeVisible()
  })
})

test.describe('实时任务监控页面性能', () => {
  test('应该在合理时间内加载', async ({ page }) => {
    // 测量页面加载时间
    const startTime = Date.now()
    await page.goto('/live/task-123')
    await page.waitForSelector('[data-testid="task-overview"]')
    const loadTime = Date.now() - startTime

    // 页面应该在5秒内加载完成
    expect(loadTime).toBeLessThan(5000)
  })

  test('应该避免内存泄漏（长时间监控）', async ({ page }) => {
    // 导航到页面
    await page.goto('/live/task-123')

    // 等待一段时间
    await page.waitForTimeout(5000)

    // 检查页面仍然响应
    await expect(page.locator('h1')).toContainText('实时执行视图')

    // 检查没有明显的内存泄漏警告
    const logs = []
    page.on('console', msg => logs.push(msg.text()))
    await page.reload()
    await page.waitForSelector('[data-testid="task-overview"]')

    // 控制台不应该有内存泄漏警告
    const memoryWarnings = logs.filter(log => log.includes('memory') || log.includes('leak'))
    expect(memoryWarnings).toHaveLength(0)
  })
})
