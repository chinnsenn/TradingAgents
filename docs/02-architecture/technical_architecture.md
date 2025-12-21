# 技术架构设计文档

## 1. 架构概述

TradingAgents Web Interface 采用前后端分离的微服务架构，通过 WebSocket 实现实时双向通信，结合分布式任务队列处理长时间运行的分析任务。

### 1.1 核心设计原则

- **前后端分离**：独立部署，独立扩展
- **事件驱动**：基于 WebSocket 的实时事件推送
- **任务解耦**：使用 Celery 实现后台异步任务处理
- **无状态优先**：前端无状态设计，后端状态存储在 Redis
- **容器化部署**：Docker + Docker Compose 一键部署

### 1.2 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    前端 (Next.js + TypeScript)                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Dashboard │  │  Live View │  │  History │  │  Settings │    │
│  │  (SSG)   │  │ (SSR+CSR)│  │ (SSR)    │  │  (CSR)   │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│           │           │           │           │             │
│           └───────────┼───────────┼───────────┘             │
│                       │           │                         │
│                   WebSocket (实时双向通信)                       │
│                   (native WebSocket)              │
└───────────────────────┼───────────┼─────────────────────────┘
                        │           │
            ┌───────────┘           └────────────┐
            │                                   │
┌───────────▼───────────┐     ┌────────────────▼──────────┐
│     后端 (FastAPI)     │     │     Celery Worker      │
│  ┌─────────────────┐  │     │  ┌─────────────────┐   │
│  │   REST API      │  │     │  │  AnalysisTask   │   │
│  └─────────────────┘  │     │  └─────────────────┘   │
│  ┌─────────────────┐  │     │  ┌─────────────────┐   │
│  │ WebSocket Manager│  │     │  │  TradingAgents  │   │
│  └─────────────────┘  │     │  └─────────────────┘   │
│  ┌─────────────────┐  │     │                        │
│  │ Task Manager    │  │     │                        │
│  └─────────────────┘  │     │                        │
└───────────┬───────────┘     └────────────┬───────────┘
            │                               │
            └───────────┬───────────────────┘
                        │
            ┌───────────▼───────────┐
            │      Redis            │
            │  ┌─────────────────┐  │
            │  │  消息代理 (Broker)  │  │
            │  └─────────────────┘  │
            │  ┌─────────────────┐  │
            │  │  结果后端 (Result) │  │
            │  └─────────────────┘  │
            │  ┌─────────────────┐  │
            │  │  缓存 (Cache)     │  │
            │  └─────────────────┘  │
            └────────────────────────┘
                        │
            ┌───────────▼───────────┐
            │  tradingagents 框架    │
            │  (不修改源代码)         │
            └────────────────────────┘
