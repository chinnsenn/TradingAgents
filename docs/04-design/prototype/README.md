# TradingAgents 前端原型

基于 Glassmorphism 设计风格的 TradingAgents Web 界面静态原型，展示 AI 驱动的投资分析平台的完整用户体验。

## 🎨 设计规范

### Glassmorphism 设计语言

本原型采用 **Glassmorphism（玻璃拟态）** 设计风格，融合透明感、景深效果与金融数据的严谨性，打造专业且充满未来感的用户体验。

#### 核心视觉元素

- **透明背景**: 使用 `rgba(24, 24, 27, 0.85)` 营造玻璃质感
- **背景模糊**: `backdrop-filter: blur(10px)` 创造景深效果
- **透明边框**: `rgba(255, 255, 255, 0.1)` 模拟玻璃边缘
- **多层阴影**: 渐变阴影营造悬浮感
- **平滑动画**: 0.3s cubic-bezier 缓动过渡

#### 配色方案

| 用途 | 颜色 | 使用场景 |
|------|------|----------|
| 品牌主色 | `#2563eb` | 主要操作、链接、焦点 |
| 成功色 | `#10b981` | 成功状态、上涨趋势 |
| 错误色 | `#f43f5e` | 错误提示、下跌趋势 |
| 警告色 | `#f59e0b` | 警告信息、风险提示 |
| 主要文本 | `#fafafa` | 标题、重要内容 |
| 次要文本 | `#a1a1aa` | 正文、描述文字 |
| 三级文本 | `#71717a` | 辅助信息 |

## 📁 项目结构

```
docs/04-design/prototype/
├── index.html                      # 仪表板（入口页）
├── live.html                       # 实时执行视图
├── history.html                    # 历史记录
├── settings.html                   # 系统设置
├── test_components.html            # 组件测试页面
├── assets/
│   ├── css/
│   │   └── main.css               # 全局样式 + Glassmorphism 组件
│   ├── js/
│   │   ├── main.js                # 全局逻辑（路由、状态管理、工具函数）
│   │   ├── dashboard.js           # 仪表板交互逻辑
│   │   ├── live.js                # 实时视图逻辑
│   │   ├── history.js             # 历史记录逻辑
│   │   └── settings.js            # 设置页面逻辑
│   └── data/
│       ├── mock-api.js            # 模拟 API 数据和函数
│       └── mock-websocket.js      # 模拟 WebSocket 实时更新
└── README.md                       # 项目说明文档
```

## 🚀 快速开始

### 运行原型

1. **直接打开**: 用浏览器打开 `index.html` 即可运行（无需服务器）

2. **本地服务器**（推荐）:
   ```bash
   # 使用 Python
   python -m http.server 8000

   # 使用 Node.js
   npx serve .

   # 使用 PHP
   php -S localhost:8000
   ```

3. 访问 `http://localhost:8000`

### 页面导航

- **Dashboard** (`index.html`): 启动新分析的入口页面
- **Live View** (`live.html`): 实时监控分析进度
- **History** (`history.html`): 查看历史分析记录
- **Settings** (`settings.html`): 系统配置和 LLM 设置
- **Test Components** (`test_components.html`): 组件样式测试页面

## 🎯 功能特性

### 1. 仪表板 (Dashboard)

**功能**:
- 配置分析参数（股票代码、日期、分析师团队、研究深度、LLM 提供商）
- 表单验证与实时反馈
- 最近分析任务展示
- 一键启动新分析

**交互**:
- 股票代码自动转大写
- 研究深度滑块实时显示值
- 表单提交后自动跳转到实时视图

### 2. 实时执行视图 (Live View)

**功能**:
- 5 阶段流程步骤器展示
- 12 个智能体状态监控
- 实时日志控制台
- 6 个报告标签页（市场、情绪、新闻、基本面、投资计划、最终决策）
- 整体进度条显示
- 任务队列管理（多任务横向滚动展示）
- 任务切换与状态跟踪

