# Project Context

## Purpose
TradingAgents 是一个多智能体 LLM 金融交易框架，模拟真实交易公司的运作机制。通过部署专业化的 LLM 驱动智能体团队（基本面分析师、情绪专家、技术分析师、交易员、风险管理团队），协同评估市场状况并制定交易决策。该平台通过动态讨论机制来确定最优策略。

核心目标：
- 提供研究级别的多智能体交易框架
- 将复杂交易任务分解为专业化角色
- 实现可扩展的市场分析和决策系统
- 提供 CLI 和 Web 界面两种使用方式

## Tech Stack

### Backend
- **框架**: FastAPI 0.115+ + Uvicorn
- **任务队列**: Celery 5.3+ (Redis Broker/Backend)
- **数据库**: PostgreSQL + SQLAlchemy 2.0 (async) + Alembic
- **缓存**: Redis 5.0+
- **监控**: Flower 2.0 (Celery 监控)

### Frontend
- **框架**: Next.js 16.1 (App Router) + React 19.2
- **UI 库**: shadcn/ui + Radix UI
- **样式**: Tailwind CSS 4 (玻璃拟态设计)
- **类型**: TypeScript 5
- **状态**: TanStack Query 5.90
- **主题**: next-themes (深色模式优先)
- **字体**: Inter (UI) + JetBrains Mono (代码)

### AI & Agent System
- **Agent 框架**: LangGraph 0.4+
- **LLM 集成**: langchain-openai, langchain-anthropic, langchain-google-genai
- **默认模型**: gpt-4o (fast), o1-preview (deep)，测试建议使用 gpt-4.1-mini 节省成本

### Data Sources
- **核心股票 API**: yfinance 0.2+ (默认)
- **基本面数据**: Alpha Vantage (默认) / OpenAI
- **新闻数据**: Alpha Vantage (默认) / OpenAI / Google
- **技术指标**: stockstats, yfinance
- **中国市场**: akshare, tushare

### Infrastructure
- **容器化**: Docker + Docker Compose
- **部署**: 所有服务统一时区 Asia/Shanghai
- **实时通信**: WebSocket (with HTTP fallback)

### Testing
- **Backend**: pytest 8.0+, pytest-asyncio, pytest-httpx
- **Frontend**: Jest 29.7, Testing Library, Playwright
- **E2E**: Playwright test

### Development Tools
- **代码格式**: black (Python), eslint (JS/TS)
- **代码排序**: isort
- **包管理**: pyproject.toml (Python), package.json (Node)

## Project Conventions

### Code Style

#### Python (Backend & Agents)
- **格式**: Black (默认配置) + isort
- **类型注解**: 强制使用 Python 类型提示
- **命名**:
  - 文件/模块: `snake_case`
  - 类: `PascalCase`
  - 函数/变量: `snake_case`
  - 常量: `UPPER_SNAKE_CASE`
- **文档字符串**: Google 风格 docstring
- **注释语言**: 中文（业务逻辑）+ ASCII 风格分块注释

#### TypeScript/JavaScript (Frontend)
- **格式**: ESLint (Next.js config)
- **命名**:
  - 文件: 组件用 `PascalCase.tsx`，工具用 `camelCase.ts`
  - 组件: `PascalCase`
  - 函数/变量: `camelCase`
  - 常量: `UPPER_SNAKE_CASE`
  - 类型/接口: `PascalCase`
- **导入顺序**: React → 第三方 → 内部 → 样式
- **组件规范**: 函数式组件 + hooks，避免类组件

#### 通用原则
- **简化优先**: 消除特殊情况而非增加 if/else
- **函数职责**: 单一职责，不超过 20 行需反思
- **缩进层级**: 不超过 3 层，超出即设计错误
- **文件规模**: 每文件不超过 800 行
- **文件夹组织**: 每层不超过 8 个文件

### Architecture Patterns

#### Multi-Agent System (核心架构)
```
分析师团队 → 研究团队 → 交易员 → 风险管理 → 投资组合经理
  ↓           ↓         ↓         ↓           ↓
基本面     看涨/看跌    交易      风险评估     最终决策
情绪       研究者     决策       持续监控     批准/拒绝
新闻
技术
```

