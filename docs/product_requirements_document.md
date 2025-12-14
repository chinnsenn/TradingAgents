# 产品需求文档：TradingAgents Web 可视化界面

## 1. 产品概述
TradingAgents Web Interface 是为 TradingAgents 框架打造的现代化 Web 可视化控制平台。它将现有的命令行（CLI）交互转化为用户友好的图形界面，使用户能够轻松配置交易代理、监控实时分析进度、查看详细报告并管理历史数据。

## 2. 核心目标
- **易用性**：降低使用门槛，让非技术用户也能轻松操作强大的 AI 交易代理。
- **可视化**：提供多智能体推理过程的实时透视，展示思考路径与工具调用。
- **管理性**：简化配置管理和历史分析结果的回溯。
- **便捷部署**：支持通过 Docker Compose 一键部署，开箱即用。

## 3. 技术栈
- **后端**：Python (FastAPI)
    - 库版本：FastAPI >= 0.115.13
    - 高性能异步支持（对长运行周期的代理任务至关重要）。
    - 任务队列：Celery >= 5.3.0（分布式任务处理）
    - 消息代理：Redis >= 7.0（Celery消息代理和结果后端）
    - 与现有 Python 项目代码（`uv` 管理）无缝集成。
- **前端**：React (TypeScript) + Vite
    - 库版本：React >= 19.0.0, Vite >= 7.0.0
    - UI 框架：Tailwind CSS v4 + shadcn/ui
    - 组件化架构，适合构建复杂的交互界面（如实时日志流、动态仪表盘）。
    - 丰富的生态系统，支持 Markdown 渲染与数据可视化。
- **部署**：Docker & Docker Compose
    - 前后端容器化隔离，Redis服务独立部署。
    - 使用 `uv` (>= 0.5.0) 进行 Python 依赖管理。

## 4. 功能需求详情

### 4.1. 仪表盘 (Dashboard)
- **配置表单**：
    - **股票代码 (Ticker)**：输入框（默认：SPY）。
    - **分析日期**：日期选择器（默认：今日）。
    - **分析师团队**：多选框（市场/Market, 社交/Social, 新闻/News, 基本面/Fundamentals）。
    - **研究深度**：下拉菜单或滑块（控制 Debate 轮次）。
    - **LLM 配置**：默认使用 OpenAI
        - **快速思考模型**：GPT-4o-mini（默认）
        - **深度思考模型**：O4-mini（默认）
        - **API 密钥**：通过环境变量 OPENAI_API_KEY 配置
- **操作**：显著的“开始分析 (Start Analysis)”按钮。

### 4.2. 实时执行视图 (Live Execution View)
- **进度追踪器 (Stepper)**：可视化展示当前所处的阶段：
    1.  分析师团队 (Analyst Team)
    2.  研究团队 (Research Team)
    3.  交易团队 (Trading Team)
    4.  风控管理 (Risk Management)
    5.  组合管理 (Portfolio Management)
- **实时日志控制台**：
    - 类似终端的滚动窗口。
    - 实时流式传输后端的思考过程（Thought Process）和工具调用（Tool Calls）。
- **实时报告预览**：
    - 随着各代理完成任务，其生成的 Markdown 报告自动呈现在标签页（Tabs）中。
    - 支持 Markdown 渲染，包含表格、代码块等样式。

### 4.3. 历史记录 (History)
- **列表视图**：展示过往分析任务的表格，包含：
    - 日期
    - 股票代码
    - 状态 (成功/失败)
    - 摘要 (最终决策)
- **详情视图**：点击行项目可打开完整的静态报告（布局同实时报告）。

### 4.4. 系统设置 (Settings)
- **API 密钥管理**：可视化管理 `.env` 环境变量（如 OPENAI_API_KEY）。
- **参数配置**：调整 `default_config.py` 中的全局系统参数。