**特色**:
- 模拟 WebSocket 实时更新
- 脉冲动画表示活跃状态
- 颜色编码的日志级别
- 自动滚动日志控制台
- 暂停/停止分析控制按钮

### 3. 历史记录 (History)

**功能**:
- 筛选器（股票代码、日期范围、状态）
- 历史任务表格展示
- 分页导航
- 报告详情模态框
- 任务详情模态框（配置信息、执行时间、错误信息等）
- 报告内容查看与复制
- 导出 CSV 功能

**交互**:
- 点击行查看详情
- 标签页切换查看不同报告
- 筛选条件实时应用
- 下载完整报告

### 4. 系统设置 (Settings)

**功能**:
- 4 个标签分组（LLM 配置、API 密钥、系统设置、高级）
- LLM 提供商与模型选择
- API 密钥管理（掩码显示）
- 连接测试功能
- 设置导入/导出

**配置项**:
- 默认 LLM 提供商和模型
- 研究深度默认值
- 主题和语言
- 预算限制和超时设置

### 5. 组件测试 (Test Components)

**功能**:
- 排版系统测试（H1-H3、段落、链接）
- 按钮变体展示（Primary/Secondary/Success/Danger/尺寸变体）
- 表单元素测试（输入框/选择器/文本域/复选框/单选按钮）
- 范围滑块测试（带数值实时显示）
- 状态徽章展示（Pending/Running/Completed/Error）
- 表格数据展示测试
- 步骤器状态演示
- 日志控制台模拟
- 标签页切换交互
- 加载动画效果

**用途**:
- 开发时验证组件样式一致性
- 测试 Glassmorphism 效果在不同元素上的表现
- 快速检查响应式布局

## 🔧 技术实现

### 技术栈

- **HTML5**: 语义化标记
- **CSS3**:
  - CSS 自定义属性（变量）
  - Flexbox & Grid 布局
  - 动画与过渡效果
  - 响应式设计
- **JavaScript (ES6+)**:
  - 模块化代码组织
  - Promise/async-await 异步处理
  - 事件驱动架构
  - 本地存储（localStorage）

### 关键组件

#### 1. 玻璃态卡片 (`.glass-card`)

```css
.glass-card {
  background: rgba(24, 24, 27, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.glass-card:hover {
  background: rgba(39, 39, 42, 0.6);
  transform: translateY(-2px);
}
```

#### 2. 状态指示器

- **Pending**: 灰色半透明
- **Running**: 蓝色发光 + 脉冲动画
- **Completed**: 绿色边框 + ✓ 勾选
- **Error**: 红色边框

#### 3. 模拟 WebSocket

```javascript
class MockWebSocket {
  // 模拟 5 个分析阶段
  // 每阶段 3-8 秒
  // 实时发送进度、日志、报告更新
  // 支持事件类型: PROGRESS, LOG, REPORT, COMPLETE, ERROR, HEARTBEAT
}
```

### JavaScript 模块说明

| 文件 | 功能 | 核心类/函数 |
|------|------|-------------|
| `main.js` | 全局逻辑 | `AppState`(状态管理)、`Router`(路由)、`ThemeManager`(主题)、Toast/Modal 工具函数 |
| `dashboard.js` | 仪表盘 | 表单提交处理、最近分析加载、卡片渲染 |
| `live.js` | 实时视图 | WebSocket 连接、进度更新、日志管理、任务队列 |
| `history.js` | 历史记录 | 过滤/分页/排序、报告模态框、CSV 导出 |
| `settings.js` | 系统设置 | 配置加载/保存、API 密钥管理、连接测试 |

### 响应式设计

- **移动端** (< 480px): 紧凑布局，标题字号缩小
- **小屏** (480px - 768px): 单列布局
- **平板** (768px - 1024px): 双列布局
- **桌面** (1024px - 1200px): 三列布局，队列侧边抽屉
- **大屏** (> 1200px): 完整布局，队列容器宽度限制

### 模拟数据

#### 分析任务模型