#### Backend (异步任务架构)
```
User Request → FastAPI → Celery Task → Agents (Graph) 
                  ↓                        ↓
            PostgreSQL              Redis PubSub
                  ↓                        ↓
            Task State ←────────── WebSocket → Frontend
```

#### Frontend (实时状态管理)
- **混合模式**: WebSocket 为 `status === 'running'` 时的 Single Source of Truth
- **冲突解决**: HTTP 轮询数据不得覆盖 WebSocket 进度（若 HTTP 数据过时/粗粒度）
- **实现位置**: `hooks/useRealtimeTask.ts` 的 merge 逻辑

#### 数据流
```
用户输入 → API 验证 → Celery 任务 → Agent Graph 执行
   ↓                                      ↓
前端表单                            Redis 发布进度
   ↓                                      ↓
实时反馈 ←──── WebSocket ←──── 任务状态更新
```

#### 时区同步策略
- **原则**: 所有 Docker 容器必须使用 `TZ=Asia/Shanghai` 并挂载 `/etc/localtime`
- **原因**: 确保 Python `datetime.now()` 匹配用户墙钟时间，用于精确计算持续时间和日志记录
- **前端**: 使用 `Date.now()`（本地时间）计算持续时间。后端时间戳（ISO 8601）将与本地时间对齐

### Testing Strategy

#### Backend Testing
- **单元测试**: `tests/unit/` - 测试单个智能体和数据流
- **集成测试**: `tests/backend/` - 测试 API 端点和服务
- **覆盖率目标**: 核心逻辑 >80%
- **Mock 策略**: Mock 外部 API（OpenAI, Alpha Vantage）使用 pytest fixtures
- **运行命令**: `pytest tests/backend`

#### Frontend Testing
- **单元测试**: Jest + Testing Library
- **组件测试**: 测试 UI 组件交互
- **E2E 测试**: Playwright（关键用户流程）
- **运行命令**: 
  - 单元: `npm test`
  - E2E: `npm run test:e2e`

#### Agent Testing
- **图测试**: `tests/unit/test_trading_graph.py` - 测试完整决策流程
- **Agent 测试**: `tests/unit/test_agents.py` - 测试单个智能体逻辑
- **数据流测试**: `tests/unit/test_dataflows.py` - 测试数据获取

### Git Workflow

#### 分支策略
- `main`: 生产稳定分支
- `develop`: 开发主分支
- `feature/*`: 新功能分支
- `fix/*`: Bug 修复分支
- `refactor/*`: 重构分支

#### Commit 约定
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Type 类型**:
- `feat`: 新功能
- `fix`: Bug 修复
- `refactor`: 重构
- `docs`: 文档更新
- `style`: 代码格式（不影响功能）
- `test`: 测试相关
- `chore`: 构建/工具链更新

**示例**:
```
feat(agents): add sentiment analysis agent

- Implement SentimentAnalyst class
- Integrate with LangGraph workflow
- Add unit tests

Closes #123
```

#### PR 流程
1. 创建 feature 分支
2. 开发 + 测试
3. 提交 PR 到 `develop`
4. Code Review
5. Merge (使用 Squash Merge)

## Domain Context

### Financial Trading Domain

#### Agent Roles
1. **Fundamentals Analyst**: 评估公司财务和业绩指标，识别内在价值和潜在风险
2. **Sentiment Analyst**: 使用情绪评分算法分析社交媒体和公众情绪，把握短期市场情绪
3. **News Analyst**: 监控全球新闻和宏观经济指标，解读事件对市场条件的影响
4. **Technical Analyst**: 利用技术指标（MACD, RSI 等）检测交易模式并预测价格走势
5. **Bull/Bear Researchers**: 批判性评估分析师洞察，通过结构化辩论平衡潜在收益与固有风险
6. **Trader Agent**: 综合分析师和研究员报告，做出明智的交易决策
7. **Risk Management**: 持续评估投资组合风险（波动性、流动性等），评估并调整交易策略
8. **Portfolio Manager**: 最终决策者，批准/拒绝交易提案

#### Decision Flow
```
市场数据 → 分析师团队（4个专家并行分析）
              ↓
        研究团队辩论（看涨 vs 看跌）
              ↓
        交易员综合决策
              ↓
        风险管理评估
              ↓
    投资组合经理最终批准
```

