/**
 * 性能监控和优化工具
 * 提供页面性能监控、Core Web Vitals 追踪等功能
 */

export interface PerformanceMetrics {
  name: string
  value: number
  rating?: 'good' | 'needs-improvement' | 'poor'
  delta?: number
  id?: string
}

export interface CoreWebVitals {
  FCP?: number // First Contentful Paint
  LCP?: number // Largest Contentful Paint
  FID?: number // First Input Delay
  CLS?: number // Cumulative Layout Shift
  TTFB?: number // Time to First Byte
}

/**
 * 记录页面性能指标
 */
export function measurePerformance(name: string): () => void {
  const startTime = performance.now()

  return () => {
    const endTime = performance.now()
    const duration = endTime - startTime

    console.log(`⏱️ ${name}: ${duration.toFixed(2)}ms`)

    // 发送到分析服务（如果有）
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'timing_complete', {
        name,
        value: Math.round(duration),
      })
    }
  }
}

/**
 * 监控 Core Web Vitals
 */
export function trackCoreWebVitals(): CoreWebVitals {
  const vitals: CoreWebVitals = {}

  if (typeof window === 'undefined') return vitals

  // 监控 FCP
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-contentful-paint') {
        vitals.FCP = entry.startTime
        console.log(`📊 FCP: ${entry.startTime.toFixed(2)}ms`)
      }
    }
  })

  observer.observe({ entryTypes: ['paint'] })

  // 监控 LCP
  const lcpObserver = new PerformanceObserver((list) => {
    const entries = list.getEntries()
    const lastEntry = entries[entries.length - 1]
    vitals.LCP = lastEntry.startTime
    console.log(`📊 LCP: ${lastEntry.startTime.toFixed(2)}ms`)
  })

  lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] })

  // 监控 FID
  const fidObserver = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      vitals.FID = entry.processingStart - entry.startTime
      console.log(`📊 FID: ${vitals.FID.toFixed(2)}ms`)
    }
  })

  fidObserver.observe({ entryTypes: ['first-input'] })

  // 监控 CLS
  let clsValue = 0
  const clsObserver = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!(entry as any).hadRecentInput) {
        clsValue += (entry as any).value
        vitals.CLS = clsValue
        console.log(`📊 CLS: ${clsValue.toFixed(4)}`)
      }
    }
  })

  clsObserver.observe({ entryTypes: ['layout-shift'] })

  return vitals
}

/**
 * 测量组件渲染性能
 */
export function measureRenderTime<T extends Record<string, any>>(
  componentName: string,
  Component: React.ComponentType<T>,
  props: T
): React.ReactElement {
  const startTime = performance.now()

  try {
    const element = React.createElement(Component, props)

    // 在组件挂载后记录渲染时间
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        const endTime = performance.now()
        const renderTime = endTime - startTime

        if (renderTime > 16) {
          console.warn(
            `⚠️ ${componentName} 渲染耗时过长: ${renderTime.toFixed(2)}ms (建议 < 16ms)`
          )
        } else {
          console.log(`✅ ${componentName} 渲染时间: ${renderTime.toFixed(2)}ms`)
        }
      })
    }

    return element
  } catch (error) {
    console.error(`❌ ${componentName} 渲染失败:`, error)
    throw error
  }
}

/**
 * 懒加载组件
 */
export function lazyLoad<T extends Record<string, any>>(
  importFunc: () => Promise<{ default: React.ComponentType<T> }>,
  fallback?: React.ComponentType
) {
  const LazyComponent = React.lazy(importFunc)

  return (props: T) => {
    return (
      <React.Suspense
        fallback={
          fallback ? React.createElement(fallback) : <div>加载中...</div>
        }
      >
        <LazyComponent {...props} />
      </React.Suspense>
    )
  }
}

/**
 * 防抖函数
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      func(...args)
    }

    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * 节流函数
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * 预加载资源
 */
export function preloadResource(href: string, as: string): void {
  if (typeof window === 'undefined') return

  const link = document.createElement('link')
  link.rel = 'preload'
  link.href = href
  link.as = as
  document.head.appendChild(link)
}

/**
 * 预获取页面
 */
export function prefetchPage(href: string): void {
  if (typeof window === 'undefined') return

  const link = document.createElement('link')
  link.rel = 'prefetch'
  link.href = href
  document.head.appendChild(link)
}

/**
 * 检查设备性能
 */
export function getDevicePerformance(): 'low' | 'medium' | 'high' {
  if (typeof window === 'undefined') return 'medium'

  const connection = (navigator as any).connection
  const deviceMemory = (navigator as any).deviceMemory
  const hardwareConcurrency = navigator.hardwareConcurrency

  let score = 0

  // 网络状况
  if (connection) {
    switch (connection.effectiveType) {
      case '4g':
        score += 3
        break
      case '3g':
        score += 2
        break
      case '2g':
        score += 1
        break
    }
  }

  // 设备内存
  if (deviceMemory) {
    if (deviceMemory >= 8) score += 3
    else if (deviceMemory >= 4) score += 2
    else score += 1
  }

  // CPU 核心数
  if (hardwareConcurrency) {
    if (hardwareConcurrency >= 8) score += 3
    else if (hardwareConcurrency >= 4) score += 2
    else score += 1
  }

  if (score >= 7) return 'high'
  if (score >= 4) return 'medium'
  return 'low'
}

// 导出 React
import React from 'react'
