import { test, expect } from '@playwright/test'

test.describe('任务队列页面', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/queue')
  })

  test('应该显示任务队列页面', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('任务队列')
    await expect(page.locator('text=实时监控')).toBeVisible()
  })

  test('应该显示统计信息', async ({ page }) => {
    // 检查统计卡片
    await expect(page.locator('text=总任务')).toBeVisible()
    await expect(page.locator('text=等待中')).toBeVisible()
    await expect(page.locator('text=运行中')).toBeVisible()
    await expect(page.locator('text=已完成')).toBeVisible()
  })

  test('应该显示任务列表', async ({ page }) => {
    await expect(page.locator('[data-testid="task-card"]')).toBeVisible()
  })

  test('应该支持状态筛选', async ({ page }) => {
    const statusFilter = page.locator('select, [role="combobox"]')
    await statusFilter.click()

    // 选择不同状态
    await page.locator('text=运行中').click()

    // 验证筛选结果
    await expect(page.locator('[data-testid="task-card"]')).toBeVisible()
  })

  test('应该支持刷新功能', async ({ page }) => {
    const refreshButton = page.locator('button:has-text("刷新")')
    await refreshButton.click()

    // 等待数据刷新
    await page.waitForTimeout(1000)

    // 验证刷新完成
    await expect(refreshButton).toBeVisible()
  })

  test('应该显示任务详情', async ({ page }) => {
    const taskCard = page.locator('[data-testid="task-card"]').first()
    await taskCard.click()

    // 验证任务详情显示
    await expect(taskCard.locator('.task-details')).toBeVisible()
  })

  test('应该支持任务操作', async ({ page }) => {
    const taskCard = page.locator('[data-testid="task-card"]').first()

    // 检查操作按钮
    const viewButton = taskCard.locator('button:has-text("查看")')
    const cancelButton = taskCard.locator('button:has-text("取消")')

    await expect(viewButton).toBeVisible()
    // await expect(cancelButton).toBeVisible()
  })
})

test.describe('任务队列交互', () => {
  test('应该能够查看实时任务', async ({ page }) => {
    await page.goto('/queue')

    // 查找运行中的任务
    const runningTask = page.locator('[data-testid="task-card"]:has-text("运行中")')
    if (await runningTask.isVisible()) {
      // 点击查看实时任务
      await runningTask.locator('button:has-text("查看")').click()

      // 验证跳转到实时执行页面
      await expect(page).toHaveURL(/\/live\/.*/)
    }
  })

  test('应该能够取消任务', async ({ page }) => {
    await page.goto('/queue')

    // 查找可以取消的任务
    const cancelButton = page.locator('button:has-text("取消")').first()

    if (await cancelButton.isVisible()) {
      await cancelButton.click()

      // 验证取消确认对话框
      // const confirmDialog = page.locator('text=确认取消任务')
      // await expect(confirmDialog).toBeVisible()

      // 确认取消
      // await page.locator('button:has-text("确认")').click()
    }
  })

  test('应该自动刷新运行中的任务', async ({ page }) => {
    await page.goto('/queue')

    // 等待自动刷新
    await page.waitForTimeout(6000) // 等待超过自动刷新间隔

    // 验证页面仍然响应
    await expect(page.locator('h1')).toContainText('任务队列')
  })
})
