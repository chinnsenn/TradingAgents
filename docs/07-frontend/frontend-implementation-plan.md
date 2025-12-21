# TradingAgents 前端实现计划

## 项目概述
基于 UI/UX 设计描述文档和技术架构文档，实现 TradingAgents Web Interface 的前端页面。优先实现仪表盘页面，搭建完整的 shadcn/ui 组件系统。

## 技术栈确认
- **前端框架**: Next.js 16.1.0 + React 19.2.3
- **样式系统**: Tailwind CSS 4
- **UI 组件库**: shadcn/ui + Radix UI
- **类型系统**: TypeScript 5
- **图标库**: Lucide React
- **状态管理**: 暂不使用复杂状态管理（符合技术架构文档的简化原则）

## 实施阶段

### 阶段 1: 搭建 shadcn/ui 基础组件系统
**目标**: 完成基础 UI 组件库搭建和配置

#### 任务清单:
1. **安装 shadcn/ui 依赖**
   - 安装核心依赖：@radix-ui/react-slot, class-variance-authority, clsx, tailwind-merge
   - 安装主题支持：next-themes
   - 安装图标库：lucide-react
   - 安装动画插件：tailwindcss-animate

2. **初始化 shadcn/ui 配置**
   - 创建 components.json 配置文件
   - 配置路径别名：@/components, @/lib/utils, @/components/ui
   - 设置 Tailwind CSS 配置

3. **创建工具函数**
   - 创建 lib/utils.ts (cn 函数等)
   - 设置 Tailwind 类名合并

4. **安装基础 UI 组件**
   - Button (按钮组件)
   - Card (卡片组件)
   - Input (输入框组件)
   - Label (标签组件)
   - Select (选择器组件)
   - Switch (开关组件)
   - Slider (滑块组件)
   - Dialog (对话框组件)
   - Tabs (标签页组件)
   - Badge (徽章组件)
   - Progress (进度条组件)
   - Table (表格组件)
   - Separator (分隔符组件)

**关键文件**:
- `frontend/package.json` - 添加依赖
- `frontend/components.json` - shadcn 配置
- `frontend/tailwind.config.ts` - Tailwind 配置
- `frontend/lib/utils.ts` - 工具函数
- `frontend/components/ui/` - UI 组件目录

### 阶段 2: 实现全局布局和导航
**目标**: 创建可复用的布局组件和导航系统

#### 任务清单:
1. **更新根布局**
   - 移除默认的 Geist 字体（根据设计文档使用 Inter 和 JetBrains Mono）
   - 配置主题切换功能
   - 设置全局样式变量

2. **创建主导航组件**
   - 顶部导航栏 (components/layout/Navbar.tsx)
   - 玻璃拟态效果实现
   - 导航链接：仪表盘、任务队列、历史记录、设置、关于
   - 主题切换按钮
   - Logo 和用户信息

3. **创建布局组件**
   - 主布局 wrapper (components/layout/MainLayout.tsx)
   - 页面容器组件
   - 响应式布局支持

**关键文件**:
- `frontend/app/layout.tsx` - 根布局
- `frontend/components/layout/Navbar.tsx` - 导航栏
- `frontend/components/layout/MainLayout.tsx` - 主布局
- `frontend/app/globals.css` - 全局样式（更新）

### 阶段 3: 实现仪表盘页面 (Dashboard)
**目标**: 根据 UI/UX 设计文档实现完整的仪表盘页面

#### 任务清单:
1. **创建仪表盘页面结构**
   - `frontend/app/dashboard/page.tsx` - 主页面
   - 页面布局：标题区域 + 分析配置区域 + 最近分析记录

2. **实现页面标题区域**
   - 大型玻璃卡片设计
   - 主标题："TradingAgents 分析平台"
   - 副标题："让AI为您的投资决策赋能"
   - 渐变背景和阴影效果

3. **实现分析配置区域**
   - 股票代码输入框（默认 SPY，实时验证）
   - 分析日期选择器（默认今日日期，禁用未来日期）
   - 分析师团队配置（4个切换按钮：市场分析师、社交情绪分析师、新闻分析师、基本面分析师）
   - 研究深度滑块（1-5级，默认3级）
   - LLM提供商选择下拉菜单
   - 开始分析按钮（大号玻璃态按钮，渐变背景）

4. **实现最近分析记录区域**
   - 3个分析记录卡片
   - 状态徽章（成功/失败/运行中）
   - 任务队列快捷入口

5. **实现成本预估提示**
   - 玻璃态信息提示卡片
   - 货币图标和预估成本显示
   - 成本详情链接（模拟）

**关键文件**:
- `frontend/app/dashboard/page.tsx` - 仪表盘页面
- `frontend/components/dashboard/PageTitle.tsx` - 页面标题
- `frontend/components/dashboard/AnalysisConfig.tsx` - 分析配置
- `frontend/components/dashboard/RecentAnalyses.tsx` - 最近分析
- `frontend/components/dashboard/CostEstimate.tsx` - 成本预估

