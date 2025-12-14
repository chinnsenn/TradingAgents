# 设计文档

本目录包含 TradingAgents Web Interface 的界面设计和用户体验相关文档。

## 📋 文档列表

| 文档名 | 描述 | 目标读者 |
|--------|------|----------|
| [frontend_design_spec.md](./frontend_design_spec.md) | 前端设计规范和 UI 组件定义 | UI/UX 设计师、前端开发、产品经理 |
| [prototype/](./prototype/) | Web 界面原型设计 | 产品经理、设计师、开发团队 |

## 🎯 文档职责

### 前端设计规范
- **UI 组件设计**
  - 组件库规范
  - 设计系统
  - 样式指南
- **交互设计**
  - 用户流程
  - 交互模式
  - 动效规范
- **视觉规范**
  - 颜色系统
  - 字体规范
  - 图标系统
  - 间距系统

### 原型设计
- **页面原型**
  - [首页原型](./prototype/index.html) - 仪表盘和配置界面
  - [实时执行原型](./prototype/live.html) - 实时监控和分析进度
  - [历史记录原型](./prototype/history.html) - 历史任务查看和管理
  - [系统设置原型](./prototype/settings.html) - 系统配置和参数管理
- **交互原型**
  - 完整的用户流程演示
  - 真实的交互效果
  - 响应式设计预览

## 🎨 设计系统

### 技术栈
- **HTML5 + CSS3** - 原型实现
- **Tailwind CSS v4** - 样式框架
- **shadcn/ui** - UI 组件库
- **Lucide** - 图标库

### 设计原则
- ✅ **简洁性**：界面简洁，聚焦核心功能
- ✅ **一致性**：统一的设计语言和交互模式
- ✅ **可访问性**：遵循 WCAG 2.1 AA 标准
- ✅ **响应式**：适配桌面、平板和手机设备
- ✅ **可用性**：降低学习成本，提升操作效率

## 📱 原型说明

### 首页原型 (index.html)
**功能**：
- 股票分析配置表单
- 分析师团队选择
- 研究深度设置
- 一键启动分析

**特点**：
- 清晰的视觉层次
- 直观的表单设计
- 显著的 CTA 按钮

### 实时执行原型 (live.html)
**功能**：
- 5 阶段进度追踪
- 实时日志控制台
- 动态报告预览

**特点**：
- 实时的视觉反馈
- 类似终端的日志界面
- 分标签页的报告展示

### 历史记录原型 (history.html)
**功能**：
- 历史任务列表
- 筛选和搜索
- 详情查看

**特点**：
- 表格化数据展示
- 便捷的筛选功能
- 详情模态框

### 系统设置原型 (settings.html)
**功能**：
- API 密钥管理
- 系统参数配置
- 保存和重置

**特点**：
- 安全的关键输入
- 清晰的分组布局
- 实时验证反馈

## 📐 设计规范

### 颜色系统
```css
/* 主色调 */
--primary-50: #eff6ff;
--primary-100: #dbeafe;
--primary-500: #3b82f6;
--primary-600: #2563eb;
--primary-700: #1d4ed8;

/* 辅助色 */
--success: #10b981;
--warning: #f59e0b;
--error: #ef4444;
--info: #3b82f6;

/* 中性色 */
--gray-50: #f9fafb;
--gray-100: #f3f4f6;
--gray-500: #6b7280;
--gray-900: #111827;
```

### 字体系统
```css
/* 字体家族 */
--font-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;

/* 字体大小 */
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */

/* 字重 */
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;
```

### 间距系统
```css
/* 间距变量 */
--space-1: 0.25rem;   /* 4px */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px */
```

### 圆角系统
```css
/* 圆角变量 */
--radius-sm: 0.125rem;   /* 2px */
--radius-md: 0.375rem;   /* 6px */
--radius-lg: 0.5rem;     /* 8px */
--radius-xl: 0.75rem;    /* 12px */
--radius-full: 9999px;
```

## 🔧 技术实现

### 组件使用
```html
<!-- 按钮组件 -->
<button class="btn btn-primary">
  开始分析
</button>

<!-- 输入框组件 -->
<input type="text" class="input" placeholder="输入股票代码" />

<!-- 卡片组件 -->
<div class="card">
  <div class="card-header">标题</div>
  <div class="card-body">内容</div>
</div>
```

### 响应式断点
```css
/* 移动设备 */
@media (min-width: 320px) { /* ... */ }

/* 平板设备 */
@media (min-width: 768px) { /* ... */ }

/* 桌面设备 */
@media (min-width: 1024px) { /* ... */ }

/* 大屏设备 */
@media (min-width: 1280px) { /* ... */ }
```

## 📖 使用指南

### 设计师
- 参考设计规范创建新组件
- 使用原型验证设计想法
- 保持与开发团队的沟通

### 前端开发
- 参考原型实现界面
- 遵循设计规范编写样式
- 确保响应式设计实现

### 产品经理
- 使用原型进行需求演示
- 收集用户反馈
- 验证产品流程

### 测试工程师
- 参考原型编写测试用例
- 验证 UI/UX 符合性
- 检查响应式设计

## 🔄 更新频率

- 设计需求变更时更新
- 新增页面时添加原型
- 设计规范优化后更新
- 用户反馈后迭代更新

## 📅 设计迭代

### v1.0 - 初始设计
- ✅ 基础组件库
- ✅ 4 个核心页面原型
- ✅ 响应式设计
- ✅ 基本交互规范

### v1.1 - 优化版（计划中）
- [ ] 暗色模式支持
- [ ] 高级动效
- [ ] 组件库扩展
- [ ] 无障碍优化

## 📊 设计文件清单

```
design/
├── README.md                          # 本文档
├── frontend_design_spec.md            # 前端设计规范
└── prototype/                         # 原型文件夹
    ├── README.md                      # 原型说明
    ├── index.html                     # 首页原型
    ├── live.html                      # 实时执行原型
    ├── history.html                   # 历史记录原型
    ├── settings.html                  # 系统设置原型
    ├── scripts/                       # JavaScript 脚本
    │   └── main.js
    └── styles/                        # 样式文件
        └── main.css
```

## 🔗 相关资源

- **Tailwind CSS**：https://tailwindcss.com/
- **shadcn/ui**：https://ui.shadcn.com/
- **Lucide Icons**：https://lucide.dev/
- **Figma 设计文件**：[待提供]
- **设计系统文档**：[待提供]

---

**维护者**：设计团队
**最后更新**：2024-12-14