# TradingAgents Web Interface

## 📋 项目概述

本项目是TradingAgents交易分析平台的Web界面实现，采用现代化的Glassmorphism设计风格，提供直观的交易分析和AI驱动的股票研究功能。

## 🎨 设计特点

### Glassmorphism 风格
- **透明玻璃质感**: 半透明背景 + 背景模糊 + 透明边框
- **深度层次感**: 多层阴影和渐变效果
- **悬浮交互**: 悬停时卡片上移和发光效果
- **平滑过渡**: 0.3秒动画过渡效果

### 主题系统
- **深色模式**: 默认主题，深色渐变背景
- **浅色模式**: 可切换的浅色主题（点击导航栏 🌙/☀️ 按钮）
- **系统跟随**: 自动检测系统偏好设置

### 响应式设计
- **桌面端** (>1024px): 双列布局，充分并排显示
- **平板端** (768-1024px): 自适应布局，部分堆叠
- **移动端** (<768px): 单列布局，垂直堆叠

## 🚀 快速开始

### 方式一：standalone HTML页面（推荐快速预览）

直接在浏览器中打开 `dashboard.html` 文件：

```bash
# macOS
open dashboard.html

# Linux
xdg-open dashboard.html

# Windows
start dashboard.html
```

### 方式二：本地服务器

```bash
# 使用Python启动HTTP服务器
python -m http.server 8000

# 然后访问 http://localhost:8000/dashboard.html
```

### 方式三：Next.js开发服务器

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 访问 http://localhost:3000
```

## 📁 项目结构

```
frontend/
├── app/                    # Next.js App Router
│   ├── page.tsx           # 主页面
│   ├── layout.tsx         # 布局组件
│   └── globals.css        # 全局样式
├── dashboard.html         # standalone仪表板页面 ⭐
├── public/                # 静态资源
└── package.json           # 项目配置
```

## ✨ 仪表板功能

### 1. 分析配置
- **股票代码输入**: 自动转换为大写，实时验证
- **分析日期选择**: 下拉日历，默认今天
- **分析师团队**: 4个可切换按钮（市场/社交/新闻/基本面）
- **研究深度**: 滑块控制1-5级，实时显示
- **LLM提供商**: 5种选择，显示成本估算

### 2. 最近分析网格
- 6个分析任务卡片
- 实时状态显示：✓完成 / ●运行中 / ✗失败
- 响应式网格布局

### 3. 快捷统计
- 本月分析次数
- 成功率
- 平均耗时
- 总节省成本

### 4. 交互功能
- 主题切换（深色/浅色）
- 表单验证
- 加载状态指示
- 悬停动画效果

## 🎯 核心组件

### 玻璃态卡片
```css
.glass-card {
    background: var(--glass-bg);
    backdrop-filter: blur(10px);
    border: 1px solid var(--glass-border);
    box-shadow: 0 8px 32px var(--glass-shadow);
}
```

### 状态徽章系统
- ✓ **完成**: 绿色背景
- ● **运行中**: 蓝色背景 + 脉冲动画
- ✗ **失败**: 红色背景

### 按钮系统
- **Primary**: 渐变蓝色（主要操作）
- 悬停时向上移动2px + 发光效果

## 📱 响应式断点

| 设备类型 | 屏幕宽度 | 布局特点 |
|----------|----------|----------|
| 桌面 | >1024px | 双列布局，网格显示 |
| 平板 | 768-1024px | 单列布局，自适应 |
| 手机 | <768px | 单列堆叠，简化导航 |

## 🎨 配色方案

### 深色模式（默认）
- **背景**: `linear-gradient(135deg, #000, #0a0a0a, #1a1a1a)`
- **玻璃层**: `rgba(24, 24, 27, 0.85)`
- **主文本**: `#fafafa`
- **品牌色**: `#2563eb`

### 浅色模式
- **背景**: `linear-gradient(135deg, #f8fafc, #e2e8f0, #cbd5e1)`
- **玻璃层**: `rgba(255, 255, 255, 0.85)`
- **主文本**: `#0f172a`
- **品牌色**: 保持不变

## 🔧 技术栈

- **HTML5**: 语义化标签
- **CSS3**:
  - CSS变量（自定义属性）
  - Flexbox & Grid 布局
  - `backdrop-filter` 模糊效果
  - CSS动画和过渡
- **JavaScript (ES6+)**:
  - 主题切换
  - 表单交互
  - 本地存储
- **Next.js 14**: React框架
- **TypeScript**: 类型安全

## 🌟 浏览器支持

| 浏览器 | 版本 | 支持情况 |
|--------|------|----------|
| Chrome/Edge | 88+ | ✅ 完全支持 |
| Firefox | 103+ | ✅ 完全支持 |
| Safari | 15+ | ✅ 完全支持 |

> **注意**: 不支持 `backdrop-filter` 的浏览器会使用更高不透明度的背景作为降级方案。

## 📝 开发指南

### CSS变量系统
所有样式都通过CSS自定义属性定义，便于主题切换：

```css
:root {
    --glass-bg: rgba(24, 24, 27, 0.85);
    --text-primary: #fafafa;
    --brand-primary: #2563eb;
}

[data-theme="light"] {
    --glass-bg: rgba(255, 255, 255, 0.85);
    --text-primary: #0f172a;
}
```

### 主题切换实现
```javascript
function toggleTheme() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');

    if (currentTheme === 'light') {
        html.removeAttribute('data-theme');
    } else {
        html.setAttribute('data-theme', 'light');
    }

    // 保存到本地存储
    localStorage.setItem('theme', currentTheme === 'light' ? 'dark' : 'light');
}
```

## 🚀 未来计划

- [ ] 集成WebSocket实时数据更新
- [ ] 添加更多图表组件（K线图、趋势图）
- [ ] 实现完整的用户认证系统
- [ ] 支持多语言国际化
- [ ] 添加PWA支持（离线使用）
- [ ] 单元测试和E2E测试

## 📄 相关文档

- [ASCII布局设计](../04-design/ascii-layouts.md)
- [前端设计规范](../04-design/frontend_design_spec.md)
- [产品需求文档](../prd.md)

## 🤝 贡献

欢迎提交Issue和Pull Request来改进项目！

## 📜 许可证

MIT License

---

**创建日期**: 2025-12-21
**版本**: v1.0
**设计风格**: Glassmorphism + 响应式设计