### 4.5. 后端 API 设计 (FastAPI)
- `POST /api/v1/analysis/start`: 启动一个新的后台分析任务。
- `POST /api/v1/analysis/stop/{task_id}`: 终止指定任务。
- `WS /api/v1/ws/analysis/{task_id}`: WebSocket 接口，用于推送实时日志与状态事件。
- `GET /api/v1/history`: 获取历史任务列表（从 `results` 目录读取）。
- `GET /api/v1/history/{id}`: 获取特定任务的详细结果。
- `GET /api/v1/config`: 获取当前系统配置。
- `POST /api/v1/config`: 更新系统配置。

### 4.6. 技术实现细节 (关键)
为了满足"不修改 `tradingagents` 源代码"且"实现实时日志流"的要求，后端 `AnalysisManager` 将采用以下策略：

1.  **手动实例化与流式调用**：
    - 不调用 `TradingAgentsGraph.propagate()`（因为它是阻塞的）。
    - 而是手动复刻其初始化过程：
        ```python
        ta = TradingAgentsGraph(config=config)
        state = ta.propagator.create_initial_state(ticker, date)
        args = ta.propagator.get_graph_args()
        ```
    - 使用 `ta.graph.stream(state, **args)` 获取生成器，在自定义循环中迭代。

2.  **事件拦截与广播**：
    - 在迭代 `stream` 的过程中，检查每个 chunk 的 `messages`。
    - 提取代理名称、工具调用详情、思考内容。
    - 封装为 JSON 事件，通过 `asyncio.Queue` 推送给 WebSocket 管理器。

3.  **并发管理**：
    - 采用 **Celery 分布式任务队列** 实现后台任务处理，通过 Redis 作为消息代理和结果后端。
    - `AnalysisManager` 作为 Celery 的任务执行器，在独立的 Worker 进程中运行 TradingAgents 分析流程，避免阻塞 FastAPI 主服务。
    - 任务状态持久化：Celery 自动将任务状态存储在 Redis 中，支持任务恢复、重试和监控。
    - WebSocket 集成：Worker 进程通过 Redis Pub/Sub 或直接数据库查询推送实时进度到 WebSocket 客户端。
    - 任务控制：通过 Celery 的 `revoke()` 实现任务的中途停止，支持 SIGTERM 信号优雅终止。

### 4.7. 前端数据模型
以下 TypeScript 接口定义了前端与后端的数据交互结构，基于 `tradingagents` 的 Python 数据结构。

#### 4.7.1 系统配置
基于 `tradingagents/default_config.py`。

```typescript
interface SystemConfig {
  llm_provider: 'openai';  // 默认使用 OpenAI
  deep_think_llm: string;   // 深度思考模型，如 'o4-mini'
  quick_think_llm: string;  // 快速思考模型，如 'gpt-4o-mini'
  max_debate_rounds: number;
  data_vendors: {
    core_stock_apis: string;
    technical_indicators: string;
    fundamental_data: string;
    news_data: string;
  };
}
```

#### 4.7.2 代理状态
基于 `tradingagents/agents/utils/agent_states.py`。

```typescript
interface AgentState {
  company_of_interest: string;
  trade_date: string;

  // 报告 (Markdown 字符串)
  market_report?: string;
  sentiment_report?: string;
  news_report?: string;
  fundamentals_report?: string;

  // 辩论状态
  investment_debate_state?: {
    bull_history: string;
    bear_history: string;
    judge_decision: string;
  };

  trader_investment_plan?: string;

  risk_debate_state?: {
    risky_history: string;
    safe_history: string;
    judge_decision: string;
  };

  final_trade_decision?: string;
}
```

#### 4.7.3 WebSocket 事件
实时更新的数据结构。

```typescript
type EventType = 'log' | 'state_update' | 'error' | 'complete';

interface WSEvent {
  type: EventType;
  timestamp: string;
  data: any; // 日志消息或部分 AgentState
}
```

