# TradingAgents 前端界面

基于 Next.js + shadcn/ui 构建的现代化股票分析平台前端界面。

## 技术栈

- **框架**: Next.js 16.1.0 + React 19.2.3
- **样式**: Tailwind CSS 4 (玻璃拟态设计)
- **UI 组件**: shadcn/ui + Radix UI
- **类型系统**: TypeScript 5
- **图标**: Lucide React
- **主题**: next-themes (深色模式优先)
- **字体**: Inter (UI) + JetBrains Mono (代码)

## 项目结构

```
frontend/
├── app/                      # Next.js App Router 页面
│   ├── layout.tsx           # 根布局
│   ├── page.tsx             # 首页
│   ├── globals.css          # 全局样式
│   └── dashboard/           # 仪表盘页面
│       └── page.tsx
├── components/              # React 组件
│   ├── ui/                  # shadcn/ui 基础组件
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── select.tsx
│   │   ├── switch.tsx
│   │   ├── slider.tsx
│   │   ├── badge.tsx
│   │   └── progress.tsx
│   ├── layout/              # 布局组件
│   │   ├── Navbar.tsx
│   │   └── MainLayout.tsx
│   └── dashboard/           # 仪表盘组件
│       ├── PageTitle.tsx
│       ├── AnalysisConfig.tsx
│       └── RecentAnalyses.tsx
├── lib/                     # 工具函数
│   └── utils.ts
├── types/                   # TypeScript 类型定义
│   ├── analysis.ts
│   └── config.ts
├── components.json          # shadcn/ui 配置
└── package.json
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 http://localhost:3000

### 构建生产版本

```bash
npm run build
npm start
```

### 代码检查

```bash
npm run lint
```

## 设计系统

### 玻璃拟态 (Glassmorphism)

采用现代玻璃拟态设计语言，实现以下效果：

- **半透明背景**: `backdrop-blur-md` + 白色 10% 透明度
- **透明边框**: 白色 20% 透明度边框
- **悬停效果**: 背景透明度提升至 20%，元素上移 2px
- **阴影**: 多层阴影增强立体感

### 颜色系统

- **主色**: 蓝色 `#2563eb` (rgb(37, 99, 235))
- **成功**: 绿色 `#22c55e`
- **警告**: 橙色 `#f97316`
- **错误**: 红色 `#ef4444`
- **信息**: 蓝色 `#3b82f6`

### 字体系统

- **UI 字体**: Inter - 用于界面文本
- **代码字体**: JetBrains Mono - 用于股票代码、数据等

## 核心功能

### 1. 仪表盘页面 (`/dashboard`)

#### 页面标题区域
- 大型玻璃卡片设计
- 渐变背景和发光效果
- 系统状态指示器

#### 分析配置区域
- 股票代码输入（实时验证）
- 分析日期选择（禁用未来日期）
- 分析师团队配置（4个切换按钮）
- 研究深度滑块（1-5级）
- LLM提供商选择
- 成本预估显示

#### 最近分析记录区域
- 3个分析记录卡片
- 状态徽章（成功/失败/运行中）
- 任务队列快捷入口

### 2. 导航系统

#### 主导航栏
- 玻璃拟态半透明背景
- 品牌 Logo + 名称
- 导航链接：仪表盘、任务队列、历史记录、设置、关于
- 主题切换按钮（月亮/太阳图标）
- 用户信息区域

#### 响应式设计
- 移动端：汉堡菜单
- 平板端：双列布局
- 桌面端：完整布局

## 开发指南

### 使用 shadcn/ui 组件

项目已配置 shadcn/ui，所有组件位于 `components/ui/` 目录：

```tsx
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/card'

export function MyComponent() {
  return (
    <GlassCard variant="hover" className="p-6">
      <Button variant="glass" size="lg">
        开始分析
      </Button>
    </GlassCard>
  )
}
```

### 自定义样式

使用 Tailwind CSS 和自定义 CSS 变量：

```tsx
<div className="glass-card hover:glow-blue">
  <h2 className="text-2xl font-bold gradient-text">
    TradingAgents
  </h2>
</div>
```

### 工具函数

使用 `lib/utils.ts` 中的工具函数：

```tsx
import { cn, formatDate, validateTicker } from '@/lib/utils'

function validateInput(ticker: string) {
  if (!validateTicker(ticker)) {
    return '无效的股票代码格式'
  }
  return null
}
```

## 主题系统

### 深色模式（默认）

- 背景：深灰到更深灰渐变
- 玻璃效果：深色半透明
- 文字：白色主，浅灰次

### 浅色模式

- 背景：浅灰到浅蓝灰渐变
- 玻璃效果：浅色半透明
- 文字：深蓝灰主，中蓝灰次

### 主题切换

使用 `next-themes` 实现：

```tsx
import { useTheme } from 'next-themes'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <Button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      切换主题
    </Button>
  )
}
```

## 动画效果

### 预定义动画

- **页面转场**: `animate-in fade-in duration-300`
- **卡片悬停**: `hover:-translate-y-1 hover:shadow-xl`
- **按钮点击**: `active:scale-95 transition-transform duration-100`
- **脉冲动画**: `pulse-blue` (2秒循环，蓝色发光)

### 自定义动画

在 `globals.css` 中定义：

```css
@keyframes pulse-blue {
  0%, 100% {
    opacity: 1;
    box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.7);
  }
  50% {
    opacity: 0.8;
    box-shadow: 0 0 0 10px rgba(37, 99, 235, 0);
  }
}
```

## 最佳实践

### 1. 组件设计

- 遵循单一职责原则
- 使用 TypeScript 类型定义
- 合理使用 props 和状态管理
- 优先使用组合而非继承

### 2. 样式管理

- 使用 Tailwind CSS 工具类
- 自定义样式放在 `globals.css`
- 避免内联样式
- 利用 CSS 变量管理主题

### 3. 性能优化

- 使用 Next.js Image 组件优化图片
- 代码分割按需加载
- 使用 React.memo 优化渲染
- 合理使用 useMemo 和 useCallback

### 4. 可访问性

- 添加适当的 ARIA 标签
- 确保键盘导航支持
- 保持足够的颜色对比度
- 提供替代文本

## 部署

### Docker 部署

```bash
# 构建镜像
docker build -t tradingagents-frontend .

# 运行容器
docker run -p 3000:3000 tradingagents-frontend
```

### Vercel 部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 部署
vercel
```

## 贡献指南

1. Fork 项目
2. 创建特性分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 许可证

MIT License

## 联系方式

- 项目主页: https://github.com/tradingagents
- 文档: https://docs.tradingagents.com
- 反馈: https://github.com/tradingagents/issues