```

## 2. 技术栈

### 2.1 后端技术栈

| 组件 | 技术选择 | 版本要求 | 用途 |
|------|----------|----------|------|
| Web 框架 | FastAPI | >= 0.115.13 | RESTful API 和 WebSocket |
| 异步运行时 | Uvicorn | 最新版 | ASGI 服务器 |
| 任务队列 | Celery | >= 5.3.0 | 分布式任务处理 |
| 消息代理 | Redis | >= 7.0 | Celery 消息代理和结果后端 |
| HTTP 客户端 | httpx | 最新版 | 与 tradingagents 交互 |
| 数据序列化 | Pydantic | 最新版 | 数据验证和序列化 |
| 环境管理 | python-dotenv | 最新版 | 环境变量管理 |

### 2.2 前端技术栈

| 组件 | 技术选择 | 版本要求 | 用途 |
|------|----------|----------|------|
| 核心框架 | Next.js | >= 16.1.0 | 全栈 React 框架 (SSR/SSG/ISR) |
| 前端框架 | React | >= 19.2.0 | UI 框架 |
| 语言 | TypeScript | >= 5.9.2 | 类型安全 |
| 样式框架 | Tailwind CSS | >= 4.0.0 | 原子化 CSS |
| UI 组件库 | shadcn/ui + Radix UI | 最新版 | 无样式组件库 + 原子化样式 |
| 状态管理 | TanStack Query | >= 5.17.0 | 服务端状态 + 本地缓存 |
| 表单处理 | React Hook Form | >= 7.49.0 | 高性能表单库 |
| 表单验证 | Zod | >= 3.22.0 | TypeScript 优先的验证库 |
| 路由 | Next.js App Router | 内置 | 文件系统路由 |
| HTTP 客户端 | native fetch | 内置 | API 调用（使用 TanStack Query 内置） |
| WebSocket | native WebSocket | 内置 | 实时通信 |
| 图标库 | Lucide React | >= 0.312.0 | 现代化图标 |
| Markdown 渲染 | react-markdown | 最新版 | 报告渲染 |
| 工具函数 | clsx + tailwind-merge | 最新版 | className 合并 |
| E2E 测试 | Playwright | >= 1.41.0 | 端到端测试 |
| 代码规范 | ESLint + Prettier | 最新版 | 代码质量和格式化 |

### 2.3 部署技术栈

| 组件 | 技术选择 | 用途 |
|------|----------|------|
| 容器化 | Docker | 应用程序容器化 |
| 编排 | Docker Compose | 多容器应用编排 |
| 反向代理 | Nginx | 生产环境负载均衡 |
| 进程管理 | Supervisor | 多进程管理 (容器内) |

## 3. 系统组件设计

### 3.1 后端组件

#### 3.1.1 FastAPI 应用 (`backend/main.py`)

**职责**：
- 提供 RESTful API 接口
- 处理 HTTP 请求和响应
- 管理 WebSocket 连接
- 协调 Celery 任务

**核心接口**：
- `POST /api/v1/analysis/start` - 启动分析任务
  - 请求体：`{ ticker: string, date: string, analysts: string[], research_depth: int }`
  - `ticker`：股票代码（如 "AAPL"）
  - `date`：分析日期（格式 YYYY-MM-DD）
  - `analysts`：分析师团队数组（可选值："market", "social", "news", "fundamentals"）
  - `research_depth`：研究深度 1-5，默认 3
- `POST /api/v1/analysis/stop/{task_id}` - 停止分析任务
- `GET /api/v1/analysis/{task_id}` - 获取任务状态
- `GET /api/v1/history` - 获取历史记录（支持筛选参数：ticker, date_from, date_to, status, page, limit）
- `GET /api/v1/history/{task_id}` - 获取历史详情
- `GET /api/v1/config` - 获取系统配置
- `PUT /api/v1/config` - 更新系统配置
- `GET /api/v1/llm/providers` - 获取所有LLM提供商和模型列表
- `PUT /api/v1/config/llm` - 更新LLM配置
- `POST /api/v1/config/api-keys` - 配置LLM提供商API密钥
- `POST /api/v1/config/llm/test` - 测试LLM连接
- `WebSocket /api/v1/ws/analysis/{task_id}` - 实时通信

**历史记录响应结构**：

```typescript
// GET /api/v1/history 列表响应
interface HistoryListResponse {
  items: HistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

interface HistoryItem {
  task_id: string;
  ticker: string;
  date: string;                    // 分析日期 YYYY-MM-DD
  created_at: string;              // 任务创建时间 ISO 8601
  status: "running" | "success" | "failed";
  summary: string;                 // 最终决策摘要（来自 final_trade_decision）
  analysts: string[];              // 使用的分析师团队
  research_depth: number;
}

// GET /api/v1/history/{task_id} 详情响应
interface HistoryDetailResponse {
  task_id: string;
  ticker: string;
  date: string;
  created_at: string;
  status: "running" | "success" | "failed";
  config: {
    analysts: string[];
    research_depth: number;
  };
  reports: {
    market_report?: string;
    sentiment_report?: string;
    news_report?: string;
    fundamentals_report?: string;
    investment_plan?: string;
    trader_investment_plan?: string;
    final_trade_decision?: string;
  };
  summary: string;
}
```

#### 3.1.2 Celery 应用 (`backend/celery_app.py`)

**职责**：
- 分布式任务队列管理
- 任务调度和分发
- 任务状态持久化
- 错误处理和重试

**配置**：
```python
broker_url = 'redis://redis:6379/0'
result_backend = 'redis://redis:6379/0'
task_serializer = 'json'
result_serializer = 'json'
accept_content = ['json']
timezone = 'UTC'
enable_utc = True
```

#### 3.1.3 分析任务 (`backend/tasks.py`)

**核心任务**：`analyze_stock()`

**职责**：
- 封装 TradingAgents 分析流程
- 拦截和广播实时事件
- 管理任务生命周期
- 持久化分析结果

**实现策略**：
```python
def analyze_stock(ticker: str, date: str, analysts: list[str], config: dict):
    """
    不使用 TradingAgentsGraph.propagate() (阻塞调用)
    手动实例化并使用 stream 模式

    analysts: 分析师团队列表，可选值 ["market", "social", "news", "fundamentals"]
    """
    # 第一个参数为分析师列表，参考 cli/main.py 实现
    ta = TradingAgentsGraph(analysts, config=config)
    state = ta.propagator.create_initial_state(ticker, date)
    args = ta.propagator.get_graph_args()

    # 使用 stream 获取生成器
    for chunk in ta.graph.stream(state, **args):
        # 拦截 chunk 中的 messages
        # 提取代理名称、工具调用、思考内容
        # 广播到 WebSocket
        broadcast_event(task_id, chunk)