## 5. 部署方案
- **Dockerfile.backend**:
    - 基础镜像：`python:3.10-slim`
    - 环境配置：安装 `uv`。
    - 构建步骤：复制根目录所有文件 -> `uv sync` 安装依赖（含 `tradingagents` 和 `backend`）。
    - 启动命令：使用 `supervisord` 或多进程启动方式同时运行：
        - FastAPI 服务：`uv run uvicorn backend.main:app --host 0.0.0.0 --port 8000`
        - Celery Worker：`uv run celery -A backend.celery_app worker --loglevel=info --concurrency=2`
- **Dockerfile.frontend**:
    - 基础镜像：`node:18-alpine`
    - 构建步骤：进入 `frontend/` -> 安装 npm 依赖 -> 构建 React 应用。
    - 运行服务：使用轻量级静态服务器（如 `serve`）托管构建产物，监听 3000 端口。
    - **注意**：在容器内直接托管静态文件，并通过 Docker 网络直接与后端通信。不需要额外的 Nginx 反向代理层，以简化架构。前端应用中的 API 请求将配置为指向后端容器地址（在 Docker Compose 环境中）或通过相对路径（如果最终部署方案改变）。
- **docker-compose.yml**:
    - 服务 `redis`:
        - 镜像：`redis:7-alpine`
        - 暴露 6379 端口
        - 数据持久化：挂载 `redis-data` 卷
        - 健康检查：使用 `redis-cli ping` 验证服务
    - 服务 `backend`:
        - 暴露 8000 端口。
        - 依赖 `redis` 服务。
        - 运行 Celery Worker：启动时同时运行 FastAPI 和 Celery Worker 进程。
        - 挂载 `results` 和 `logs` 目录以持久化数据。
        - 构建上下文为项目根目录。
        - 环境变量：`CELERY_BROKER_URL=redis://redis:6379/0`, `CELERY_RESULT_BACKEND=redis://redis:6379/0`
    - 服务 `frontend`:
        - 暴露 3000 端口。
        - 依赖 `backend` 服务。
        - 构建上下文为 `frontend/` 目录。
        - 环境变量：`VITE_API_URL=http://localhost:8000` (用于客户端浏览器访问后端)。

## 6. 实施计划
1.  **项目结构调整**：
    - 在根目录创建 `backend/` 和 `frontend/` 目录，与 `tradingagents/` 并列。
    - 核心 Python 依赖（`tradingagents` + `backend`）统一由根目录的 `pyproject.toml` 管理。
2.  **开发环境配置**：
    - 使用 `uv venv` 创建虚拟环境 `.venv`。
    - 激活虚拟环境进行后端开发。
3.  **后端开发 (Backend)**：
    - 在 `pyproject.toml` 中添加 `fastapi`, `uvicorn`, `websockets`, `celery[redis]`, `redis` 等依赖。
    - 实现 `backend/main.py` 作为 FastAPI 入口，通过 `import tradingagents` 调用核心功能。
    - 配置 Celery：`backend/celery_app.py`，设置 Redis 作为消息代理和结果后端。
    - 实现 Celery 任务：`backend/tasks.py` 中的 `analyze_stock()` 任务，封装 TradingAgents 分析流程。
    - 开发 `AnalysisManager` 类，处理任务状态查询、WebSocket 广播和任务控制。
    - 集成 WebSocket：实时推送 Celery 任务进度到前端客户端。
    - **约束**：不要修改 `tradingagents/` 目录下的现有代码，仅通过导入使用。
4.  **前端开发 (Frontend)**：
    - 在 `frontend/` 下初始化 React 项目 (Vite)。
    - 安装 Tailwind CSS v4 和 shadcn/ui 组件库。
    - 开发 UI 组件并对接后端 API。
5.  **容器化 (Docker)**：
    - `Dockerfile.backend` 将上下文设置为根目录，以便能同时访问 `backend/` 和 `tradingagents/` 以及 `pyproject.toml`。
    - `docker-compose.yml` 编排前后端服务。
