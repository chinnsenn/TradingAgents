import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // 输出模式配置 - 使用standalone模式用于Docker部署
  output: 'standalone',

  // 启用实验性功能
  experimental: {
    optimizePackageImports: [
      '@radix-ui/react-select',
      '@radix-ui/react-slider',
      '@radix-ui/react-switch',
      '@radix-ui/react-progress',
      'lucide-react',
    ],
  },

  // 图片优化
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // 编译优化
  compiler: {
    // 移除 console.log
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // 压缩优化
  compress: true,

  // 性能配置
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },

  // 生成静态页面
  trailingSlash: true,
  poweredByHeader: false,

  // 头部配置
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ]
  },

  // 重定向配置
  async redirects() {
    return [
      {
        source: '/',
        destination: '/dashboard',
        permanent: true,
      },
    ]
  },

  // 跨域代理配置 (API Rewrites)
  async rewrites() {
    // 区分开发环境和生产环境(Docker)的默认后端地址
    const isDev = process.env.NODE_ENV === 'development';
    const defaultBackendUrl = isDev ? 'http://localhost:8000' : 'http://backend:8000';
    const backendUrl = process.env.INTERNAL_API_URL || defaultBackendUrl;

    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
