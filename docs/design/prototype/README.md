# TradingAgents Web 界面高保真原型

## 概述

本目录包含 TradingAgents AI 交易分析平台的高保真 Web 界面原型，采用 **Glassmorphism（玻璃拟态）** 设计风格。

## 快速开始

直接在浏览器中打开 `index.html` 即可查看原型：

```bash
# macOS
open docs/design/prototype/index.html

# Linux
xdg-open docs/design/prototype/index.html

# Windows
start docs/design/prototype/index.html
```

或使用本地服务器：

```bash
# Python 3
python -m http.server 8080 -d docs/design/prototype

# Node.js (需要安装 http-server)
npx http-server docs/design/prototype -p 8080
```

然后访问 `http://localhost:8080`

## 页面结构

| 文件 | 页面 | 功能描述 |
|------|------|----------|
| `index.html` | 仪表板 | 启动新分析、配置参数、查看最近分析 |
| `live.html` | 实时分析 | 监控分析进度、查看实时日志、浏览报告 |
| `history.html` | 历史记录 | 浏览过往分析、筛选搜索、查看详情 |
| `settings.html` | 系统设置 | 配置 LLM、数据源、系统参数 |

## 设计特点

### Glassmorphism 风格
- 半透明玻璃卡片 (`backdrop-filter: blur()`)
- 深色渐变背景
- 透明边框与柔和阴影
- 悬停时的上浮与发光效果

### 交互效果
- 流程步骤脉冲发光动画
- 实时日志模拟输出
- 标签页平滑切换
- 模态框过渡动画
- 表单验证与反馈

### 响应式设计
- 移动端 (< 768px): 单列布局
- 平板 (768px - 1024px): 双列布局
- 桌面 (> 1024px): 三列布局

## 文件结构

```
docs/design/prototype/
├── index.html              # 仪表板（首页）
├── live.html               # 实时执行视图
├── history.html            # 历史记录
├── settings.html           # 系统设置
├── styles/
│   ├── main.css            # 全局样式、设计系统
│   └── components.css      # 业务组件样式
├── scripts/
│   ├── main.js             # 全局脚本、工具函数
│   ├── analysis-form.js    # 分析表单逻辑
│   ├── live-view.js        # 实时视图交互
│   └── history-view.js     # 历史记录交互
└── README.md               # 本文档
```

## 技术栈

- **HTML5**: 语义化标签
- **CSS3**: CSS 变量、Grid、Flexbox、动画
- **Vanilla JS**: 无框架依赖
- **Google Fonts**: Inter + JetBrains Mono

## 设计规范

详细设计规范请参阅 [`../frontend_design_spec.md`](../frontend_design_spec.md)

## 浏览器支持

- Chrome 76+
- Firefox 70+
- Safari 13+
- Edge 79+

> 注意：`backdrop-filter` 在部分旧版浏览器中可能降级显示
