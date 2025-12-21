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

**WebSocket 消息格式**：

```typescript
// 统一消息包装
interface WSMessage {
  type: "progress" | "log" | "report" | "complete" | "error";
  timestamp: string;      // ISO 8601
  task_id: string;
  payload: ProgressPayload | LogPayload | ReportPayload | CompletePayload | ErrorPayload;
}

// 进度更新
interface ProgressPayload {
  stage: "analyst_team" | "research_team" | "trading_team" | "risk_management" | "portfolio_management";
  progress: number;       // 0.0 - 1.0
  current_agent: string;  // 当前执行的 agent 名称（完整名称，如"Market Analyst"）
  agent_status: Record<string, "pending" | "in_progress" | "completed" | "failed">;  // 12个agent的完整列表
}

// 日志流
interface LogPayload {
  level: "reasoning" | "tool_call" | "system";
  agent: string;
  content: string;
  tool_call?: {           // 仅 level="tool_call" 时存在
    name: string;
    args: Record<string, any>;
  };
}

// 报告预览
interface ReportPayload {
  section: "market_report" | "sentiment_report" | "news_report" | "fundamentals_report"
         | "investment_plan" | "trader_investment_plan" | "final_trade_decision";
  content: string;        // Markdown 格式
  is_partial: boolean;    // 是否为增量更新
}

// 完成
interface CompletePayload {
  final_decision: string;
  summary: string;
}

// 错误
interface ErrorPayload {
  code: string;
  message: string;
  recoverable: boolean;
}
```

#### 3.1.5 分析管理器 (`backend/analysis_manager.py`)

**职责**：
- 任务状态查询
- 任务控制 (启动/停止)
- 结果管理
- 配置管理

### 3.2 前端组件

#### 3.2.1 页面组件 (Next.js App Router)

```
frontend/src/app/
├── (main)/                       # 路由组：共享布局，不影响 URL
│   ├── dashboard/
│   │   ├── page.tsx              # /dashboard 仪表盘 (SSG)
│   │   └── loading.tsx
│   ├── live/
│   │   └── [taskId]/             # 动态路由：匹配任意 taskId
│   │       ├── page.tsx          # /live/{taskId} 实时执行视图 (SSR+CSR)
│   │       └── loading.tsx
│   ├── history/
│   │   ├── page.tsx              # /history 历史记录 (SSR)
│   │   └── loading.tsx
│   ├── settings/
│   │   ├── page.tsx              # /settings 系统设置 (CSR)
│   │   └── loading.tsx
│   └── layout.tsx                # 共享布局（侧边栏、导航）
├── api/                          # Next.js API 路由 (可选)
│   ├── analysis/
│   │   ├── route.ts
│   │   └── [taskId]/
│   │       └── route.ts
│   └── config/
│       └── route.ts
├── globals.css                   # 全局样式
├── layout.tsx                    # 根布局
├── loading.tsx                   # 全局加载页
└── error.tsx                     # 全局错误页
```

**路由约定说明**：
- `(main)` 路由组：用于组织代码和共享布局，不会出现在 URL 路径中
- `[taskId]` 动态路由：方括号内的名称作为参数名，匹配任意值

#### 3.2.2 通用组件

```
frontend/src/components/
├── ui/                       # shadcn/ui 基础组件
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── select.tsx
│   ├── tabs.tsx
│   └── toast.tsx
├── layout/                   # 布局组件
│   ├── Navbar.tsx
│   ├── Sidebar.tsx
│   ├── Footer.tsx
│   └── ThemeToggle.tsx
├── dashboard/
│   ├── ConfigForm.tsx
│   ├── StartButton.tsx
│   ├── RecentAnalyses.tsx
│   ├── AnalysisCard.tsx
│   └── QueuePanel.tsx
├── live/
│   ├── ProgressStepper.tsx
│   ├── AgentStatus.tsx
│   ├── LogConsole.tsx
│   ├── ReportPreview.tsx
│   ├── ReportTabs.tsx
│   ├── ProgressBar.tsx
│   └── WebSocketClient.tsx
├── history/
│   ├── HistoryList.tsx
│   ├── HistoryDetail.tsx
│   ├── TaskTable.tsx
│   ├── TaskFilters.tsx
│   └── ReportModal.tsx
└── settings/
    ├── ApiKeyForm.tsx
    ├── ConfigForm.tsx
    ├── LLMConfig.tsx
    ├── APIKeys.tsx
    └── ConnectionTest.tsx
```

#### 3.2.3 服务层与状态管理