    # 保存结果到文件
    save_result(task_id, final_state)
```

**进度阶段与 chunk key 映射**（参考 `cli/main.py:879-1074`）：

| 阶段 | chunk key | 对应 Agent |
|------|-----------|------------|
| 分析师团队 | `market_report` | Market Analyst |
| | `sentiment_report` | Social Analyst |
| | `news_report` | News Analyst |
| | `fundamentals_report` | Fundamentals Analyst |
| 研究团队 | `investment_debate_state.bull_history` | Bull Researcher |
| | `investment_debate_state.bear_history` | Bear Researcher |
| | `investment_debate_state.judge_decision` | Research Manager |
| 交易团队 | `trader_investment_plan` | Trader |
| 风控管理 | `risk_debate_state.current_risky_response` | Risky Analyst |
| | `risk_debate_state.current_safe_response` | Safe Analyst |
| | `risk_debate_state.current_neutral_response` | Neutral Analyst |
| 组合管理 | `risk_debate_state.judge_decision` | Portfolio Manager |

**阶段判断伪代码**：
```python
for chunk in ta.graph.stream(state, **args):
    if "market_report" in chunk or "sentiment_report" in chunk or \
       "news_report" in chunk or "fundamentals_report" in chunk:
        current_stage = "analyst_team"
    elif "investment_debate_state" in chunk:
        current_stage = "research_team"
    elif "trader_investment_plan" in chunk:
        current_stage = "trading_team"
    elif "risk_debate_state" in chunk:
        risk_state = chunk["risk_debate_state"]
        if "judge_decision" in risk_state:
            current_stage = "portfolio_management"
        else:
            current_stage = "risk_management"
```

#### 3.1.4 WebSocket 管理器 (`backend/websocket_manager.py`)

**职责**：
- 管理 WebSocket 连接池
- 广播事件到特定任务的所有客户端
- 处理连接生命周期
- 异常处理和重连

**关键方法**：
- `connect(task_id, websocket)` - 建立连接
- `disconnect(task_id, websocket)` - 断开连接
- `broadcast(task_id, message)` - 广播消息
- `send_to_user(user_id, message)` - 发送消息给特定用户

**WebSocket 消息契约**：

| 消息类型 | 触发时机 | 关键字段 | 前端响应 |
|---------|---------|---------|---------|
| progress | 阶段切换 | stage, progress, current_agent, agent_status | 更新进度条和步骤器 |
| log | Agent 思考/调用 | level, agent, content, tool_call | 追加日志控制台 |
| report | 报告生成 | section, content, is_partial | 更新报告标签页 |
| complete | 分析完成 | final_decision, summary | 显示完成状态 |
| error | 异常发生 | code, message, recoverable | 显示错误提示 |

**消息结构**：
- 所有消息必须包含：timestamp (ISO 8601), task_id
- 消息类型：progress, log, report, complete, error
- 进度范围：0.0 - 1.0
- 阶段状态：analyst_team, research_team, trading_team, risk_management, portfolio_management

**实现要求**：
- 前端应实现消息幂等处理
- 断线重连后应请求增量同步
- 日志流应支持颜色编码和自动滚动

#### 3.1.5 分析管理器 (`backend/analysis_manager.py`)

**职责**：
- 任务状态查询
- 任务控制 (启动/停止)
- 结果管理
- 配置管理

### 3.2 前端组件

#### 3.2.1 页面组件架构 (Next.js App Router)

**目录结构分层**：

| 层级 | 目录 | 职责 | 渲染模式 |
|-----|------|------|---------|
| 路由层 | app/ | Next.js App Router 页面路由 | SSG/SSR/CSR |
| 页面组 | (main)/ | 共享布局路由组 | - |
| 页面组件 | {page}/page.tsx | 页面入口组件 | 根据业务需求 |
| API 路由 | app/api/ | 可选的 API 路由 | Serverless |
| 样式层 | globals.css | 全局样式 | - |
| 布局层 | layout.tsx | 页面布局 | - |

**核心页面**：
- `/dashboard` - 仪表盘（SSG）
- `/live/{taskId}` - 实时执行视图（SSR+CSR）
- `/history` - 历史记录（SSR）
- `/settings` - 系统设置（CSR）

**路由设计约束**：
- 路由组 `(main)` 用于组织代码和共享布局，不影响 URL 路径
- 动态路由 `[taskId]` 用于匹配任意任务 ID
- 页面级别代码分割，按需加载
- 支持嵌套布局和并行路由

#### 3.2.2 组件分层架构

**组件层次结构**：

| 层级 | 目录 | 职责 | 组件数量 |
|-----|------|------|---------|
| 基础层 | components/ui/ | shadcn/ui 原子组件 | 10-15 |
| 布局层 | components/layout/ | 页面框架与导航 | 4-6 |
| 业务层 | components/dashboard/ | 仪表盘业务组件 | 5-6 |
| 业务层 | components/live/ | 实时视图业务组件 | 7-8 |
| 业务层 | components/history/ | 历史记录业务组件 | 5-6 |
| 业务层 | components/settings/ | 设置页面业务组件 | 5-6 |

**设计约束**：
- 组件遵循单一职责原则
- 基础层禁止包含业务逻辑
- 业务层组件通过 props 接收数据
- 跨层通信使用明确的数据流

#### 3.2.3 服务层架构

**服务分层设计**：

| 层级 | 目录 | 职责 | 关键技术 |
|-----|------|------|---------|
| API 层 | lib/api/ | HTTP 客户端、数据获取 | TanStack Query |
| 实时层 | lib/websocket/ | WebSocket 连接管理 | 原生 WebSocket |
| 工具层 | lib/utils/ | 通用工具函数 | 纯函数 |
| 配置层 | lib/config/ | 系统配置管理 | 环境变量 |
| Hooks 层 | hooks/ | 自定义 React Hooks | React Hooks |
| 类型层 | types/ | TypeScript 类型定义 | TypeScript |

**状态管理设计**：

| 状态类型 | 管理方案 | 更新机制 |
|---------|---------|---------|
| 服务端状态 | TanStack Query | 缓存 + 失效 + 重新获取 |
| 表单状态 | React Hook Form | 受控表单 + 验证 |
| 组件状态 | useState/useReducer | 本地状态提升 |
| 实时状态 | WebSocket Hook | 事件驱动更新 |

#### 3.2.4 状态管理架构设计

**设计原则**：采用简化状态管理策略，仅使用 TanStack Query 作为统一状态管理方案，避免多状态管理库的冗余和复杂度。

**核心决策**：
- 使用 React Hook Form 处理表单状态，React 内置 useState 处理组件本地状态
- **TanStack Query 职责**：
  - 服务端状态（分析历史、设置、任务状态）
  - 数据缓存和同步
  - 乐观更新
  - 错误处理和重试
- **HTTP 客户端**：使用 TanStack Query 内置的 fetch

**查询键设计**：

| 类别 | 键名 | 结构 | 用途 |
|-----|------|------|------|
| analyses | all | ['analyses'] | 根键 |
| analyses | lists | [...all, 'list'] | 列表查询 |
| analyses | list | [...lists(), filters] | 带筛选的列表 |
| analyses | detail | [...all, 'detail', taskId] | 任务详情 |
| analyses | recent | [...all, 'recent'] | 最近分析 |
| settings | all | ['settings'] | 根键 |
| settings | llm | [...all, 'llm'] | LLM 配置 |
| settings | system | [...all, 'system'] | 系统配置 |

**WebSocket 与 Query 集成**：

| 事件类型 | 处理逻辑 | 查询更新 |
|---------|---------|---------|
| progress | 增量更新进度 | setQueryData 更新详情 |
| complete | 任务完成 | invalidateQueries 刷新列表 |
| error | 异常发生 | 设置错误状态 |
| log | 日志流 | 追加到本地状态 |

**状态管理分层**：

| 状态类型 | 管理方案 | 更新机制 |
|---------|---------|---------|
| 服务端状态 | TanStack Query | 缓存 + 失效 + 重新获取 |
| 表单状态 | React Hook Form | 受控表单 + 验证 |
| 组件本地状态 | useState/useReducer | 本地状态提升 |
| 实时状态 | WebSocket Hook | 事件驱动更新 |

**集成约束**：
- WebSocket 消息应触发相关查询的失效
- 乐观更新配合 WebSocket 确认
- 断线重连后请求增量同步

### 3.3 Next.js 特有功能

#### 3.3.1 服务端渲染 (SSR) 策略

**页面级渲染策略**：

| 页面 | 渲染模式 | 原因 |
|------|----------|------|
| Dashboard | SSG (Static Site Generation) | 静态内容，预渲染提升性能 |
| Live View | SSR + CSR (Hydration) | 实时数据，WebSocket 需要客户端 |
| History | SSR | SEO 友好，列表页可缓存 |
| Settings | CSR | 私有页面，动态交互频繁 |

**实现约束**：
- SSG 页面需设置 revalidate 时间（如 300 秒）
- SSR 页面在服务端获取数据，客户端 hydration
- CSR 页面完全在客户端渲染，适合交互频繁的场景

#### 3.3.2 性能优化特性

**优化策略清单**：

| 优化类型 | 技术方案 | 效果 |
|---------|---------|-----|
| 图片优化 | Next.js Image 组件 | WebP 转换、懒加载、响应式 |
| 字体优化 | next/font/google | 本地化字体、减少请求 |
| 代码分割 | dynamic import | 按需加载、减少初始 bundle |
| 缓存策略 | revalidate + SWR | 数据新鲜度与性能平衡 |
| Bundle 分析 | webpack-bundle-analyzer | 可视化包大小分析 |

**实现约束**：
- 图片必须指定 width/height 或 fill 模式
- 字体使用 next/font 进行优化，避免外部请求
- 大型组件使用 dynamic 导入，实现代码分割
- 设置合理的 revalidate 时间，平衡性能和数据新鲜度

#### 3.3.3 API 路由 (可选)

如果需要前后端一体化，可以使用 Next.js API 路由：

**适用场景**：
- 简单的 CRUD 操作
- 表单提交处理
- 与第三方服务集成
- Serverless 函数部署

**实现约束**：
- 使用 NextRequest/NextResponse 处理请求
- 错误处理返回标准 HTTP 状态码
- 避免在 API 路由中包含业务逻辑
- 生产环境考虑独立后端服务

#### 3.3.4 中间件 (Middleware)

**认证中间件设计**：

| 路径 | 认证策略 | 重定向 |
|-----|---------|--------|
| /settings/* | 检查 auth_token | /login |
| /api/admin/* | 检查管理员权限 | /403 |
| /live/* | 检查任务访问权限 | /dashboard |

**实现约束**：
- 中间件仅做权限检查，不包含业务逻辑
- 使用 config.matcher 精确匹配路径
- 重定向使用绝对路径
- 敏感操作需要双重验证

### 3.4 数据存储

#### 3.4.1 Redis 数据结构

```
# Celery 任务状态
celery-task-meta-{task_id} -> {
    "status": "PENDING|PROGRESS|SUCCESS|FAILURE",
    "result": {...},
    "traceback": null,
    "task_id": "xxx",
    "date_created": timestamp
}

# 任务进度 (可选，用 Redis Hash 存储)
task_progress:{task_id} -> {
    "current_stage": "analyst_team",
    "progress": 0.25,
    "logs": [...],
    "partial_reports": {...}
}

# WebSocket 连接池
ws_connections:{task_id} -> [ws1, ws2, ...]

# 系统配置
system_config -> {
    "default_ticker": "SPY",
    "default_research_depth": 3,
    "llm_config": {
        "provider": "openai",
        "quick_think_model": "gpt-4o-mini",
        "deep_think_model": "o4-mini",
        "backend_url": "https://api.openai.com/v1"
    },
    "llm_provider_capabilities": {
        "providers": ["openai", "anthropic", "google", "openrouter", "ollama"],
        "supports_local": true,
        "supports_cloud": true
    },
    "api_keys_configured": {
        "openai": true,
        "anthropic": false,
        "google": false,
        "openrouter": false,
        "ollama": true
    }
}
```

#### 3.4.2 文件系统

```
results/                  # 分析结果目录
├── {task_id}/
│   ├── metadata.json         # 任务元数据
│   ├── state.json           # 最终状态
│   ├── market_report.md     # 市场分析报告
│   ├── sentiment_report.md  # 情绪分析报告
│   ├── news_report.md       # 新闻分析报告
│   ├── fundamentals_report.md # 基本面分析报告
│   └── logs/
│       ├── analyst_team.log
│       ├── research_team.log
│       └── trading_team.log
```

## 4. LLM 配置管理架构

### 4.1 设计原则

**核心约束**：遵循 PRD 业务约束"不修改 tradingagents 源代码"，仅通过导入使用现有框架。

**设计理念**：采用适配器模式，在不触达核心代码的前提下，实现多提供商配置管理、成本追踪和预算控制。

### 4.2 架构分层

```
┌─────────────────────────────────────────────────────────────┐
│                   前端 (Next.js + TypeScript)                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ 仪表盘配置  │  │ 实时执行视图 │  │  历史记录   │  │  系统设置   │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
└───────────────────────┬───────────┬─────────────────────────┘
                        │ 配置字典    │ 成本数据
                        ▼           ▼
┌───────────────────────▼───────────▼─────────────────────────┐
│                  后端 (FastAPI)                               │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │ ConfigManager   │  │ CostTracker     │                   │
│  │ (配置管理适配器)  │  │ (成本追踪)      │                   │
│  └─────────────────┘  └─────────────────┘                   │
└───────────────────────┬─────────────────────────────────────┘
                        │ config=字典
                        ▼
┌───────────────────────▼─────────────────────────────────────┐
│                 tradingagents 核心                            │
│              TradingAgentsGraph.__init__                     │
│                 (不修改源代码)                                │
└─────────────────────────────────────────────────────────────┘
```

### 4.3 核心组件

#### 4.3.1 配置适配器 (LLMConfigAdapter)

**职责**：将 Web 界面配置转换为 tradingagents 兼容格式

**实现要点**：
- **配置映射**：将用户选择的提供商、模型转换为 `config` 字典
- **API 密钥验证**：通过环境变量验证各提供商密钥有效性
- **模型验证**：确保选择的模型在提供商支持列表中
- **成本估算**：提供不同配置的成本预测

**支持提供商**：

| 提供商 | Base URL | 环境变量 | 快速模型 | 深度模型 |
|--------|----------|----------|----------|----------|
| OpenAI | https://api.openai.com/v1 | OPENAI_API_KEY | gpt-4o-mini | o4-mini |
| Anthropic | https://api.anthropic.com/ | ANTHROPIC_API_KEY | claude-3-5-haiku | claude-opus-4 |
| Google | https://generativelanguage.googleapis.com/v1 | GOOGLE_API_KEY | gemini-2.0-flash | gemini-2.5-pro |
| OpenRouter | https://openrouter.ai/api/v1 | OPENROUTER_API_KEY | llama-4-scout:free | deepseek-v3:free |
| Ollama | http://localhost:11434/v1 | 无需密钥 | llama3.1 | qwen3 |

#### 4.3.2 Web 配置管理器

**职责**：用户配置的安全存储和管理

**功能**：
- **加密存储**：敏感配置加密后存储到 Redis
- **热更新**：支持配置实时更新，无需重启服务
- **预算控制**：分析前检查预算余额，发送预警

#### 4.3.3 与 tradingagents 集成

**集成方式**：通过 `config` 参数传递配置

```python
# Web API 示例
@app.post("/api/v1/analysis/start")
async def start_analysis(request: AnalysisRequest):
    # 获取用户配置的 LLM 设置
    user_config = await config_manager.get_user_config(request.user_id)

