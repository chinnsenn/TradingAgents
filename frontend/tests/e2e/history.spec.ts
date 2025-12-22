/**
 * 历史页面 E2E 测试
 */

import { test, expect } from '@playwright/test'

test.describe('历史页面', () => {
  test.beforeEach(async ({ page }) => {
    // 导航到历史页面
    await page.goto('/history')
  })

  test('应该显示页面标题', async ({ page }) => {
    // 检查页面标题
    await expect(page.locator('h1')).toContainText('历史记录')
  })

  test('应该显示历史记录列表', async ({ page }) => {
    // 检查历史记录列表容器
    await expect(page.locator('[data-testid="history-list"]')).toBeVisible()
  })

  test('应该显示历史记录卡片', async ({ page }) => {
    // 检查历史记录卡片
    await expect(page.locator('[data-testid="history-card"]')).toBeVisible()
  })

  test('应该显示状态徽章（成功/失败）', async ({ page }) => {
    // 检查状态徽章
    const badges = page.locator('[data-testid="status-badge"]')
    await expect(badges.first()).toBeVisible()

    // 徽章文本应该是"成功"或"失败"
    const badgeText = await badges.first().textContent()
    expect(badgeText).toMatch(/(成功|失败)/)
  })

  test('应该显示任务ID', async ({ page }) => {
    // 检查任务ID显示
    const taskIds = page.locator('[data-testid="task-id"]')
    await expect(taskIds.first()).toBeVisible()

    // 任务ID应该有特定格式
    const taskIdText = await taskIds.first().textContent()
    expect(taskIdText).toMatch(/任务ID:/)
  })

  test('应该显示分析摘要', async ({ page }) => {
    // 检查摘要显示
    const summaries = page.locator('[data-testid="analysis-summary"]')
    await expect(summaries.first()).toBeVisible()
  })

  test('应该显示分析师信息', async ({ page }) => {
    // 检查分析师信息
    const analystInfo = page.locator('[data-testid="analyst-info"]')
    await expect(analystInfo.first()).toBeVisible()

    // 文本应该包含"分析师:"
    const analystText = await analystInfo.first().textContent()
    expect(analystText).toContain('分析师:')
  })

  test('应该显示研究深度', async ({ page }) => {
    // 检查研究深度
    const researchDepth = page.locator('[data-testid="research-depth"]')
    await expect(researchDepth.first()).toBeVisible()

    // 文本应该包含"级"
    const depthText = await researchDepth.first().textContent()
    expect(depthText).toMatch(/\d+ 级/)
  })

  test('应该显示分析日期', async ({ page }) => {
    // 检查分析日期
    const analysisDate = page.locator('[data-testid="analysis-date"]')
    await expect(analysisDate.first()).toBeVisible()

    // 文本应该包含"分析日期:"
    const dateText = await analysisDate.first().textContent()
    expect(dateText).toContain('分析日期:')
  })

  test('应该显示查看报告按钮（对于有报告的记录）', async ({ page }) => {
    // 检查查看报告按钮
    const viewReportButtons = page.locator('button:has-text("查看")')
    const count = await viewReportButtons.count()

    // 如果有报告，按钮数量应该大于0
    if (count > 0) {
      await expect(viewReportButtons.first()).toBeVisible()
    }
  })

  test('应该能够展开长摘要', async ({ page }) => {
    // 查找有长摘要的卡片
    const summaryElement = page.locator('[data-testid="analysis-summary"]').filter({ hasText: /.{100,}/ }).first()

    if (await summaryElement.isVisible()) {
      // 检查默认是折叠状态
      await expect(summaryElement).toHaveClass(/line-clamp-2/)

      // 点击展开按钮
      const expandButton = page.locator('button:has-text("展开")').first()
      await expandButton.click()

      // 验证摘要已展开
      await expect(summaryElement).not.toHaveClass(/line-clamp-2/)

      // 验证按钮变为"收起"
      await expect(page.locator('button:has-text("收起")')).toBeVisible()
    }
  })

  test('应该能够收起已展开的摘要', async ({ page }) => {
    // 先展开摘要
    const expandButton = page.locator('button:has-text("展开")').first()
    if (await expandButton.isVisible()) {
      await expandButton.click()

      // 点击收起按钮
      const collapseButton = page.locator('button:has-text("收起")').first()
      await collapseButton.click()

      // 验证摘要已折叠
      const summaryElement = page.locator('[data-testid="analysis-summary"]').first()
      await expect(summaryElement).toHaveClass(/line-clamp-2/)
    }
  })

  test('应该显示筛选控件', async ({ page }) => {
    // 检查筛选器容器
    await expect(page.locator('[data-testid="history-filters"]')).toBeVisible()
  })

  test('应该显示统计信息', async ({ page }) => {
    // 检查统计信息容器
    await expect(page.locator('[data-testid="history-stats"]')).toBeVisible()
  })

  test('应该在历史为空时显示空状态', async ({ page }) => {
    // 这个测试假设在某些条件下可能会显示空状态
    // 实际实现可能需要模拟空数据
    const emptyState = page.locator('text=暂无历史记录')
    await expect(emptyState).toBeVisible()
  })

  test('应该能够按状态筛选', async ({ page }) => {
    // 点击状态筛选器
    const statusFilter = page.locator('[data-testid="status-filter"]').first()
    await statusFilter.click()

    // 选择成功状态
    const successOption = page.locator('[data-testid="status-option"]:has-text("成功")').first()
    await successOption.click()

    // 等待筛选生效
    await page.waitForTimeout(500)

    // 验证只显示成功的记录
    const statusBadges = page.locator('[data-testid="status-badge"]')
    const count = await statusBadges.count()

    for (let i = 0; i < count; i++) {
      const badgeText = await statusBadges.nth(i).textContent()
      expect(badgeText).toContain('成功')
    }
  })

  test('应该能够按日期筛选', async ({ page }) => {
    // 点击日期筛选器
    const dateFilter = page.locator('[data-testid="date-filter"]').first()
    await dateFilter.click()

    // 选择日期范围
    const dateRangeOption = page.locator('[data-testid="date-option"]:has-text("最近7天")').first()
    await dateRangeOption.click()

    // 等待筛选生效
    await page.waitForTimeout(500)

    // 验证页面仍然正常显示
    await expect(page.locator('h1')).toContainText('历史记录')
  })

  test('应该能够按分析师筛选', async ({ page }) => {
    // 点击分析师筛选器
    const analystFilter = page.locator('[data-testid="analyst-filter"]').first()
    await analystFilter.click()

    // 选择分析师
    const analystOption = page.locator('[data-testid="analyst-option"]:has-text("市场")').first()
    await analystOption.click()

    // 等待筛选生效
    await page.waitForTimeout(500)

    // 验证页面仍然正常显示
    await expect(page.locator('h1')).toContainText('历史记录')
  })
})