### 阶段 4: 实现基础样式系统
**目标**: 根据设计文档的玻璃拟态设计语言创建完整的样式系统

#### 任务清单:
1. **更新全局样式**
   - 添加玻璃拟态效果类
   - 设置颜色系统（深色/浅色主题）
   - 配置字体系统（Inter + JetBrains Mono）
   - 设置间距、阴影、动画

2. **创建设计系统组件**
   - GlassCard 组件（可复用的玻璃卡片）
   - ThemeProvider（主题提供者）
   - 状态颜色系统（成功/失败/警告/信息）

3. **实现交互动效**
   - 按钮悬停效果
   - 卡片悬停效果
   - 过渡动画
   - 脉冲动画（用于运行中状态）

**关键文件**:
- `frontend/app/globals.css` - 全局样式
- `frontend/components/ui/glass-card.tsx` - 玻璃卡片组件
- `frontend/components/providers/ThemeProvider.tsx` - 主题提供者
- `frontend/lib/styles.ts` - 样式常量

### 阶段 5: 创建 Mock 数据系统
**目标**: 为仪表盘页面提供模拟数据，展示真实效果

#### 任务清单:
1. **创建类型定义**
   - `frontend/types/analysis.ts` - 分析任务类型
   - `frontend/types/config.ts` - 配置类型
   - `frontend/types/llm.ts` - LLM 提供商类型

2. **创建 Mock 数据**
   - `frontend/lib/mock/analyses.ts` - 分析记录模拟数据
   - `frontend/lib/mock/llm-providers.ts` - LLM 提供商模拟数据
   - `frontend/lib/mock/cost-estimates.ts` - 成本预估模拟数据

3. **创建数据获取 Hook**
   - `frontend/hooks/useRecentAnalyses.ts` - 获取最近分析的 Hook
   - `frontend/hooks/useLLMProviders.ts` - 获取 LLM 提供商的 Hook

**关键文件**:
- `frontend/types/` - 类型定义目录
- `frontend/lib/mock/` - 模拟数据目录
- `frontend/hooks/` - 自定义 Hooks 目录

## 优先级排序

### 立即执行 (Phase 1-2)
1. 安装 shadcn/ui 依赖
2. 初始化 shadcn/ui 配置
3. 创建基础 UI 组件
4. 实现全局布局和导航

### 接下来执行 (Phase 3-5)
5. 实现仪表盘页面
6. 完善样式系统
7. 创建 Mock 数据

## 设计约束

### 视觉设计
- **设计语言**: 玻璃拟态 (Glassmorphism)
- **默认主题**: 深色模式
- **字体**: Inter (UI), JetBrains Mono (代码和数据)
- **颜色**: 品牌蓝色 (#2563eb) + 语义颜色系统

### 交互设计
- **动画**: 平滑过渡，0.2-0.5秒
- **悬停效果**: 玻璃卡片上移2px + 阴影增强
- **按钮**: 点击缩放反馈 (0.95倍)
- **加载状态**: 旋转加载图标 + 文字

### 响应式设计
- **移动端**: < 768px (单列布局，汉堡菜单)
- **平板**: 768px - 1024px (双列布局)
- **桌面**: > 1024px (完整布局)

## 成功标准

### 功能完整性
- [ ] shadcn/ui 组件库正确安装和配置
- [ ] 全局导航和布局正常工作
- [ ] 仪表盘页面所有元素正确显示
- [ ] 表单组件可以正常交互
- [ ] 主题切换功能正常

### 视觉质量
- [ ] 玻璃拟态效果正确实现
- [ ] 颜色和字体符合设计规范
- [ ] 交互动效流畅自然
- [ ] 响应式布局在各设备正常显示

### 代码质量
- [ ] TypeScript 类型检查通过
- [ ] ESLint 检查无错误
- [ ] 组件结构清晰，可维护
- [ ] 代码注释完整（使用中文）

## 后续扩展

### 后续阶段 (Phase 6+)
- 任务队列页面
- 实时执行视图
- 历史记录页面
- 设置页面
- 关于页面

### 潜在增强
- 集成 TanStack Query 进行状态管理
- 添加表单验证 (React Hook Form + Zod)
- 集成 WebSocket (为后续实时功能做准备)
- 添加 E2E 测试 (Playwright)

## 总结

本计划优先实现仪表盘页面，搭建完整的前端基础组件系统。通过 shadcn/ui 提供的现代化组件和 Tailwind CSS 的灵活样式系统，可以快速实现设计文档中的玻璃拟态设计风格。重点关注代码的可维护性和可扩展性，为后续功能开发奠定坚实基础。
