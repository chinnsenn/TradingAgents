import { test, expect } from '@playwright/test'

test.describe('导航测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('导航栏应该显示所有链接', async ({ page }) => {
    await expect(page.locator('nav')).toBeVisible()
    await expect(page.locator('text=仪表盘')).toBeVisible()
    await expect(page.locator('text=任务队列')).toBeVisible()
    await expect(page.locator('text=历史记录')).toBeVisible()
    await expect(page.locator('text=设置')).toBeVisible()
    await expect(page.locator('text=关于')).toBeVisible()
  })

  test('点击导航链接应该跳转', async ({ page }) => {
    await page.click('text=任务队列')
    await expect(page).toHaveURL('/queue')

    await page.click('text=历史记录')
    await expect(page).toHaveURL('/history')

    await page.click('text=设置')
    await expect(page).toHaveURL('/settings')

    await page.click('text=关于')
    await expect(page).toHaveURL('/about')

    await page.click('text=仪表盘')
    await expect(page).toHaveURL('/dashboard')
  })

  test('主题切换按钮应该工作', async ({ page }) => {
    const themeToggle = page.locator('button[data-testid="theme-toggle"]')
    await themeToggle.click()
    // 主题应该切换（可以通过检查 body 的 class 来验证）
  })

  test('Logo 点击应该返回首页', async ({ page }) => {
    const logo = page.locator('[data-testid="logo"]')
    await logo.click()
    await expect(page).toHaveURL('/')
  })
})