    # 合并配置
    tradingagents_config = {
        **DEFAULT_CONFIG,
        **user_config,
        "max_debate_rounds": request.research_depth
    }

    # 创建 tradingagents 图（不修改源码）
    graph = TradingAgentsGraph(
        selected_analysts=[a.value for a in request.analysts],
        config=tradingagents_config
    )

    return {"task_id": task_id}
```

### 4.4 成本追踪机制

**数据采集**：通过拦截 LLM API 调用记录使用量

**数据结构**：
```json
{
  "provider": "openai",
  "model": "gpt-4o-mini",
  "input_tokens": 15000,
  "output_tokens": 8000,
  "cost_usd": 0.23,
  "timestamp": "2025-12-15T10:00:00Z"
}
```

**预算检查**：
- 分析启动前检查本月使用量
- 超出软限制发送预警
- 超出硬限制阻止新分析

### 4.5 关键优势

1. **零侵入性**：完全遵循"不修改源代码"约束
2. **可扩展性**：新增提供商只需在适配器中注册
3. **成本透明**：实时追踪和预测成本
4. **用户友好**：Web 界面统一管理所有配置

## 5. 关键设计决策

### 5.1 为什么不使用 TradingAgentsGraph.propagate()？

**问题**：该方法是同步阻塞调用，无法实现实时日志流。

**解决方案**：手动实例化并使用 `stream()` 模式。

```python
# ❌ 错误做法 (阻塞)
result = ta.propagate(ticker, date)
# 无法获取中间过程

# ✅ 正确做法 (非阻塞)
state = ta.propagator.create_initial_state(ticker, date)
args = ta.propagator.get_graph_args()
for chunk in ta.graph.stream(state, **args):
    # 实时处理每个 chunk
    process_chunk(chunk)
```

### 5.2 为什么选择 Celery 而不是直接使用 asyncio？

**原因**：
- **分布式**：支持多进程/多机器部署
- **可靠性**：内置重试、错误恢复机制
- **监控**：提供丰富的监控和管理工具
- **持久化**：任务状态自动持久化到 Redis
- **扩展性**：易于水平扩展 worker 数量

### 5.3 WebSocket 消息广播策略

**问题**：Celery Worker 和 FastAPI 不在同一进程，如何通信？

**解决方案**：Redis Pub/Sub

```python
# Worker 端 (发送)
redis_client.publish(f"task_updates:{task_id}", json.dumps(event))

# FastAPI 端 (接收)
pubsub = redis_client.pubsub()
pubsub.subscribe(f"task_updates:{task_id}")
for message in pubsub.listen():
    if message['type'] == 'message':
        event = json.loads(message['data'])
        websocket_manager.broadcast(task_id, event)
```

### 5.4 任务状态管理

**状态机**：

```
PENDING -> STARTED -> PROGRESS -> SUCCESS
                |
                v
              FAILURE
                |
                v
            RETRY (可选)
                |
                v
            REVOKED (手动停止)
```

## 6. 数据流设计

### 6.1 分析任务数据流

```
1. 用户在 Dashboard 配置参数
   ↓
2. POST /api/v1/analysis/start
   ↓
3. FastAPI 创建 Celery 任务
   ↓
4. Celery Worker 开始执行
   ↓
5. 初始化 TradingAgents
   ↓
6. ta.graph.stream() 生成中间结果
   ↓
7. 拦截 chunk，提取日志
   ↓
8. 发送到 Redis Pub/Sub
   ↓
9. FastAPI 接收并广播到 WebSocket
   ↓
10. 前端实时更新 UI
   ↓
11. 任务完成，保存结果到文件系统
```

### 6.2 实时通信数据流

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│ Celery Worker│  ──▶  │  Redis Pub/Sub│  ──▶  │  FastAPI    │
└─────────────┘         └──────────────┘         └─────────────┘
                                                         │
                                                         ▼
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│  前端 (Web) │  ◀───  │ WebSocket    │  ◀───  │  连接管理器  │
└─────────────┘         └──────────────┘         └─────────────┘
```

## 7. 安全设计

### 7.1 API 密钥管理

- **多提供商支持**：支持 5 个 LLM 提供商的 API 密钥管理
  - OpenAI: OPENAI_API_KEY
  - Anthropic: ANTHROPIC_API_KEY
  - Google: GOOGLE_API_KEY
  - OpenRouter: OPENROUTER_API_KEY
  - Ollama: 本地运行，无需 API 密钥
- **存储**：加密存储在 Redis 或环境变量
- **传输**：前端通过 HTTPS 传输
- **显示**：前端界面隐藏密钥（显示为 `****`）
- **验证**：后端实时验证密钥有效性，支持连接测试
- **轮换**：支持密钥定期轮换和更新

### 7.2 输入验证

- **前端**：使用 TypeScript 进行初步验证
- **后端**：使用 Pydantic 进行严格验证
- **防 XSS**：对用户输入进行转义
- **防注入**：参数化查询（无直接 SQL）

### 7.3 WebSocket 安全

- **认证**：可选的 Token 认证
- **超时**：连接超时自动断开

## 8. 性能优化

### 8.1 后端优化

- **异步**：FastAPI + Uvicorn 全异步处理
- **连接池**：Redis 连接池复用
- **缓存**：热点数据缓存到 Redis
- **压缩**：响应体 Gzip 压缩

### 8.2 前端优化 (Next.js)

- **服务端渲染 (SSR/SSG/ISR)**：
  - Dashboard 页面 SSG，预渲染静态内容
  - History 页面 SSR，SEO 友好
  - Live View SSR + CSR 混合模式
  - ISR (增量静态再生) 每 5 分钟更新数据

- **Next.js 自动优化**：
  - 图片优化：自动 WebP 转换、懒加载、响应式
  - 字体优化：Google Fonts 本地化
  - Bundle 分析：自动 Tree-shaking
  - 代码分割：路由级自动分割

- **React Query 缓存**：
  - 查询缓存：5 分钟缓存期
  - 后台重新获取：数据实时性
  - 乐观更新：即时 UI 反馈
  - 错误重试：指数退避算法

- **代码分割与懒加载**：
  - 动态导入：`dynamic(() => import(...))`
  - 组件级分割：LiveView 等大型组件独立打包
  - 条件加载：按需加载图表库、Markdown 渲染器

- **性能监控**：
  - Web Vitals 监控 (LCP, FID, CLS)
  - 性能 API：`window.performance`
  - React DevTools Profiler
  - Lighthouse CI 自动化检测

### 8.3 实时通信优化

- **增量更新**：只发送变更部分
- **批量发送**：合并多条日志后批量发送
- **心跳**：定期发送心跳包保持连接
- **重连机制**：WebSocket 断线自动重连
- **消息队列**：避免 UI 渲染阻塞

## 9. 监控和日志

### 9.1 应用监控

- **Prometheus**：指标收集
- **Grafana**：可视化监控面板
- **健康检查**：
  - `/health` - 应用健康状态
  - `/ready` - 就绪状态检查
  - `/metrics` - Prometheus 指标

### 9.2 日志管理

- **结构化日志**：JSON 格式日志
- **日志级别**：DEBUG, INFO, WARNING, ERROR
- **日志轮转**：按大小和日期轮转
- **集中化**：ELK Stack (可选)

## 10. 扩展性考虑

### 10.1 水平扩展

- **前端**：CDN 静态资源分发
- **后端**：多实例部署 + 负载均衡
- **Celery Worker**：动态调整 Worker 数量
- **Redis**：Redis Cluster (未来)

### 10.2 功能扩展

- **数据库支持**：PostgreSQL 存储历史数据
- **微服务拆分**：按功能拆分为独立服务

## 11. 部署架构

### 11.1 Docker 开发环境（推荐）

**设计原则**：
- ✅ **统一开发环境**：所有服务容器化，确保环境一致性
- ✅ **热重载支持**：代码修改即时反映，无需重启容器
- ✅ **简化调试**：日志集中查看，端口统一映射
- ✅ **易于维护**：一键启动/停止，依赖自动管理

**Docker Compose 编排**：

```
docker-compose 开发环境
├── redis (Redis 7)                    # 缓存、消息代理、任务队列
│   ├── 端口：6379
│   └── 数据卷：redis_data
├── backend (FastAPI + Celery Worker)  # 后端 API + 任务处理器
│   ├── 端口：8000
│   ├── 卷挂载：./backend:/app/backend
│   └── 依赖：redis
├── frontend (Next.js)                 # 前端应用
│   ├── 端口：3000
│   ├── 卷挂载：./frontend:/app/frontend
│   └── 依赖：backend
├── celery-worker (Celery Worker)      # 独立 Worker 进程
│   ├── 卷挂载：./backend:/app/backend
│   └── 依赖：redis, backend
├── celery-beat (Celery Beat)          # 定时任务调度器
│   ├── 卷挂载：./backend:/app/backend
│   └── 依赖：redis, backend
└── flower (Celery 监控)               # 任务监控界面
    ├── 端口：5555
    ├── 卷挂载：./backend:/app/backend
    └── 依赖：redis, backend
```

**开发环境优势**：
- 🔄 **热重载**：前后端代码修改即时生效
- 📊 **监控界面**：Flower 监控任务执行状态
- 🔍 **日志聚合**：所有服务日志集中查看
- 🔌 **端口统一**：前端 3000，后端 8000，监控 5555
- 💾 **数据持久化**：Redis 数据自动持久化

**启动命令**：
```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f [service_name]

# 停止所有服务
docker-compose down

# 重建服务（代码修改后）
docker-compose up -d --build
```

### 11.2 Docker 生产环境

**生产环境配置**：
```
Docker Compose 生产环境
├── redis (Redis 7)                    # 优化配置，数据持久化
│   ├── 端口：6379
│   └── 数据卷：redis_data_prod
├── backend (FastAPI + Gunicorn)       # 多进程部署
│   ├── 端口：8000
│   ├── 环境变量：production
│   └── 副本数：3
├── frontend (Next.js 静态构建)         # 静态资源服务
│   ├── 端口：3000
│   └── 构建优化：多阶段构建
├── celery-worker (Celery Worker)      # 多个 Worker
│   ├── 副本数：2
│   └── 并发数：4
├── celery-beat (Celery Beat)          # 定时任务
└── nginx (反向代理)                   # 负载均衡
    ├── 端口：80, 443
    └── SSL 证书
```

**Dockerfile 优化**：

**前端 Dockerfile**：
```dockerfile
# 构建阶段
FROM node:18-alpine AS builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --only=production
COPY frontend/ .
RUN npm run build

# 运行阶段
FROM node:18-alpine AS runner
WORKDIR /app/frontend
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/frontend/public ./public
COPY --from=builder /app/frontend/.next/standalone ./
COPY --from=builder /app/frontend/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000
CMD ["node", "server.js"]
```

**后端 Dockerfile**：
```dockerfile
# 构建阶段
FROM python:3.11-slim AS builder
WORKDIR /app/backend

# 安装 uv
RUN pip install uv

# 安装依赖
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv venv && \
    uv pip install --system -r requirements.txt

# 运行阶段
FROM python:3.11-slim AS runner
WORKDIR /app/backend

# 创建非 root 用户
RUN useradd --create-home --shell /bin/bash app
USER app

# 复制虚拟环境
COPY --from=builder --chown=app:app /app/backend/.venv /home/app/.venv

# 复制应用代码
COPY --chown=app:app backend/ .

USER app
EXPOSE 8000
ENV PATH="/home/app/.venv/bin:$PATH"
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 11.3 环境变量配置

**开发环境 `.env`**：
```bash
# 应用配置
ENVIRONMENT=development
DEBUG=true

# Redis 配置
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0

# 后端配置
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
CORS_ORIGINS=http://localhost:3000

# Celery 配置
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0

# LLM 配置
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
# ... 其他 API 密钥

# 前端配置
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

**生产环境 `.env.production`**：
```bash
# 应用配置
ENVIRONMENT=production
DEBUG=false

# Redis 配置
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=secure_password

# 后端配置
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
CORS_ORIGINS=https://yourdomain.com

# Celery 配置
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0

# LLM 配置（加密存储）
ENCRYPTED_API_KEYS=base64_encoded_keys

# 前端配置
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_WS_URL=wss://api.yourdomain.com
```