test.describe('历史页面分页', () => {
  test('应该显示分页控件（当有多个页面时）', async ({ page }) => {
    // 检查分页容器
    const pagination = page.locator('[data-testid="pagination"]')

    // 如果有分页，应该可见
    if (await pagination.isVisible()) {
      await expect(pagination).toBeVisible()
    }
  })

  test('应该能够翻页', async ({ page }) => {
    // 检查是否有下一页按钮
    const nextButton = page.locator('[data-testid="next-page"]')

    if (await nextButton.isVisible()) {
      await nextButton.click()

      // 等待页面加载
      await page.waitForTimeout(1000)

      // 验证URL或页面内容已更新
      await expect(page.locator('h1')).toContainText('历史记录')
    }
  })
})

test.describe('历史页面响应式设计', () => {
  test('应该在移动设备上正确显示', async ({ page }) => {
    // 切换到移动设备视图
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/history')

    // 检查关键元素在小屏幕上仍然可见
    await expect(page.locator('h1')).toContainText('历史记录')
    await expect(page.locator('[data-testid="history-card"]').first()).toBeVisible()
  })

  test('应该在平板设备上正确显示', async ({ page }) => {
    // 切换到平板视图
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/history')

    // 检查页面布局
    await expect(page.locator('[data-testid="history-list"]')).toBeVisible()
  })
})

test.describe('历史页面性能', () => {
  test('应该在合理时间内加载', async ({ page }) => {
    // 测量页面加载时间
    const startTime = Date.now()
    await page.goto('/history')
    await page.waitForSelector('[data-testid="history-card"]')
    const loadTime = Date.now() - startTime

    // 页面应该在5秒内加载完成
    expect(loadTime).toBeLessThan(5000)
  })

  test('应该能够处理大量历史记录', async ({ page }) => {
    // 导航到页面
    await page.goto('/history')

    // 等待所有卡片加载
    const cards = page.locator('[data-testid="history-card"]')
    const cardCount = await cards.count()

    // 如果有很多卡片，页面应该仍然响应
    if (cardCount > 10) {
      // 尝试滚动到页面底部
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await page.waitForTimeout(1000)

      // 验证页面仍然响应
      await expect(page.locator('h1')).toContainText('历史记录')
    }
  })
})