```
frontend/src/
├── lib/                      # 核心库
│   ├── api/
│   │   ├── client.ts             # TanStack Query 客户端 (使用 native fetch)
│   │   ├── queries.ts            # React Query 配置和查询键
│   │   ├── mutations.ts          # 突变操作定义
│   │   └── types.ts              # API 类型定义
│   ├── websocket/                # WebSocket 管理
│   │   ├── manager.ts            # 连接管理器
│   │   ├── handlers.ts           # 消息处理器
│   │   └── types.ts              # WebSocket 类型定义
│   ├── utils/
│   │   ├── cn.ts                 # className 合并工具
│   │   ├── formatters.ts         # 数据格式化
│   │   ├── validators.ts         # Zod 验证器
│   │   └── constants.ts          # 常量定义
│   └── config/
│       ├── llm.ts                # LLM 提供商配置
│       └── theme.ts              # 主题配置
├── hooks/                    # 自定义 React Hooks
│   ├── useWebSocket.ts           # WebSocket 连接管理
│   ├── useAnalysis.ts            # 分析任务逻辑 (基于 React Query)
│   ├── useLocalStorage.ts        # 本地存储
│   ├── useDebounce.ts            # 防抖
│   └── useTheme.ts               # 主题切换
└── types/                    # TypeScript 类型定义
    ├── analysis.ts
    ├── agent.ts
    ├── report.ts
    └── api.ts
```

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
```typescript
// lib/api/queries.ts
export const queryKeys = {
  analyses: {
    all: ['analyses'] as const,
    lists: () => [...queryKeys.analyses.all, 'list'] as const,
    list: (filters: AnalysisFilters) =>
      [...queryKeys.analyses.lists(), filters] as const,
    detail: (taskId: string) =>
      [...queryKeys.analyses.all, 'detail', taskId] as const,
    recent: () => [...queryKeys.analyses.all, 'recent'] as const,
  },
  settings: {
    all: ['settings'] as const,
    llm: () => [...queryKeys.settings.all, 'llm'] as const,
    system: () => [...queryKeys.settings.all, 'system'] as const,
  },
} as const;
```

**WebSocket + React Query 集成**：
```typescript
// hooks/useWebSocket.ts
export function useWebSocket(taskId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!taskId) return;

    const ws = connect(taskId);

    // 进度更新
    ws.on('progress', (data) => {
      queryClient.setQueryData(
        queryKeys.analyses.detail(taskId),
        (old) => old ? { ...old, progress: data.progress } : old
      );
    });

    // 分析完成，刷新相关查询
    ws.on('complete', () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.analyses.recent()
      });
    });

    return () => disconnect(taskId);
  }, [taskId, queryClient]);
}
```

**状态管理分层**：
- **服务端状态** → TanStack Query (queries + mutations)
- **表单状态** → React Hook Form (useForm)
- **组件本地状态** → React useState/useReducer
- **WebSocket 状态** → useWebSocket Hook

### 3.3 Next.js 特有功能

#### 3.3.1 服务端渲染 (SSR) 策略

**页面级渲染策略**：

| 页面 | 渲染模式 | 原因 |
|------|----------|------|
| Dashboard | SSG (Static Site Generation) | 静态内容，预渲染提升性能 |
| Live View | SSR + CSR (Hydration) | 实时数据，WebSocket 需要客户端 |
| History | SSR | SEO 友好，列表页可缓存 |
| Settings | CSR | 私有页面，动态交互频繁 |

**实现示例**：
```typescript
// frontend/src/app/(main)/dashboard/page.tsx
export const revalidate = 300; // 5分钟重新生成

export default async function DashboardPage() {
  // 服务端获取数据
  const recentAnalyses = await getRecentAnalyses();

  return (
    <div>
      <h1>启动新分析</h1>
      <RecentAnalyses analyses={recentAnalyses} />
    </div>
  );
}

// frontend/src/app/(main)/live/[taskId]/page.tsx
export default function LiveViewPage({ params }: { params: { taskId: string } }) {
  // 客户端渲染，WebSocket 连接
  return <LiveView taskId={params.taskId} />;
}
```

#### 3.3.2 性能优化特性

**1. 图片优化**：
```typescript
// 自动 WebP 转换、懒加载、响应式
import Image from 'next/image';

<Image
  src="/logo.png"
  alt="TradingAgents"
  width={200}
  height={60}
  priority={true}
  placeholder="blur"
/>
```

**2. 字体优化**：
```typescript
// 自动字体优化，无需外部请求
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
```

**3. 代码分割与懒加载**：
```typescript
// 自动代码分割
import dynamic from 'next/dynamic';

const LiveView = dynamic(
  () => import('@/components/live/LiveView'),
  {
    loading: () => <LoadingSkeleton />,
    ssr: false,
  }
);
```

#### 3.3.3 API 路由 (可选)

如果需要前后端一体化，可以使用 Next.js API 路由：

```typescript
// frontend/src/app/api/analysis/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { startAnalysis } from '@/lib/api/endpoints';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await startAnalysis(body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to start analysis' },
      { status: 500 }
    );
  }
}
```

#### 3.3.4 中间件 (Middleware)

**认证中间件示例**：
```typescript
// frontend/src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // 检查特定路径的认证
  if (request.nextUrl.pathname.startsWith('/settings')) {
    const token = request.cookies.get('auth_token');

    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/settings/:path*'],
};
```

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

