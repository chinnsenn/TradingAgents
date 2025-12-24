import { Navbar } from "./Navbar";

interface MainLayoutProps {
  children: React.ReactNode;
}

/**
 * 主布局组件
 * 提供页面容器、导航和内容区域
 */
export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-[var(--gradient-bg)]">
      {/* 导航栏 */}
      <Navbar />

      {/* 主内容区域 */}
      <main className="pt-16">
        <div className="container py-8">{children}</div>
      </main>
    </div>
  );
}