#### Data Vendors
- **Alpha Vantage**: 基本面和新闻数据（免费 API，TradingAgents 用户有更高限额：60 req/min，无日限额）
- **yfinance**: 股票价格和技术数据
- **备选**: OpenAI（新闻/基本面），Google（新闻），local（离线回测数据集，开发中）

#### Key Metrics
- **Confidence Level**: 智能体决策的置信度（0-100）
- **Risk Score**: 风险评分（低/中/高）
- **Position Size**: 仓位大小建议
- **Time Horizon**: 持仓时间范围

### Research Purpose Disclaimer
TradingAgents 设计用于研究目的。交易表现受多种因素影响（骨干语言模型选择、模型温度、交易时段、数据质量等非确定性因素）。**不构成财务、投资或交易建议**。

## Important Constraints

### Technical Constraints
1. **API 限额**:
   - OpenAI API: 依赖账户限额
   - Alpha Vantage Free: 默认 25 req/min，TradingAgents 用户提升到 60 req/min
   - 需要正确配置 API keys

2. **计算成本**:
   - 框架进行**大量** API 调用
   - 生产环境使用 `o1-preview` + `gpt-4o` 成本高
   - 测试建议使用 `gpt-4.1-mini` 节省成本

3. **时区同步**:
   - 所有 Docker 服务必须同步到主机时区（Asia/Shanghai）
   - 确保 `datetime.now()` 与用户墙钟时间一致
   - 通过 `TZ` 环境变量和 `/etc/localtime` 挂载实现

4. **实时通信**:
   - WebSocket 连接可能不稳定，需要 HTTP 轮询作为回退
   - 前端必须处理 WS/HTTP 状态合并冲突

### Business Constraints
1. **仅用于研究**: 不适合生产交易，结果受多种非确定性因素影响
2. **数据延迟**: 实时数据可能有延迟，依赖第三方数据源
3. **市场覆盖**: 主要支持美股，其他市场需要额外配置

### Regulatory Constraints
1. **非投资建议**: 系统输出不构成投资建议
2. **数据使用**: 遵守数据提供商使用条款（Alpha Vantage, yfinance）
3. **API Keys 安全**: 敏感凭证必须通过环境变量管理，不得硬编码

## External Dependencies

### Critical APIs
1. **OpenAI API** (必需):
   - 用途: 所有智能体的语言模型
   - 配置: `OPENAI_API_KEY` 环境变量
   - 文档: https://platform.openai.com/docs

2. **Alpha Vantage API** (默认配置必需):
   - 用途: 基本面数据和新闻数据
   - 配置: `ALPHA_VANTAGE_API_KEY` 环境变量
   - 免费获取: https://www.alphavantage.co/support/#api-key
   - TradingAgents 优势: 更高限额（60 req/min，无日限额）
   - 文档: https://www.alphavantage.co/documentation/

### Data Providers (可选替代)
1. **yfinance** (免费):
   - 用途: 股票价格、技术指标
   - 无需 API key
   - 文档: https://github.com/ranaroussi/yfinance

2. **Google News** (可选):
   - 用途: 新闻数据替代源
   - 配置: `data_vendors.news_data = "google"`

3. **Local Data Vendor** (开发中):
   - 用途: 离线回测，Tauric TradingDB 数据集
   - 状态: 即将发布

### Infrastructure Services
1. **PostgreSQL**:
   - 用途: 持久化任务状态、分析结果、用户数据
   - 版本: 14+

2. **Redis**:
   - 用途: Celery broker/backend，实时进度发布订阅
   - 版本: 5.0+

3. **Docker**:
   - 用途: 服务编排和部署
   - 文件: `docker/compose/docker-compose.yml`

### Development Services
1. **Flower**:
   - 用途: Celery 任务监控 UI
   - 访问: http://localhost:5555

2. **Vercel** (可选):
   - 用途: 前端部署
   - 配置: 参考 `frontend/README.md`

### Community & Support
1. **Discord**: https://discord.com/invite/hk9PGKShPK
2. **X/Twitter**: https://x.com/TauricResearch
3. **GitHub**: https://github.com/TauricResearch/TradingAgents
4. **Paper**: https://arxiv.org/abs/2412.20138