```javascript
{
  task_id: "task_12345",
  ticker: "AAPL",
  date: "2025-12-15",
  status: "success",
  analysts: ["market", "social", "news", "fundamentals"],
  research_depth: 3,
  llm_provider: "openai",
  reports: {
    market_report: "...",
    sentiment_report: "...",
    investment_plan: "...",
    final_trade_decision: "..."
  }
}
```

## 📱 浏览器支持

- ✅ Chrome (推荐)
- ✅ Safari
- ✅ Firefox
- ✅ Edge

**注意**: `backdrop-filter` 在部分旧版浏览器中可能不支持，会自动回退到半透明背景。

## 🎮 使用指南

### 启动新分析

1. 在仪表板页面填写分析表单
2. 选择股票代码（如 `AAPL`、`SPY`）
3. 设置日期（默认今天）
4. 选择分析师团队（至少一项）
5. 调整研究深度（1-5）
6. 选择 LLM 提供商
7. 点击"开始分析"按钮
8. 自动跳转到实时视图

### 监控实时分析

1. 观察左侧流程步骤器的进度
2. 查看智能体状态列表
3. 在右侧标签页查看报告内容
4. 底部日志控制台显示详细过程
5. 可随时暂停或停止分析

### 查看历史记录

1. 点击导航栏"History"
2. 使用筛选器查找特定任务
3. 点击"查看报告"查看完整内容
4. 支持复制报告内容

### 配置系统设置

1. 点击导航栏"Settings"
2. 在 LLM 配置标签设置默认模型
3. 在 API 密钥标签配置密钥
4. 测试连接确保配置正确
5. 点击"保存设置"应用更改

## 🎨 设计亮点

### 1. 玻璃拟态效果

- 半透明背景营造层次感
- 模糊效果增强深度
- 微妙的边框和阴影

### 2. 状态动画

- 脉冲动画表示活跃状态
- 平滑过渡增强流畅感
- 悬停效果提升交互性

### 3. 颜色语义化

- 绿色 = 成功/上涨
- 红色 = 错误/下跌
- 蓝色 = 信息/进行中
- 黄色 = 警告/注意

### 4. 字体层级

- **Inter**: UI 界面文本
- **JetBrains Mono**: 代码、日志、数据

## 🔄 开发流程

### 添加新页面

1. 创建 `new-page.html`
2. 复制现有页面结构
3. 创建 `assets/js/new-page.js`
4. 在 `main.js` 中添加路由

### 修改样式

1. 编辑 `assets/css/main.css`
2. 使用 CSS 自定义属性保持一致性
3. 测试响应式布局

### 添加新功能

1. 在对应页面的 JS 文件中添加逻辑
2. 使用 `AppState` 管理全局状态
3. 调用 `showToast()` 显示反馈

## 📝 开发笔记

### 代码组织

- **CSS**: 按组件分组，使用 BEM 命名规范
- **JavaScript**: 按页面分组，使用模块模式
- **数据**: 集中在 `mock-api.js` 统一管理

### 性能优化

- 图片懒加载
- 事件委托减少监听器
- 防抖/节流处理高频事件
- 虚拟滚动处理大量数据

### 可访问性

- 语义化 HTML 标签
- ARIA 标签支持
- 键盘导航支持
- 颜色对比度符合 WCAG 标准

## 🎯 后续扩展

### 功能增强

- [ ] 数据可视化图表（Chart.js）
- [ ] PWA 支持（离线缓存）
- [ ] 主题切换（暗色/亮色）
- [ ] 多语言国际化（i18n）
- [ ] 键盘快捷键支持

### 技术升级

- [ ] 迁移到 React + TypeScript
- [ ] 使用 Vite 构建工具
- [ ] 集成 Tailwind CSS
- [ ] 添加单元测试（Jest）
- [ ] E2E 测试（Playwright）

## 📄 许可证

本原型仅用于设计和开发参考。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request 来改进这个原型。

## 📞 联系方式

如有问题或建议，请联系开发团队。

---

**注意**: 这是一个静态原型，所有数据均为模拟数据。在实际项目中需要连接真实的后端 API。
