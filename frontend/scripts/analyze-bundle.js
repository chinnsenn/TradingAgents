#!/usr/bin/env node

/**
 * Bundle 分析脚本
 * 用于分析 Next.js 应用的 bundle 大小和组成
 */

/* eslint-disable @typescript-eslint/no-require-imports */
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
/* eslint-enable @typescript-eslint/no-require-imports */

console.log('🔍 开始分析 Bundle 大小...\n')

// 创建分析目录
const analyzeDir = path.join(__dirname, '../.next/analyze')
if (!fs.existsSync(analyzeDir)) {
  fs.mkdirSync(analyzeDir, { recursive: true })
}

try {
  // 1. 构建应用
  console.log('📦 构建应用...')
  execSync('npm run build', { stdio: 'inherit' })

  // 2. 分析静态文件
  console.log('\n📊 分析静态资源...')
  const staticDir = path.join(__dirname, '../.next/static')
  const chunksDir = path.join(staticDir, 'chunks')

  if (fs.existsSync(chunksDir)) {
    const chunks = fs.readdirSync(chunksDir)
    const chunkSizes = chunks.map(file => {
      const filePath = path.join(chunksDir, file)
      const stats = fs.statSync(filePath)
      return {
        name: file,
        size: stats.size,
        sizeKB: (stats.size / 1024).toFixed(2),
      }
    })

    // 按大小排序
    chunkSizes.sort((a, b) => b.size - a.size)

    console.log('\n📁 Chunk 文件分析 (前10个):')
    console.log('='.repeat(80))
    console.log(`${'文件'.padEnd(40)} | ${'大小 (KB)'.padEnd(15)} | ${'大小 (字节)'}`)
    console.log('-'.repeat(80))

    chunkSizes.slice(0, 10).forEach(chunk => {
      console.log(
        `${chunk.name.substring(0, 37).padEnd(40)} | ${chunk.sizeKB.padEnd(15)} | ${chunk.size.toString().padEnd(15)}`
      )
    })

    // 统计总大小
    const totalSize = chunkSizes.reduce((sum, chunk) => sum + chunk.size, 0)
    console.log('-'.repeat(80))
    console.log(
      `${'总计'.padEnd(40)} | ${(totalSize / 1024).toFixed(2).padEnd(15)} | ${totalSize}`
    )

    // 保存分析结果
    const analysisResult = {
      timestamp: new Date().toISOString(),
      totalChunks: chunks.length,
      totalSize,
      totalSizeKB: (totalSize / 1024).toFixed(2),
      largestChunks: chunkSizes.slice(0, 10),
    }

    fs.writeFileSync(
      path.join(analyzeDir, 'bundle-analysis.json'),
      JSON.stringify(analysisResult, null, 2)
    )

    console.log('\n✅ 分析结果已保存到 .next/analyze/bundle-analysis.json')
  }

  // 3. 分析页面
  console.log('\n📄 分析页面...')
  const pagesDir = path.join(__dirname, '../.next/server/pages')
  if (fs.existsSync(pagesDir)) {
    const pages = fs.readdirSync(pagesDir, { recursive: true })
    const pageSizes = pages
      .filter(file => file.endsWith('.js'))
      .map(file => {
        const filePath = path.join(pagesDir, file)
        const stats = fs.statSync(filePath)
        return {
          page: file,
          size: stats.size,
          sizeKB: (stats.size / 1024).toFixed(2),
        }
      })

    pageSizes.sort((a, b) => b.size - a.size)

    console.log('\n📁 页面文件分析:')
    console.log('='.repeat(80))
    console.log(`${'页面'.padEnd(50)} | ${'大小 (KB)'.padEnd(15)} | ${'大小 (字节)'}`)
    console.log('-'.repeat(80))

    pageSizes.forEach(page => {
      console.log(
        `${page.page.substring(0, 47).padEnd(50)} | ${page.sizeKB.padEnd(15)} | ${page.size.toString().padEnd(15)}`
      )
    })
  }

  // 4. 性能建议
  console.log('\n💡 性能优化建议:')
  console.log('='.repeat(80))
  console.log('1. 使用动态导入 (dynamic imports) 分割代码')
  console.log('2. 启用 Tree Shaking 移除未使用的代码')
  console.log('3. 使用 Next.js Image 组件优化图片')
  console.log('4. 启用 Next.js 压缩和优化')
  console.log('5. 使用 CDN 加速静态资源')
  console.log('6. 定期清理未使用的依赖')
  console.log('7. 使用 Webpack Bundle Analyzer 进行详细分析')

  console.log('\n🎉 Bundle 分析完成!')

} catch (error) {
  console.error('❌ 分析失败:', error.message)
  process.exit(1)
}