#### 3.3.2 文件系统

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
│                        前端 (React + Vite)                      │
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

### 4.1 为什么不使用 TradingAgentsGraph.propagate()？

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

### 4.2 为什么选择 Celery 而不是直接使用 asyncio？

**原因**：
- **分布式**：支持多进程/多机器部署
- **可靠性**：内置重试、错误恢复机制
- **监控**：提供丰富的监控和管理工具
- **持久化**：任务状态自动持久化到 Redis
- **扩展性**：易于水平扩展 worker 数量

### 4.3 WebSocket 消息广播策略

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

### 4.4 任务状态管理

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

## 5. 数据流设计

### 5.1 分析任务数据流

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

### 5.2 实时通信数据流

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

## 6. 安全设计

### 6.1 API 密钥管理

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

### 6.2 输入验证

- **前端**：使用 TypeScript 进行初步验证
- **后端**：使用 Pydantic 进行严格验证
- **防 XSS**：对用户输入进行转义
- **防注入**：参数化查询（无直接 SQL）

### 6.3 WebSocket 安全

- **认证**：可选的 Token 认证
- **超时**：连接超时自动断开

## 7. 性能优化

### 7.1 后端优化

- **异步**：FastAPI + Uvicorn 全异步处理
- **连接池**：Redis 连接池复用
- **缓存**：热点数据缓存到 Redis
- **压缩**：响应体 Gzip 压缩

### 7.2 前端优化 (Next.js)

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

### 7.3 实时通信优化

- **增量更新**：只发送变更部分
- **批量发送**：合并多条日志后批量发送
- **心跳**：定期发送心跳包保持连接
- **重连机制**：WebSocket 断线自动重连
- **消息队列**：避免 UI 渲染阻塞

## 8. 监控和日志

### 8.1 应用监控

- **Prometheus**：指标收集
- **Grafana**：可视化监控面板
- **健康检查**：
  - `/health` - 应用健康状态
  - `/ready` - 就绪状态检查
  - `/metrics` - Prometheus 指标

### 8.2 日志管理

- **结构化日志**：JSON 格式日志
- **日志级别**：DEBUG, INFO, WARNING, ERROR
- **日志轮转**：按大小和日期轮转
- **集中化**：ELK Stack (可选)

## 9. 扩展性考虑

### 9.1 水平扩展

- **前端**：CDN 静态资源分发
- **后端**：多实例部署 + 负载均衡
- **Celery Worker**：动态调整 Worker 数量
- **Redis**：Redis Cluster (未来)

### 9.2 功能扩展

- **数据库支持**：PostgreSQL 存储历史数据
- **微服务拆分**：按功能拆分为独立服务

## 10. 部署架构

### 10.1 开发环境

```
本地开发
├── 前端：npm run dev (Next.js dev server with HMR)
├── 后端：uv run uvicorn
└── Redis：docker run redis

开发特性
├── 热更新：修改代码即时反映
├── TypeScript：实时类型检查
├── ESLint：代码规范检查
└── 调试：React DevTools
```

### 10.2 生产环境

#### 10.2.1 Vercel 部署 (推荐)

**优势**：
- ✅ Next.js 原生支持，零配置
- ✅ 全球 CDN 加速
- ✅ 自动 HTTPS
- ✅ Serverless 函数支持
- ✅ 预览部署 (Preview Deployment)

**部署流程**：
```bash
# 连接 GitHub 仓库
1. 推送代码到 GitHub
2. Vercel 自动检测 Next.js 项目
3. 自动构建和部署
4. 获得 .vercel.app 域名
```

#### 10.2.2 Docker 部署

```
Docker Compose 编排
├── redis (Redis 7)
├── backend (FastAPI + Celery Worker)
└── frontend (Next.js Node.js 服务)
```

**Dockerfile**：
```dockerfile
# 前端构建阶段
FROM node:18-alpine AS builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

# 生产运行阶段
FROM node:18-alpine AS runner
WORKDIR /app/frontend
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/frontend/public ./public
COPY --from=builder /app/frontend/.next/standalone ./
COPY --from=builder /app/frontend/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
```

#### 10.2.3 传统服务器部署

```
Nginx 反向代理
├── 前端：Next.js (Node.js)
├── 后端：FastAPI (Python)
└── Nginx：负载均衡 + 静态资源

配置示例
├── Nginx 监听 80/443
├── /api/* 转发到 FastAPI
├── WebSocket 支持
└── SSL 证书自动续期 (Let's Encrypt)
```

### 10.3 CI/CD 流水线

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json

      - name: Install frontend dependencies
        working-directory: frontend
        run: npm ci

      - name: Run frontend tests
        working-directory: frontend
        run: npm test

      - name: Build frontend
        working-directory: frontend
        run: npm run build

      - name: Deploy to Vercel
        working-directory: frontend
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          working-directory: frontend
```
