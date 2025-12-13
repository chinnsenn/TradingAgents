# TradingAgents Web Interface - 前端原型

这是**TradingAgents**（AI交易代理系统）的官方Web界面原型，使用纯HTML/CSS/JavaScript实现。该原型展示了完整的多智能体交易分析流程的Web可视化界面，无需任何构建工具或框架依赖。

## 🎯 项目背景

TradingAgents是一个多智能体LLM金融交易框架，通过部署专业的AI代理（基本面分析师、情感分析师、技术分析师、交易员、风险管理团队等）协同评估市场状况并制定交易决策。此Web原型提供了现代化的交互式仪表板，用于：

- 可视化配置交易代理
- 实时监控多智能体分析过程
- 查看详细分析报告
- 管理历史分析记录

> 📖 **了解更多**：关于TradingAgents框架的详细信息，请参阅[主项目README](../../README.md)或访问[项目GitHub](https://github.com/TauricResearch/TradingAgents)

## 📁 项目结构

```
docs/prototype/                 # TradingAgents 前端原型目录
├── index.html                  # 仪表板（首页）
├── live.html                   # 实时执行视图
├── history.html                # 历史记录
├── settings.html               # 系统设置
├── styles/
│   ├── main.css               # 主样式文件（设计系统、布局、通用组件）
│   └── components.css         # 组件特定样式
├── scripts/
│   ├── main.js                # 核心JavaScript（导航、日志、控制台等）
│   ├── analysis-form.js       # 分析表单逻辑
│   ├── live-view.js           # 实时视图逻辑
│   └── history-view.js        # 历史记录逻辑
├── README.md                   # 本文档 - 前端原型使用指南
└── demo-guide.md               # 详细演示指南
```

## 🔗 相关链接

- **主项目**：https://github.com/TauricResearch/TradingAgents
- **研究论文**：https://arxiv.org/abs/2412.20138
- **设计规范**：../../docs/frontend_design_spec.md
- **产品需求**：../../docs/product_requirements_document.md
- **演示指南**：./demo-guide.md

## 🎨 设计系统

### 配色方案
采用暗黑模式优先的设计风格，基于Zinc色阶：

- **背景**: `#0a0a0a` (主背景), `#18181b` (卡片背景), `#27272a` (悬停状态)
- **文本**: `#fafafa` (主要), `#a1a1aa` (次要)
- **品牌色**: `#2563eb` (蓝色-600)
- **语义色**:
  - 看涨/成功: `#10b981` (翠绿-500)
  - 看跌/错误: `#f43f5e` (玫瑰-500)
  - 中立/信息: `#60a5fa` (蓝色-400)
  - 警告: `#f59e0b` (琥珀-500)

### 字体
- **UI字体**: Inter (无衬线)
- **代码/日志字体**: JetBrains Mono (等宽)

## 🚀 快速开始

### 方法一：直接打开HTML文件
1. 进入 `docs/prototype/` 目录
2. 双击打开 `index.html` 文件
3. 在浏览器中开始使用

### 方法二：本地服务器（推荐）
```bash
# 进入项目目录
cd docs/prototype/

# 启动Python内置服务器
python -m http.server 8000

# 或使用Node.js serve
npx serve .

# 访问
open http://localhost:8000
```

## 📱 核心功能

### 1. 仪表板 (index.html)
**功能**：配置并启动新的分析任务

**特性**：
- ✅ 股票代码输入（自动大写转换）
- ✅ 日期选择器（默认今天）
- ✅ 分析师团队多选切换（市场、社交、新闻、基本面）
- ✅ 辩论强度滑块（1-3轮）
- ✅ LLM模型选择（快速思考：GPT-4o-mini，深度思考：O4-mini）
- ✅ 表单验证和实时反馈
- ✅ 一键启动分析

### 2. 实时执行视图 (live.html)
**功能**：监控分析进度，查看实时日志和报告

**特性**：
- ✅ 4阶段流程步骤器（数据收集→投资辩论→风险分析→组合决策）
  - 等待状态（灰色）
  - 进行中状态（蓝色+脉冲动画）
  - 完成状态（绿色）
  - 错误状态（红色）
- ✅ 实时日志控制台
  - 黑色背景，绿色文字（终端风格）
  - 自动滚动到底部
  - 时间戳前缀
  - 颜色编码的日志级别
- ✅ 实时报告标签页（市场、社交、新闻、基本面、辩论、结论）
  - 动态启用/禁用标签
  - Markdown风格内容展示
  - 完整报告数据

### 3. 历史记录 (history.html)
**功能**：查看过往分析结果和详细报告

**特性**：
- ✅ 分析列表表格
  - 日期、股票代码、状态徽章、决策摘要、操作按钮
  - 响应式设计
- ✅ 筛选功能
  - 按股票代码筛选
  - 按日期范围筛选
  - 一键清空筛选
- ✅ 报告详情视图
  - 复用标签页布局
  - 所有标签可访问
  - 完整的分析报告内容

### 4. 系统设置 (settings.html)
**功能**：配置系统参数和模型选项

**特性**：
- ✅ LLM模型选择（快速思考/深度思考）
- ✅ LLM API密钥环境变量配置说明
- ✅ 系统参数配置（辩论轮次、超时时间等）
- ✅ 数据源供应商配置（股票/技术指标/基本面/新闻）
- ✅ 高级设置选项（缓存、通知、自动保存）
- ✅ 设置保存/重置功能
- ✅ 连接测试和配置状态查看功能

## 🔧 技术实现

**当前页面结构**：
```
index.html    → 仪表板页面（仅此功能）
live.html     → 实时执行视图
history.html  → 历史记录页面（v2.0独立）
settings.html → 系统设置页面（v2.0独立）
```

### JavaScript架构

#### 核心类

**1. Navigation（导航系统）**
```javascript
// 页面路由和导航控制
Navigation.init()
Navigation.goToPage('live')
```

**2. LogConsole（日志控制台）**
```javascript
// 实时日志显示和滚动
const logConsole = new LogConsole('log-console')
logConsole.addLog('分析开始', 'info')
```

**3. ProcessStepper（流程步骤器）**
```javascript
// 分析进度可视化
const stepper = new ProcessStepper('process-stepper')
stepper.setActiveStep(1)
stepper.completeStep(0)
```

**4. TabSystem（标签页系统）**
```javascript
// 标签页切换和内容管理
const tabSystem = new TabSystem('report-tabs')
tabSystem.enableTab('tab-market')
tabSystem.setContent('tab-market', '<h2>报告内容</h2>')
```

**5. DataSimulator（数据模拟）**
```javascript
// 生成模拟数据用于演示
const logs = DataSimulator.generateLogs()
const report = DataSimulator.generateReport('market')
```

#### 分析表单类 (AnalysisForm)
- 表单验证
- 实时输入转换
- 团队选择管理
- 提交流程控制

#### 实时视图类 (LiveView)
- WebSocket模拟
- 步骤进度控制
- 日志流处理
- 报告内容加载

#### 历史视图类 (HistoryView)
- 列表渲染和筛选
- 详情查看
- 数据持久化（localStorage）

### CSS架构

#### 层级结构
1. **CSS变量** - 设计令牌（颜色、间距、动画）
2. **基础样式** - 重置、全局样式、排版
3. **布局组件** - 网格、容器、导航
4. **UI组件** - 按钮、表单、卡片、表格
5. **功能组件** - 步骤器、日志控制台、标签页
6. **工具类** - 间距、对齐、显示控制

#### 响应式设计
- 移动端优先（1列布局）
- 桌面端优化（2-3列布局）
- 断点：`768px`（平板）、`1024px`（桌面）

### 数据持久化

使用浏览器本地存储：

```javascript
// 分析历史
localStorage.getItem('analysisHistory')

// 系统设置
localStorage.getItem('tradingAgentsSettings')

// 当前分析（会话存储）
sessionStorage.getItem('currentAnalysis')
```

## 🎯 交互流程

### 1. 启动分析
```
用户填写表单 → 验证输入 → 模拟API调用 → 保存分析数据 → 跳转到实时视图
```

### 2. 实时监控
```
初始化进度步骤器 → 启动日志模拟 → 按时间线推进步骤 → 启用对应报告标签 → 显示完成状态
```

### 3. 查看历史
```
加载历史列表 → 应用筛选条件 → 点击查看详情 → 加载完整报告 → 返回列表或删除记录
```

## 📊 数据模型

### 分析记录
```javascript
{
  id: 'analysis_1704123456789_abc123',
  ticker: 'SPY',
  date: '2025-01-10',
  status: 'completed',
  decision: '谨慎持有',
  confidence: '72%',
  timestamp: '2025-01-10T10:30:00Z'
}
```

### 系统设置
```javascript
{
  openaiKey: 'sk-...',
  anthropicKey: 'sk-ant-...',
  maxDebateRounds: 3,
  timeoutSeconds: 300,
  defaultTicker: 'SPY',
  enableCache: true
}
```

## 🎨 动画效果

### CSS动画
- **脉冲动画** - 进度步骤的活跃状态
- **渐变过渡** - 按钮悬停、状态变化
- **淡入淡出** - 标签页切换
- **自动滚动** - 日志控制台

### JavaScript动画
- **定时器驱动** - 模拟实时数据流
- **状态转换** - 步骤完成动画
- **内容加载** - 动态报告渲染

## 🛠️ 自定义和扩展

### 添加新的报告类型
1. 在 `live.html` 添加新标签
2. 在 `main.js` 的 `generateReport()` 方法中添加新类型
3. 在 `live-view.js` 中添加对应的内容加载逻辑

### 修改颜色主题
1. 在 `main.css` 中修改 `:root` 变量
2. 更新所有相关的CSS类

### 添加新功能
1. 在对应的 `.js` 文件中添加新的类或方法
2. 在 `.html` 中添加相应的UI元素
3. 在 `.css` 中添加样式

## 📝 开发说明

### 代码风格
- 使用ES6+语法
- 采用class-based架构
- 模块化组织代码
- 清晰的命名约定

### 最佳实践
- ✅ 语义化HTML标签
- ✅ CSS变量统一管理样式
- ✅ 事件委托优化性能
- ✅ 本地存储持久化数据
- ✅ 响应式设计
- ❌ 无框架依赖
- ❌ 无构建步骤

### 浏览器兼容性
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 📈 后续开发

该原型可作为以下开发的基础：

1. **React版本** - 将组件转换为React组件
2. **Vue版本** - 将逻辑转换为Vue组件
3. **后端集成** - 连接真实的API端点
4. **WebSocket** - 实现真实的实时数据流
5. **认证系统** - 添加用户登录和权限管理
6. **数据库** - 替换localStorage为真实数据库

## 📄 许可证

本原型仅用于演示和开发参考。

## 🤝 贡献

欢迎提交问题和建议！您可以贡献：

- **核心框架**：Bug修复、性能优化、新代理类型
- **Web界面**：UI/UX增强、新可视化功能、响应式设计改进
- **文档**：教程、指南、API文档、翻译
- **研究**：新交易策略、智能体协作模式、评估指标
---

## 🔙 返回主项目

这是TradingAgents项目的前端原型部分。返回主项目：

- 📖 **主项目README**：../../README.md
- 🐙 **GitHub仓库**：https://github.com/TauricResearch/TradingAgents
- 📄 **研究论文**：https://arxiv.org/abs/2412.20138

---

**注意**：这是一个前端原型，所有数据均为模拟数据，不涉及真实的API调用或金融交易决策。
