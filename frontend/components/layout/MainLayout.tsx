import { Navbar } from './Navbar'

interface MainLayoutProps {
  children: React.ReactNode
}

/**
 * 主布局组件
 * 提供页面容器、导航和内容区域
 */
export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800">
      {/* 导航栏 */}
      <Navbar />

      {/* 主内容区域 */}
      <main className="pt-16">
        <div className="container py-8">
          {children}
        </div>
      </main>

      {/* 页脚 */}
      <footer className="border-t border-white/10 bg-black/20 backdrop-blur-sm mt-auto">
        <div className="container py-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-blue-600 rounded flex items-center justify-center">
                <span className="text-xs font-bold text-white">T</span>
              </div>
              <span className="text-sm text-white/60">
                © 2024 TradingAgents. 基于多智能体AI框架.
              </span>
            </div>
            <div className="flex items-center space-x-6 text-sm text-white/60">
              <a
                href="https://github.com/tradingagents"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                GitHub
              </a>
              <a
                href="/docs"
                className="hover:text-white transition-colors"
              >
                文档
              </a>
              <a
                href="/support"
                className="hover:text-white transition-colors"
              >
                支持
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
