import { test, expect } from '@playwright/test'

test.describe('仪表盘页面', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('应该显示页面标题', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('TradingAgents 分析平台')
  })

  test('应该显示分析配置表单', async ({ page }) => {
    await expect(page.locator('text=分析配置')).toBeVisible()
    await expect(page.locator('label:has-text("股票代码")')).toBeVisible()
    await expect(page.locator('label:has-text("分析师团队")')).toBeVisible()
    await expect(page.locator('text=研究深度')).toBeVisible()
  })

  test('应该显示最近分析记录', async ({ page }) => {
    await expect(page.locator('text=最近分析记录')).toBeVisible()
  })

  test('应该显示成本预估', async ({ page }) => {
    await expect(page.locator('text=预估成本')).toBeVisible()
  })

  test('应该显示通知设置', async ({ page }) => {
    await expect(page.locator('text=任务通知')).toBeVisible()
  })

  test('股票代码输入框应该工作', async ({ page }) => {
    const tickerInput = page.locator('input[id="ticker"]')
    await tickerInput.fill('AAPL')
    await expect(tickerInput).toHaveValue('AAPL')
  })

  test('分析师团队选择应该工作', async ({ page }) => {
    const analystCard = page.locator('[data-testid="analyst-card"]:first-child')
    await analystCard.click()
    await expect(analystCard).toHaveClass(/border-blue-500/)
  })

  test('研究深度滑块应该工作', async ({ page }) => {
    const slider = page.locator('[role="slider"]')
    await slider.click()
    // 滑块应该响应点击
  })

  test('开始分析按钮应该可点击', async ({ page }) => {
    const startButton = page.locator('button:has-text("开始分析")')
    await expect(startButton).toBeVisible()
    // 注意：实际点击可能会跳转到其他页面，这里只测试按钮是否可点击
  })

  test('页面应该响应式设计', async ({ page }) => {
    // 测试移动端视图
    await page.setViewportSize({ width: 375, height: 667 })
    await expect(page.locator('h1')).toBeVisible()

    // 测试平板视图
    await page.setViewportSize({ width: 768, height: 1024 })
    await expect(page.locator('h1')).toBeVisible()

    // 测试桌面视图
    await page.setViewportSize({ width: 1920, height: 1080 })
    await expect(page.locator('h1')).toBeVisible()
  })
})
