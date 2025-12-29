# TradingAgents Web API 规范文档

## 1. 概述

本文档描述了 TradingAgents Web Interface 的 RESTful API 和 WebSocket 接口规范。所有 API 均基于 FastAPI 框架，使用 JSON 格式进行数据交换。

### 1.1 基础信息

- **Base URL**: `http://localhost:8000/api/v1`
- **WebSocket URL**: `ws://localhost:8000/api/v1/ws/analysis/{task_id}`
- **Content-Type**: `application/json`
- **字符编码**: UTF-8

### 1.2 通用响应格式

```typescript
// 成功响应
interface SuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

// 错误响应
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string;
}
```

### 1.3 HTTP 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未认证 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 422 | 数据验证失败 |
| 500 | 服务器内部错误 |

---

## 2. 数据模型

### 2.1 股票分析配置

```typescript
interface AnalysisConfig {
  ticker: string;                    // 股票代码，如 "AAPL"
  date: string;                      // 分析日期，格式 YYYY-MM-DD
  analysts: AnalystType[];           // 分析师团队
  research_depth: number;            // 研究深度 1-5
}

type AnalystType = "market" | "social" | "news" | "fundamentals";
```

### 2.2 分析任务

```typescript
interface AnalysisTask {
  task_id: string;
  config: AnalysisConfig;
  status: TaskStatus;
  created_at: string;                // ISO 8601 格式
  updated_at: string;                // ISO 8601 格式
  started_at?: string;               // 开始时间
  completed_at?: string;             // 完成时间
  progress?: TaskProgress;           // 进度信息
}

type TaskStatus = "pending" | "running" | "success" | "failed" | "cancelled";
```

### 2.3 任务进度

```typescript
interface TaskProgress {
  stage: TaskStage;
  progress: number;                  // 0.0 - 1.0
  current_agent?: AgentName;         // 当前执行的agent名称
  agent_status: Record<AgentName, AgentStatus>;  // 所有agent的状态
}

type TaskStage =
  | "analyst_team"
  | "research_team"
  | "trading_team"
  | "risk_management"
  | "portfolio_management";

type AgentStatus = "pending" | "in_progress" | "completed" | "failed";
```

#### Agent 名称与团队归属

系统中定义了5个团队共12个agent，`agent_status`中的key为以下字符串：

```typescript
// Agent名称类型定义（用于agent_status的key）
type AgentName =
  // Analyst Team (分析师团队)
  | "Market Analyst"         // 市场分析师：分析市场趋势和技术指标
  | "Social Analyst"         // 社交分析师：分析社交媒体情绪
  | "News Analyst"           // 新闻分析师：分析最新新闻动态
  | "Fundamentals Analyst"   // 基本面分析师：分析公司基本面
  // Research Team (研究团队)
  | "Bull Researcher"        // 看多研究员：提供乐观/看涨视角
  | "Bear Researcher"        // 看空研究员：提供悲观/看跌视角
  | "Research Manager"       // 研究经理：综合多空观点，做出研究决策
  // Trading Team (交易团队)
  | "Trader"                 // 交易员：制定具体交易计划
  // Risk Management Team (风险管理团队)
  | "Risky Analyst"          // 激进分析师：倾向高风险高收益策略
  | "Neutral Analyst"        // 中性分析师：提供平衡视角
  | "Safe Analyst"           // 保守分析师：倾向低风险稳健策略
  // Portfolio Management Team (投资组合管理团队)
  | "Portfolio Manager";     // 投资组合经理：最终决策者
```

**Agent团队分组表**：

| 团队 | Agent名称 | 说明 | 执行顺序 |
|------|-----------|------|----------|
| **Analyst Team** | Market Analyst | 市场趋势与技术指标分析 | 1 |
| | Social Analyst | 社交媒体情绪分析 | 2 |
| | News Analyst | 新闻动态分析 | 3 |
| | Fundamentals Analyst | 公司基本面分析 | 4 |
| **Research Team** | Bull Researcher | 看涨观点研究 | 5 |
| | Bear Researcher | 看跌观点研究 | 6 |
| | Research Manager | 综合研究决策 | 7 |
| **Trading Team** | Trader | 交易计划制定 | 8 |
| **Risk Management Team** | Risky Analyst | 激进风险评估 | 9 |
| | Neutral Analyst | 中性风险评估 | 10 |
| | Safe Analyst | 保守风险评估 | 11 |
| **Portfolio Management Team** | Portfolio Manager | 最终投资决策 | 12 |

**与`TaskStage`的对应关系**：

| TaskStage | 对应Agent |
|-----------|-----------|
| `analyst_team` | Market Analyst, Social Analyst, News Analyst, Fundamentals Analyst |
| `research_team` | Bull Researcher, Bear Researcher, Research Manager |
| `trading_team` | Trader |
| `risk_management` | Risky Analyst, Neutral Analyst, Safe Analyst |
| `portfolio_management` | Portfolio Manager |

### 2.4 分析报告

```typescript
interface AnalysisReports {
  market_report?: string;            // 市场分析报告 (Markdown)
  sentiment_report?: string;         // 社交情绪报告 (Markdown)
  news_report?: string;              // 新闻分析报告 (Markdown)
  fundamentals_report?: string;      // 基本面分析报告 (Markdown)
  investment_plan?: string;          // 投资计划 (Markdown)
  trader_investment_plan?: string;   // 交易员投资计划 (Markdown)
  final_trade_decision?: string;     // 最终交易决策 (Markdown)
  recommendation?: string;           // 投资建议
  risk_level?: string;               // 风险等级: "low" | "medium" | "high"
  confidence_score?: number;         // 置信度 0.0-1.0
  company_of_interest?: string;      // 目标公司代码
  trade_date?: string;               // 交易日期 ISO 8601
}
```

### 2.5 历史记录项

```typescript
interface HistoryItem {
  task_id: string;
  ticker: string;
  date: string;
  created_at: string;
  status: TaskStatus;
  summary: string;                   // 最终决策摘要
  analysts: AnalystType[];
  research_depth: number;
  recommendation?: string;           // 投资建议
}
```

### 2.6 分页响应

```typescript
interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}
```

---

## 3. RESTful API

### 3.1 分析任务管理

#### 3.1.1 启动分析任务

**接口**: `POST /analysis/start`

**描述**: 启动一个新的股票分析任务

**请求体**:
```typescript
{
  ticker: "AAPL",
  date: "2025-12-15",
  analysts: ["market", "social", "news", "fundamentals"],
  research_depth: 3
}
```

**响应** (201 Created):
```typescript
{
  "success": true,
  "data": {
    "task_id": "task_123456789",
    "status": "pending",
    "config": {
      "ticker": "AAPL",
      "date": "2025-12-15",
      "analysts": ["market", "social", "news", "fundamentals"],
      "research_depth": 3
    },
    "created_at": "2025-12-15T10:00:00Z"
  },
  "message": "分析任务已启动"
}
```

**错误响应** (400 Bad Request):
```typescript
{
  "success": false,
  "error": {
    "code": "INVALID_TICKER",
    "message": "股票代码格式不正确",
    "details": {
      "field": "ticker",
      "value": "INVALID"
    }
  },
  "timestamp": "2025-12-15T10:00:00Z"
}
```

**验证规则**:
- `ticker`: 必填，1-10 个字母，不区分大小写
- `date`: 必填，格式 YYYY-MM-DD，不能是未来日期
- `analysts`: 必填，至少选择一个，可选值见 AnalystType
- `research_depth`: 必填，1-5 的整数

#### 3.1.2 停止分析任务

**接口**: `POST /analysis/stop/{task_id}`

**描述**: 停止正在运行的分析任务

**路径参数**:
- `task_id`: 任务ID

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "task_id": "task_123456789",
    "status": "cancelled"
  },
  "message": "任务已停止"
}
```

#### 3.1.3 查询分析状态

**接口**: `GET /analysis/status/{task_id}`

**描述**: 查询指定任务的分析状态和进度

**路径参数**:
- `task_id`: 任务ID

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "task_id": "task_123456789",
    "config": {
      "ticker": "AAPL",
      "date": "2025-12-15",
      "analysts": ["market", "social", "news", "fundamentals"],
      "research_depth": 3
    },
    "status": "running",
    "created_at": "2025-12-15T10:00:00Z",
    "started_at": "2025-12-15T10:00:05Z",
    "updated_at": "2025-12-15T10:05:00Z",
    "progress": {
      "stage": "research_team",
      "progress": 45,
      "current_step": "Bull Researcher 正在分析",
      "agent_status": {
        "Market Analyst": "completed",
        "Social Analyst": "completed",
        "News Analyst": "completed",
        "Fundamentals Analyst": "completed",
        "Bull Researcher": "in_progress",
        "Bear Researcher": "pending",
        "Research Manager": "pending",
        "Trader": "pending",
        "Risky Analyst": "pending",
        "Neutral Analyst": "pending",
        "Safe Analyst": "pending",
        "Portfolio Manager": "pending"
      }
    },
    "request_params": null,            // 请求参数 JSON
    "message": "任务状态: running"
  }
}
```

#### 3.1.4 获取分析结果

**接口**: `GET /analysis/result/{task_id}`

**描述**: 获取指定任务的完整分析结果

**路径参数**:
- `task_id`: 任务ID

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "task_id": "task_123456789",
    "status": "success",
    "completed_at": "2025-12-15T10:30:00Z",
    "final_decision": "建议买入 AAPL，目标价 $200",
    "summary": "经过全面的多维度分析，...",
    "recommendation": "STRONG_BUY",           // 投资建议
    "risk_level": "medium",                    // 风险等级
    "confidence_score": 0.85,                  // 置信度 0-1
    "company_of_interest": "AAPL",             // 目标公司
    "trade_date": "2025-12-20T00:00:00Z",      // 交易日期
    "market_report": "# 市场分析报告\n...",    // Markdown
    "sentiment_report": "# 社交情绪报告\n...", // Markdown
    "news_report": "# 新闻分析报告\n...",      // Markdown
    "fundamentals_report": "# 基本面报告\n...", // Markdown
    "investment_plan": "# 投资计划\n...",      // Markdown
    "trader_investment_plan": "# 交易计划\n...", // Markdown
    "investment_debate_state": {               // 投资辩论状态
      "bull_history": "...",
      "bear_history": "...",
      "history": "...",
      "current_response": "...",
      "judge_decision": "BUY",
      "count": 3
    },
    "risk_debate_state": {                     // 风险辩论状态
      "risky_history": "...",
      "safe_history": "...",
      "neutral_history": "...",
      "history": "...",
      "latest_speaker": "Safe Analyst",
      "current_risky_response": "...",
      "judge_decision": "中等风险",
      "count": 3
    },
    "messages": [                              // 消息历史
      {"role": "user", "content": "分析 AAPL"},
      {"role": "assistant", "content": "好的，开始分析..."}
    ],
    "created_at": "2025-12-15T10:00:00Z"
  }
}
```

#### 3.1.5 获取任务列表

**接口**: `GET /analysis/tasks`

**描述**: 获取所有分析任务列表，支持筛选和分页（包括待处理、运行中、已完成等所有状态的任务）

**查询参数**:
- `page`: 页码，从 1 开始（默认: 1）
- `limit`: 每页数量（默认: 20，最大: 100）
- `ticker`: 按股票代码筛选（可选）
- `status`: 按状态筛选，可选值：pending, running, success, failed, cancelled（可选）
- `date_from`: 开始日期，格式 YYYY-MM-DD（可选）
- `date_to`: 结束日期，格式 YYYY-MM-DD（可选）

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "items": [
      {
        "task_id": "task_123456789",
        "config": {
          "ticker": "AAPL",
          "date": "2025-12-15",
          "analysts": ["market", "social", "news", "fundamentals"],
          "research_depth": 3
        },
        "status": "running",
        "created_at": "2025-12-15T10:00:00Z",
        "updated_at": "2025-12-15T10:05:00Z",
        "started_at": "2025-12-15T10:00:05Z",
        "completed_at": null,
        "recommendation": null,                  // 投资建议（完成后有值）
        "progress": {
          "stage": "research_team",
          "progress": 45,
          "current_step": "Bull Researcher 正在分析",
          "agent_status": {
            "Market Analyst": "completed",
            "Social Analyst": "completed",
            "News Analyst": "completed",
            "Fundamentals Analyst": "completed",
            "Bull Researcher": "in_progress",
            "Bear Researcher": "pending",
            "Research Manager": "pending",
            "Trader": "pending",
            "Risky Analyst": "pending",
            "Neutral Analyst": "pending",
            "Safe Analyst": "pending",
            "Portfolio Manager": "pending"
          }
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "total_pages": 5
    }
  }
}
```

### 3.2 历史记录

#### 3.2.1 获取历史记录列表

**接口**: `GET analysis/history`

**描述**: 获取历史分析任务列表，支持筛选和分页

**查询参数**:
- `page`: 页码，从 1 开始（默认: 1）
- `limit`: 每页数量（默认: 20，最大: 100）
- `ticker`: 按股票代码筛选（可选）
- `date_from`: 开始日期，格式 YYYY-MM-DD（可选）
- `date_to`: 结束日期，格式 YYYY-MM-DD（可选）
- `status`: 按状态筛选，可选值：pending, running, success, failed, cancelled（可选）

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "items": [
      {
        "task_id": "task_123456789",
        "ticker": "AAPL",
        "date": "2025-12-15",
        "created_at": "2025-12-15T10:00:00Z",
        "status": "success",
        "summary": "建议买入 AAPL，目标价 $200",
        "recommendation": "STRONG_BUY",           // 投资建议
        "analysts": ["market", "social", "news", "fundamentals"],
        "research_depth": 3
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "total_pages": 5
    }
  }
}
```

### 3.3 LLM 配置管理

#### 3.3.1 获取所有 LLM 提供商和模型

**接口**: `GET /llm/providers`

**描述**: 获取所有支持的 LLM 提供商、模型列表及元数据

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "providers": [
      {
        "id": "openai",
        "name": "OpenAI",
        "base_url": "https://api.openai.com/v1",
        "description": "OpenAI GPT 模型系列",
        "requires_api_key": true,
        "models": {
          "quick_thinking": [
            {
              "id": "gpt-4.1-nano",
              "name": "gpt-4.1-nano",
              "description": "Fast and efficient for quick tasks",
              "context_length": 128000,
              "cost_tier": "low"
            },
            {
              "id": "gpt-4.1-nano",
              "name": "GPT-4.1-nano",
              "description": "Ultra-lightweight model for basic operations",
              "context_length": 128000,
              "cost_tier": "lowest"
            },
            {
              "id": "gpt-4.1-mini",
              "name": "GPT-4.1-mini",
              "description": "Compact model with good performance",
              "context_length": 128000,
              "cost_tier": "low"
            },
            {
              "id": "gpt-4o",
              "name": "GPT-4o",
              "description": "Standard model with solid capabilities",
              "context_length": 128000,
              "cost_tier": "medium"
            }
          ],
          "deep_thinking": [
            {
              "id": "gpt-4.1-mini",
              "name": "gpt-4.1-mini",
              "description": "Specialized reasoning model (compact)",
              "context_length": 200000,
              "cost_tier": "medium"
            },
            {
              "id": "o3-mini",
              "name": "o3-mini",
              "description": "Advanced reasoning model (lightweight)",
              "context_length": 200000,
              "cost_tier": "high"
            },
            {
              "id": "o3",
              "name": "o3",
              "description": "Full advanced reasoning model",
              "context_length": 200000,
              "cost_tier": "highest"
            },
            {
              "id": "o1",
              "name": "o1",
              "description": "Premier reasoning and problem-solving model",
              "context_length": 200000,
              "cost_tier": "highest"
            }
          ]
        }
      },
      {
        "id": "anthropic",
        "name": "Anthropic",
        "base_url": "https://api.anthropic.com/",
        "description": "Claude 模型系列",
        "requires_api_key": true,
        "models": {
          "quick_thinking": [
            {
              "id": "claude-3-5-haiku-latest",
              "name": "Claude Haiku 3.5",
              "description": "Fast inference and standard capabilities",
              "context_length": 200000,
              "cost_tier": "low"
            },
            {
              "id": "claude-3-5-sonnet-latest",
              "name": "Claude Sonnet 3.5",
              "description": "Highly capable standard model",
              "context_length": 200000,
              "cost_tier": "medium"
            },
            {
              "id": "claude-3-7-sonnet-latest",
              "name": "Claude Sonnet 3.7",
              "description": "Exceptional hybrid reasoning and agentic capabilities",
              "context_length": 200000,
              "cost_tier": "high"
            },
            {
              "id": "claude-sonnet-4-0",
              "name": "Claude Sonnet 4",
              "description": "High performance and excellent reasoning",
              "context_length": 200000,
              "cost_tier": "high"
            }
          ],
          "deep_thinking": [
            {
              "id": "claude-opus-4-0",
              "name": "Claude Opus 4",
              "description": "Most powerful Anthropic model",
              "context_length": 200000,
              "cost_tier": "highest"
            }
          ]
        }
      },
      {
        "id": "google",
        "name": "Google",
        "base_url": "https://generativelanguage.googleapis.com/v1",
        "description": "Gemini 模型系列",
        "requires_api_key": true,
        "models": {
          "quick_thinking": [
            {
              "id": "gemini-2.0-flash-lite",
              "name": "Gemini 2.0 Flash-Lite",
              "description": "Cost efficiency and low latency",
              "context_length": 1000000,
              "cost_tier": "low"
            },
            {
              "id": "gemini-2.0-flash",
              "name": "Gemini 2.0 Flash",
              "description": "Next generation features, speed, and thinking",
              "context_length": 1000000,
              "cost_tier": "medium"
            },
            {
              "id": "gemini-2.5-flash-preview-05-20",
              "name": "Gemini 2.5 Flash",
              "description": "Adaptive thinking, cost efficiency",
              "context_length": 1000000,
              "cost_tier": "medium"
            }
          ],
          "deep_thinking": [
            {
              "id": "gemini-2.5-pro-preview-06-05",
              "name": "Gemini 2.5 Pro",
              "description": "Most capable Gemini model",
              "context_length": 2000000,
              "cost_tier": "highest"
            }
          ]
        }
      },
      {
        "id": "openrouter",
        "name": "OpenRouter",
        "base_url": "https://openrouter.ai/api/v1",
        "description": "统一访问多种开源和商业模型",
        "requires_api_key": true,
        "models": {
          "quick_thinking": [
            {
              "id": "meta-llama/llama-4-scout:free",
              "name": "Meta: Llama 4 Scout",
              "description": "Latest Llama model",
              "context_length": 128000,
              "cost_tier": "lowest"
            },
            {
              "id": "meta-llama/llama-3.3-8b-instruct:free",
              "name": "Meta: Llama 3.3 8B Instruct",
              "description": "A lightweight and ultra-fast variant",
              "context_length": 128000,
              "cost_tier": "lowest"
            },
            {
              "id": "google/gemini-2.0-flash-exp:free",
              "name": "Gemini 2.0 Flash Experimental",
              "description": "Faster time to first token",
              "context_length": 1000000,
              "cost_tier": "lowest"
            }
          ],
          "deep_thinking": [
            {
              "id": "deepseek/deepseek-chat-v3-0324:free",
              "name": "DeepSeek V3",
              "description": "A 685B-parameter, mixture-of-experts model",
              "context_length": 128000,
              "cost_tier": "lowest"
            }
          ]
        }
      },
      {
        "id": "ollama",
        "name": "Ollama",
        "base_url": "http://localhost:11434/v1",
        "description": "本地运行的大语言模型",
        "requires_api_key": false,
        "models": {
          "quick_thinking": [
            {
              "id": "llama3.1",
              "name": "Llama 3.1",
              "description": "本地运行的 Llama 模型",
              "context_length": 128000,
              "cost_tier": "free"
            },
            {
              "id": "llama3.2",
              "name": "Llama 3.2",
              "description": "本地运行的 Llama 模型",
              "context_length": 128000,
              "cost_tier": "free"
            }
          ],
          "deep_thinking": [
            {
              "id": "qwen3",
              "name": "Qwen3",
              "description": "本地运行的中文优化模型",
              "context_length": 128000,
              "cost_tier": "free"
            }
          ]
        }
      }
    ]
  }
}
```

#### 3.3.2 获取系统配置

**接口**: `GET /system/config`

**描述**: 获取系统当前配置

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "default_ticker": "SPY",
    "default_research_depth": 3,
    "llm_config": {
      "provider": "openai",
      "quick_think_model": "gpt-4.1-nano",
      "deep_think_model": "gpt-4.1-mini",
      "backend_url": "https://api.openai.com/v1"
    },
    "llm_provider_capabilities": {
      "providers": ["openai", "anthropic", "google", "openrouter", "ollama"],
      "supports_local": true,
      "supports_cloud": true
    },
    "available_analysts": [
      {
        "id": "market",
        "name": "市场分析师",
        "description": "分析市场趋势和技术指标"
      },
      {
        "id": "social",
        "name": "社交情绪分析师",
        "description": "分析社交媒体情绪"
      },
      {
        "id": "news",
        "name": "新闻分析师",
        "description": "分析最新新闻动态"
      },
      {
        "id": "fundamentals",
        "name": "基本面分析师",
        "description": "分析公司基本面"
      }
    ],
    "api_keys_configured": {
      "openai": true,
      "anthropic": false,
      "google": false,
      "openrouter": false,
      "ollama": true
    }
  }
}
```

#### 3.3.3 更新系统配置

**接口**: `PUT /system/config`

**描述**: 更新系统配置（仅限非敏感参数）

**请求体**:
```typescript
{
  "default_ticker": "MSFT",
  "default_research_depth": 4
}
```

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "default_ticker": "MSFT",
    "default_research_depth": 4,
    "llm_config": {
      "provider": "openai",
      "quick_think_model": "gpt-4.1-nano",
      "deep_think_model": "gpt-4.1-mini",
      "backend_url": "https://api.openai.com/v1"
    }
  },
  "message": "配置已更新"
}
```

#### 3.3.4 更新 LLM 配置

**接口**: `PUT /system/config/llm`

**描述**: 更新 LLM 提供商和模型配置

**请求体**:
```typescript
{
  "provider": "openai",
  "quick_think_model": "gpt-4.1-nano",
  "deep_think_model": "gpt-4.1-mini",
  "backend_url": "https://api.openai.com/v1"
}
```

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "llm_config": {
      "provider": "openai",
      "quick_think_model": "gpt-4.1-nano",
      "deep_think_model": "gpt-4.1-mini",
      "backend_url": "https://api.openai.com/v1"
    }
  },
  "message": "LLM 配置已更新"
}
```

#### 3.3.5 配置 API 密钥

**接口**: `POST /system/config/api-keys`

**描述**: 配置 LLM 提供商的 API 密钥

**请求体**:
```typescript
{
  "provider": "openai",
  "api_key": "sk-xxxxx",
  "base_url": "https://api.openai.com/v1",  // 可选，覆盖默认值
  "test_connection": true                    // 可选，测试连接
}
```

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "provider": "openai",
    "configured": true,
    "connection_tested": true,
    "test_result": {
      "status": "success",
      "response_time_ms": 150,
      "model_accessible": true
    }
  },
  "message": "API 密钥配置成功"
}
```

#### 3.3.6 测试 LLM 连接

**接口**: `POST /system/config/llm/test`

**描述**: 测试当前 LLM 配置是否可用

**请求体**:
```typescript
{
  "provider": "openai",
  "model": "gpt-4.1-nano",  // 可选，指定模型
  "test_type": "basic"     // basic | quick_think | deep_think
}
```

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "test_result": {
      "status": "success",
      "response_time_ms": 850,
      "model": "gpt-4.1-nano",
      "token_usage": {
        "input_tokens": 15,
        "output_tokens": 120
      },
      "capabilities": {
        "supports_function_calling": true,
        "max_context_length": 128000
      }
    }
  },
  "message": "连接测试成功"
}
```

#### 3.3.7 获取使用量统计

**接口**: `GET /llm/usage`

**描述**: 获取LLM使用量统计和成本分析

**查询参数**:
- `period`: 时间周期，可选值：day, week, month, year（默认: month）
- `provider`: 按提供商筛选（可选）
- `model`: 按模型筛选（可选）

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "period": "month",
    "date_range": {
      "start": "2025-12-01T00:00:00Z",
      "end": "2025-12-31T23:59:59Z"
    },
    "total_usage": {
      "requests": 1250,
      "input_tokens": 2450000,
      "output_tokens": 1850000,
      "estimated_cost_usd": 47.85
    },
    "by_provider": [
      {
        "provider": "openai",
        "requests": 800,
        "input_tokens": 1600000,
        "output_tokens": 1200000,
        "estimated_cost_usd": 32.40
      },
      {
        "provider": "anthropic",
        "requests": 450,
        "input_tokens": 850000,
        "output_tokens": 650000,
        "estimated_cost_usd": 15.45
      }
    ],
    "by_model": [
      {
        "model": "gpt-4.1-nano",
        "requests": 600,
        "input_tokens": 1200000,
        "output_tokens": 900000,
        "estimated_cost_usd": 18.50
      },
      {
        "model": "gpt-4.1-mini",
        "requests": 200,
        "input_tokens": 400000,
        "output_tokens": 300000,
        "estimated_cost_usd": 13.90
      }
    ],
    "daily_usage": [
      {
        "date": "2025-12-01",
        "requests": 45,
        "input_tokens": 85000,
        "output_tokens": 62000,
        "estimated_cost_usd": 1.65
      }
    ]
  }
}
```

#### 3.3.8 获取成本估算

**接口**: `POST /llm/cost-estimate`

**描述**: 估算特定分析任务的成本

**请求体**:
```typescript
{
  "provider": "openai",
  "quick_think_model": "gpt-4.1-nano",
  "deep_think_model": "gpt-4.1-mini",
  "analysts": ["market", "social", "news", "fundamentals"],
  "research_depth": 3,
  "estimated_tokens": {
    "input_per_agent": 15000,
    "output_per_agent": 8000
  }
}
```

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "task_estimate": {
      "total_input_tokens": 60000,
      "total_output_tokens": 32000,
      "total_tokens": 92000,
      "estimated_cost_usd": 2.34
    },
    "breakdown": {
      "quick_thinking": {
        "input_tokens": 24000,
        "output_tokens": 16000,
        "cost_usd": 0.48
      },
      "deep_thinking": {
        "input_tokens": 36000,
        "output_tokens": 16000,
        "cost_usd": 1.86
      }
    },
    "by_agent": [
      {
        "agent": "Market Analyst",
        "stage": "analyst_team",
        "input_tokens": 15000,
        "output_tokens": 8000,
        "cost_usd": 0.30
      }
    ],
    "cost_optimization_tips": [
      "使用研究深度2可以节省约30%的成本",
      "考虑使用本地Ollama模型进行初步筛选"
    ]
  }
}
```

#### 3.3.9 设置预算限制

**接口**: `POST /system/config/budget`

**描述**: 设置月度预算限制和警告阈值

**请求体**:
```typescript
{
  "monthly_budget_usd": 100.0,
  "warning_threshold": 0.8,      // 80%时发出警告
  "hard_limit": true,            // 达到预算时是否停止服务
  "notifications": {
    "email": true,
    "webhook": "https://example.com/notify"
  }
}
```

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "budget_config": {
      "monthly_budget_usd": 100.0,
      "warning_threshold": 0.8,
      "hard_limit": true,
      "current_usage_usd": 47.85,
      "remaining_budget_usd": 52.15,
      "usage_percentage": 47.85,
      "days_remaining": 16,
      "projected_monthly_cost_usd": 89.50
    },
    "notifications": {
      "email": true,
      "webhook": "https://example.com/notify"
    }
  },
  "message": "预算配置已更新"
}
```

#### 3.3.10 获取成本优化建议

**接口**: `GET /llm/optimization-suggestions`

**描述**: 基于当前使用情况获取成本优化建议

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "current_spending": {
      "monthly_usd": 47.85,
      "avg_daily_usd": 1.55
    },
    "optimization_potential": {
      "potential_savings_usd": 15.20,
      "savings_percentage": 31.8
    },
    "suggestions": [
      {
        "type": "model_switch",
        "title": "切换到更经济的模型",
        "description": "将深度思考模型从 gpt-4.1-mini 切换到 o3-mini 可以节省约30%的成本",
        "current_config": {
          "deep_think_model": "gpt-4.1-mini",
          "estimated_cost_usd": 2.34
        },
        "suggested_config": {
          "deep_think_model": "o3-mini",
          "estimated_cost_usd": 1.64
        },
        "impact": {
          "cost_reduction_usd": 0.70,
          "cost_reduction_percentage": 29.9,
          "quality_impact": "轻微下降"
        }
      },
      {
        "type": "provider_switch",
        "title": "考虑使用OpenRouter免费模型",
        "description": "对于简单分析任务，可以考虑使用OpenRouter的免费Llama模型",
        "applicable_tasks": ["market", "social"],
        "potential_savings_usd": 8.50
      },
      {
        "type": "research_depth",
        "title": "调整研究深度",
        "description": "将研究深度从3级降低到2级可以节省约25%的成本",
        "current_depth": 3,
        "suggested_depth": 2,
        "impact": {
          "cost_reduction_usd": 0.59,
          "cost_reduction_percentage": 25.2,
          "quality_impact": "中等下降"
        }
      }
    ],
    "preconfigured_strategies": {
      "low_cost": {
        "name": "低成本策略",
        "description": "使用本地Ollama模型和OpenRouter免费模型",
        "estimated_monthly_cost_usd": 5.00,
        "configuration": {
          "provider": "ollama",
          "quick_think_model": "llama3.1",
          "deep_think_model": "qwen3"
        }
      },
      "balanced": {
        "name": "平衡策略",
        "description": "快速思考使用轻量模型，深度思考使用高级模型",
        "estimated_monthly_cost_usd": 35.00,
        "configuration": {
          "provider": "openai",
          "quick_think_model": "gpt-4.1-nano",
          "deep_think_model": "o3-mini"
        }
      },
      "high_performance": {
        "name": "高性能策略",
        "description": "使用各提供商的最强模型",
        "estimated_monthly_cost_usd": 120.00,
        "configuration": {
          "provider": "openai",
          "quick_think_model": "gpt-4o",
          "deep_think_model": "o1"
        }
      }
    }
  }
}
```

### 3.4 股票数据接口

#### 3.4.1 搜索股票

**接口**: `GET /stocks/search`

**描述**: 搜索股票代码和名称

**查询参数**:
- `q`: 搜索关键词（股票代码或名称）
- `limit`: 返回结果数量限制（默认: 10, 最大: 50）

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "items": [
      {
        "symbol": "AAPL",
        "name": "Apple Inc.",
        "exchange": "NASDAQ",
        "type": "stock"
      }
    ]
  },
  "message": "搜索完成"
}
```

#### 3.4.2 获取实时报价

**接口**: `GET /stocks/quote/{symbol}`

**描述**: 获取指定股票的实时报价信息

**路径参数**:
- `symbol`: 股票代码

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "symbol": "AAPL",
    "price": 175.32,
    "change": 2.15,
    "change_percent": 1.24,
    "volume": 45678900,
    "previous_close": 173.17,
    "open": 174.50,
    "high": 176.80,
    "low": 174.20,
    "timestamp": "2025-12-15T16:00:00Z"
  },
  "message": "报价获取成功"
}
```

#### 3.4.3 获取历史数据

**接口**: `GET /stocks/history/{symbol}`

**描述**: 获取指定股票的历史价格数据

**路径参数**:
- `symbol`: 股票代码

**查询参数**:
- `period`: 数据周期（1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max）默认: 1mo
- `interval`: 数据间隔（1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo）默认: 1d

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "symbol": "AAPL",
    "history": [
      {
        "date": "2025-12-15",
        "open": 174.50,
        "high": 176.80,
        "low": 174.20,
        "close": 175.32,
        "volume": 45678900
      }
    ]
  },
  "message": "历史数据获取成功"
}
```

#### 3.4.4 获取技术指标

**接口**: `GET /stocks/indicators/{symbol}`

**描述**: 获取指定股票的技术指标

**路径参数**:
- `symbol`: 股票代码

**查询参数**:
- `period`: 计算周期（默认: 200d）

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "symbol": "AAPL",
    "indicators": {
      "sma_20": 172.45,
      "sma_50": 168.90,
      "ema_12": 174.25,
      "ema_26": 171.80,
      "rsi": 62.3,
      "macd": {
        "macd": 2.45,
        "signal": 1.98,
        "histogram": 0.47
      },
      "bollinger_bands": {
        "upper": 178.50,
        "middle": 175.25,
        "lower": 172.00
      },
      "volume_sma": 52340000
    },
    "timestamp": "2025-12-15T16:00:00Z"
  },
  "message": "技术指标获取成功"
}
```

### 3.5 系统管理接口

#### 3.5.1 查看系统日志

**接口**: `GET /system/logs`

**描述**: 查看系统日志

**查询参数**:
- `level`: 日志级别（debug, info, warning, error）默认: info
- `limit`: 返回日志条数限制（默认: 100, 最大: 1000）
- `offset`: 偏移量，用于分页（默认: 0）
- `start_time`: 开始时间，格式 YYYY-MM-DDTHH:mm:ssZ（可选）
- `end_time`: 结束时间，格式 YYYY-MM-DDTHH:mm:ssZ（可选）

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "logs": [
      {
        "timestamp": "2025-12-15T10:00:00Z",
        "level": "info",
        "message": "系统启动",
        "module": "main",
        "details": {}
      }
    ],
    "pagination": {
      "limit": 100,
      "offset": 0,
      "total": 1
    }
  },
  "message": "日志获取成功"
}
```

#### 3.5.2 健康检查

**接口**: `GET /system/health`

**描述**: 检查系统健康状态

**响应** (200 OK):
```typescript
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-12-15T10:00:00Z",
    "version": "1.0.0",
    "services": {
      "redis": "healthy",
      "celery": "healthy"
    }
  }
}
```

---

## 4. WebSocket API

### 4.1 连接

**接口**: `WebSocket /ws/analysis/{task_id}`

**描述**: 建立 WebSocket 连接以接收实时分析进度和日志

**路径参数**:
- `task_id`: 任务ID

**连接示例**:
```javascript
const ws = new WebSocket('ws://localhost:8000/api/v1/ws/analysis/task_123456789');

ws.onopen = () => {
  console.log('WebSocket 连接已建立');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  handleMessage(message);
};
```

### 4.2 消息格式

所有 WebSocket 消息使用统一格式：

```typescript
interface WSMessage {
  type: WSMessageType;
  timestamp: string;
  task_id: string;
  payload: WSMessagePayload;
}

type WSMessageType =
  | "progress"      // 进度更新
  | "log"          // 日志流
  | "report"       // 报告片段
  | "complete"     // 任务完成
  | "error"        // 错误
  | "heartbeat";   // 心跳
```

### 4.3 消息类型详解

#### 4.3.1 进度更新 (progress)

```typescript
interface ProgressPayload {
  stage: TaskStage;
  progress: number;               // 0 - 100
  current_step?: string;          // 当前执行步骤描述
  agent_status: Record<AgentName, AgentStatus>;
}

{
  "type": "progress",
  "timestamp": "2025-12-15T10:05:00Z",
  "task_id": "task_123456789",
  "payload": {
    "stage": "research_team",
    "progress": 45,
    "current_step": "Bull Researcher 正在分析",
    "agent_status": {
      "Market Analyst": "completed",
      "Social Analyst": "completed",
      "News Analyst": "completed",
      "Fundamentals Analyst": "completed",
      "Bull Researcher": "in_progress",
      "Bear Researcher": "pending",
      "Research Manager": "pending",
      "Trader": "pending",
      "Risky Analyst": "pending",
      "Neutral Analyst": "pending",
      "Safe Analyst": "pending",
      "Portfolio Manager": "pending"
    }
  }
}
```

#### 4.3.2 日志流 (log)

```typescript
interface LogPayload {
  level: "reasoning" | "tool_call" | "system";
  agent: AgentName;              // 执行该日志的agent名称
  content: string;
  tool_call?: {                  // 仅 level="tool_call" 时存在
    name: string;
    args: Record<string, any>;
  };
  timestamp?: string;            // 可选，代理执行的时间戳
}

{
  "type": "log",
  "timestamp": "2025-12-15T10:02:30Z",
  "task_id": "task_123456789",
  "payload": {
    "level": "reasoning",
    "agent": "Market Analyst",
    "content": "分析当前市场趋势..."
  }
}

{
  "type": "log",
  "timestamp": "2025-12-15T10:02:35Z",
  "task_id": "task_123456789",
  "payload": {
    "level": "tool_call",
    "agent": "Market Analyst",
    "content": "调用工具获取股价数据",
    "tool_call": {
      "name": "get_stock_price",
      "args": {
        "ticker": "AAPL",
        "period": "1d"
      }
    }
  }
}
```

#### 4.3.3 报告片段 (report)

```typescript
interface ReportPayload {
  section: ReportSection;
  content: string;               // Markdown 格式
  is_partial: boolean;           // 是否为增量更新
}

type ReportSection =
  | "market_report"
  | "sentiment_report"
  | "news_report"
  | "fundamentals_report"
  | "investment_plan"
  | "trader_investment_plan"
  | "final_trade_decision";

{
  "type": "report",
  "timestamp": "2025-12-15T10:03:00Z",
  "task_id": "task_123456789",
  "payload": {
    "section": "market_report",
    "content": "# 市场分析报告\n\n## 当前市场趋势\n...",
    "is_partial": false
  }
}
```

#### 4.3.4 任务完成 (complete)

```typescript
interface CompletePayload {
  final_decision: string;        // 最终决策摘要
  summary: string;               // 完整总结
  reports: AnalysisReports;      // 完整报告
}

{
  "type": "complete",
  "timestamp": "2025-12-15T10:30:00Z",
  "task_id": "task_123456789",
  "payload": {
    "final_decision": "建议买入 AAPL，目标价 $200",
    "summary": "经过全面的多维度分析...",
    "recommendation": "STRONG_BUY",
    "risk_level": "medium",
    "confidence_score": 0.85,
    "reports": {
      "market_report": "# 市场分析报告\n...",
      "sentiment_report": "# 社交情绪报告\n...",
      "news_report": "# 新闻分析报告\n...",
      "fundamentals_report": "# 基本面报告\n...",
      "investment_plan": "# 投资计划\n...",
      "trader_investment_plan": "# 交易计划\n..."
    }
  }
}
```

#### 4.3.5 错误 (error)

```typescript
interface ErrorPayload {
  code: string;                  // 错误代码
  message: string;               // 错误消息
  recoverable: boolean;          // 是否可恢复
  details?: Record<string, any>; // 错误详情
}

{
  "type": "error",
  "timestamp": "2025-12-15T10:05:00Z",
  "task_id": "task_123456789",
  "payload": {
    "code": "LLM_API_ERROR",
    "message": "OpenAI API 调用失败",
    "recoverable": true,
    "details": {
      "provider": "openai",
      "status_code": 429
    }
  }
}
```

#### 4.3.6 心跳 (heartbeat)

```typescript
interface HeartbeatPayload {
  ping_id: string;               // 心跳ID
}

{
  "type": "heartbeat",
  "timestamp": "2025-12-15T10:00:00Z",
  "task_id": "task_123456789",
  "payload": {
    "ping_id": "hb_12345"
  }
}
```

### 4.4 客户端处理示例

```javascript
class AnalysisWebSocket {
  constructor(taskId) {
    this.taskId = taskId;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
  }

  connect() {
    this.ws = new WebSocket(`ws://localhost:8000/api/v1/ws/analysis/${this.taskId}`);

    this.ws.onopen = () => {
      console.log('WebSocket 连接已建立');
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      this.handleMessage(message);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket 错误:', error);
    };

    this.ws.onclose = () => {
      console.log('WebSocket 连接已关闭');
      this.attemptReconnect();
    };
  }

  handleMessage(message) {
    switch (message.type) {
      case 'progress':
        this.updateProgress(message.payload);
        break;
      case 'log':
        this.appendLog(message.payload);
        break;
      case 'report':
        this.updateReport(message.payload);
        break;
      case 'complete':
        this.handleComplete(message.payload);
        break;
      case 'error':
        this.handleError(message.payload);
        break;
      case 'heartbeat':
        // 可选择响应心跳
        break;
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        console.log(`尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        this.connect();
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('达到最大重连次数，停止重连');
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
```

---

## 5. 错误代码

### 5.1 通用错误码

| 错误代码 | HTTP 状态码 | 描述 |
|---------|------------|------|
| INVALID_REQUEST | 400 | 请求参数无效 |
| VALIDATION_ERROR | 422 | 数据验证失败 |
| UNAUTHORIZED | 401 | 未认证或认证失败 |
| FORBIDDEN | 403 | 权限不足 |
| NOT_FOUND | 404 | 资源不存在 |
| INTERNAL_ERROR | 500 | 服务器内部错误 |

### 5.2 业务错误码

| 错误代码 | HTTP 状态码 | 描述 |
|---------|------------|------|
| INVALID_TICKER | 400 | 股票代码格式不正确 |
| FUTURE_DATE | 400 | 不能分析未来日期 |
| TASK_NOT_FOUND | 404 | 任务不存在 |
| TASK_ALREADY_RUNNING | 409 | 任务已在运行 |
| TASK_ALREADY_COMPLETED | 409 | 任务已完成 |
| CANNOT_STOP_TASK | 400 | 任务无法停止 |
| LLM_API_ERROR | 502 | LLM API 调用失败 |
| LLM_PROVIDER_NOT_FOUND | 404 | LLM 提供商不存在 |
| LLM_MODEL_NOT_FOUND | 404 | 指定的模型不存在 |
| LLM_CONFIG_INVALID | 400 | LLM 配置参数无效 |
| LLM_CONNECTION_FAILED | 502 | 无法连接到 LLM 提供商 |
| LLM_RATE_LIMIT_EXCEEDED | 429 | LLM API 速率限制超出 |
| LLM_USAGE_DATA_NOT_FOUND | 404 | 使用量统计数据不存在 |
| LLM_BUDGET_EXCEEDED | 402 | 超出预算限制 |
| LLM_COST_ESTIMATE_FAILED | 500 | 成本估算失败 |
| LLM_OPTIMIZATION_SUGGESTION_FAILED | 500 | 生成优化建议失败 |
| REDIS_ERROR | 500 | Redis 操作失败 |
| CELERY_ERROR | 500 | Celery 任务执行失败 |
| API_KEY_NOT_CONFIGURED | 400 | 未配置 API 密钥 |
| INVALID_API_KEY | 401 | API 密钥无效 |

---

## 6. 请求限制

### 6.1 速率限制

- **分析任务**: 每分钟最多 10 个请求
- **历史查询**: 每分钟最多 100 个请求
- **WebSocket 连接**: 每个任务最多 5 个并发连接

### 6.2 超时设置

- **HTTP 请求**: 30 秒
- **WebSocket 连接**: 2 小时（空闲 30 分钟自动断开）
- **分析任务**: 最大 2 小时

---

## 7. 认证与安全

### 7.1 API 密钥认证（可选）

如果启用认证，需要在请求头中包含 API 密钥：

```
Authorization: Bearer YOUR_API_KEY
```

### 7.2 WebSocket 认证（可选）

如果启用认证，WebSocket 连接需要携带 token：

```
ws://localhost:8000/api/v1/ws/analysis/{task_id}?token=YOUR_TOKEN
```

### 7.3 安全建议

1. 生产环境启用 HTTPS
2. 使用强密码和定期轮换 API 密钥
3. 限制 API 访问速率
4. 定期审计访问日志
5. 对敏感数据进行加密存储

---

## 8. 示例

### 8.1 启动分析任务示例

**请求**:
```bash
curl -X POST http://localhost:8000/api/v1/analysis/start \
  -H "Content-Type: application/json" \
  -d '{
    "ticker": "AAPL",
    "date": "2025-12-15",
    "analysts": ["market", "social", "news", "fundamentals"],
    "research_depth": 3
  }'
```

**响应**:
```json
{
  "success": true,
  "data": {
    "task_id": "task_1734240000",
    "status": "pending",
    "config": {
      "ticker": "AAPL",
      "date": "2025-12-15",
      "analysts": ["market", "social", "news", "fundamentals"],
      "research_depth": 3
    },
    "created_at": "2025-12-15T10:00:00Z"
  },
  "message": "分析任务已启动"
}
```

### 8.2 查询历史记录示例

**请求**:
```bash
curl "http://localhost:8000/api/v1/history?page=1&limit=20&status=success"
```

**响应**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "task_id": "task_1734240000",
        "ticker": "AAPL",
        "date": "2025-12-15",
        "created_at": "2025-12-15T10:00:00Z",
        "status": "success",
        "summary": "建议买入 AAPL，目标价 $200",
        "recommendation": "STRONG_BUY",
        "analysts": ["market", "social", "news", "fundamentals"],
        "research_depth": 3
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "total_pages": 1
    }
  }
}
```

### 8.3 更新 LLM 配置示例

**请求**:
```bash
curl -X PUT http://localhost:8000/api/v1/config/llm \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "anthropic",
    "quick_think_model": "claude-3-5-haiku-latest",
    "deep_think_model": "claude-3-7-sonnet-latest",
    "backend_url": "https://api.anthropic.com/"
  }'
```

**响应**:
```json
{
  "success": true,
  "data": {
    "llm_config": {
      "provider": "anthropic",
      "quick_think_model": "claude-3-5-haiku-latest",
      "deep_think_model": "claude-3-7-sonnet-latest",
      "backend_url": "https://api.anthropic.com/"
    }
  },
  "message": "LLM 配置已更新"
}
```

### 8.4 测试 LLM 连接示例

**请求**:
```bash
curl -X POST http://localhost:8000/api/v1/config/llm/test \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "openai",
    "model": "gpt-4.1-nano",
    "test_type": "basic"
  }'
```

**响应**:
```json
{
  "success": true,
  "data": {
    "test_result": {
      "status": "success",
      "response_time_ms": 850,
      "model": "gpt-4.1-nano",
      "token_usage": {
        "input_tokens": 15,
        "output_tokens": 120
      },
      "capabilities": {
        "supports_function_calling": true,
        "max_context_length": 128000
      }
    }
  },
  "message": "连接测试成功"
}
```

### 8.5 获取使用量统计示例

**请求**:
```bash
curl "http://localhost:8000/api/v1/llm/usage?period=month&provider=openai"
```

**响应**:
```json
{
  "success": true,
  "data": {
    "period": "month",
    "total_usage": {
      "requests": 800,
      "input_tokens": 1600000,
      "output_tokens": 1200000,
      "estimated_cost_usd": 32.40
    },
    "by_model": [
      {
        "model": "gpt-4.1-nano",
        "requests": 600,
        "input_tokens": 1200000,
        "output_tokens": 900000,
        "estimated_cost_usd": 18.50
      }
    ]
  }
}
```

### 8.6 成本估算示例

**请求**:
```bash
curl -X POST http://localhost:8000/api/v1/llm/cost-estimate \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "openai",
    "quick_think_model": "gpt-4.1-nano",
    "deep_think_model": "gpt-4.1-mini",
    "analysts": ["market", "social", "news", "fundamentals"],
    "research_depth": 3
  }'
```

**响应**:
```json
{
  "success": true,
  "data": {
    "task_estimate": {
      "total_input_tokens": 60000,
      "total_output_tokens": 32000,
      "total_tokens": 92000,
      "estimated_cost_usd": 2.34
    },
    "breakdown": {
      "quick_thinking": {
        "input_tokens": 24000,
        "output_tokens": 16000,
        "cost_usd": 0.48
      },
      "deep_thinking": {
        "input_tokens": 36000,
        "output_tokens": 16000,
        "cost_usd": 1.86
      }
    },
    "cost_optimization_tips": [
      "使用研究深度2可以节省约30%的成本",
      "考虑使用本地Ollama模型进行初步筛选"
    ]
  }
}
```

### 8.7 设置预算示例

**请求**:
```bash
curl -X POST http://localhost:8000/api/v1/config/budget \
  -H "Content-Type: application/json" \
  -d '{
    "monthly_budget_usd": 100.0,
    "warning_threshold": 0.8,
    "hard_limit": true
  }'
```

**响应**:
```json
{
  "success": true,
  "data": {
    "budget_config": {
      "monthly_budget_usd": 100.0,
      "warning_threshold": 0.8,
      "hard_limit": true,
      "current_usage_usd": 47.85,
      "remaining_budget_usd": 52.15,
      "usage_percentage": 47.85,
      "days_remaining": 16,
      "projected_monthly_cost_usd": 89.50
    }
  },
  "message": "预算配置已更新"
}
```

### 8.8 获取成本优化建议示例

**请求**:
```bash
curl "http://localhost:8000/api/v1/llm/optimization-suggestions"
```

**响应**:
```json
{
  "success": true,
  "data": {
    "current_spending": {
      "monthly_usd": 47.85,
      "avg_daily_usd": 1.55
    },
    "optimization_potential": {
      "potential_savings_usd": 15.20,
      "savings_percentage": 31.8
    },
    "suggestions": [
      {
        "type": "model_switch",
        "title": "切换到更经济的模型",
        "description": "将深度思考模型从 gpt-4.1-mini 切换到 o3-mini 可以节省约30%的成本",
        "impact": {
          "cost_reduction_usd": 0.70,
          "cost_reduction_percentage": 29.9,
          "quality_impact": "轻微下降"
        }
      }
    ],
    "preconfigured_strategies": {
      "low_cost": {
        "name": "低成本策略",
        "estimated_monthly_cost_usd": 5.00,
        "configuration": {
          "provider": "ollama",
          "quick_think_model": "llama3.1",
          "deep_think_model": "qwen3"
        }
      }
    }
  }
}
```

### 8.9 Python WebSocket 客户端示例

```python
import asyncio
import websockets
import json

async def listen_to_analysis(task_id):
    uri = f"ws://localhost:8000/api/v1/ws/analysis/{task_id}"

    async with websockets.connect(uri) as websocket:
        print(f"已连接到任务 {task_id}")

        async for message in websocket:
            data = json.loads(message)
            message_type = data.get("type")

            if message_type == "progress":
                progress = data["payload"]
                print(f"进度: {progress['stage']} - {progress['progress']:.0%}")

            elif message_type == "log":
                log = data["payload"]
                print(f"[{log['agent']}] {log['content']}")

            elif message_type == "complete":
                print("分析完成!")
                print(f"决策: {data['payload']['final_decision']}")
                break

            elif message_type == "error":
                print(f"错误: {data['payload']['message']}")

# 使用示例
asyncio.run(listen_to_analysis("task_1734240000"))
```

### 8.10 JavaScript WebSocket 客户端示例

```javascript
const taskId = 'task_1734240000';
const ws = new WebSocket(`ws://localhost:8000/api/v1/ws/analysis/${taskId}`);

ws.onopen = () => {
  console.log('已连接到任务', taskId);
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  const { type, payload } = data;

  switch (type) {
    case 'progress':
      console.log(`进度: ${payload.stage} - ${(payload.progress * 100).toFixed(0)}%`);
      updateProgressUI(payload);
      break;

    case 'log':
      console.log(`[${payload.agent}] ${payload.content}`);
      appendLog(payload);
      break;

    case 'report':
      updateReport(payload.section, payload.content);
      break;

    case 'complete':
      console.log('分析完成!');
      console.log('决策:', payload.final_decision);
      showCompleteSummary(payload);
      ws.close();
      break;

    case 'error':
      console.error('错误:', payload.message);
      showError(payload);
      break;
  }
};

ws.onerror = (error) => {
  console.error('WebSocket 错误:', error);
};

ws.onclose = () => {
  console.log('连接已关闭');
};
```

---

## 9. 版本历史

| 版本 | 日期 | 更新内容 |
|------|------|---------|
| 1.1.0 | 2025-12-15 | 详细化LLM配置选项：<br/>- 新增获取使用量统计接口（GET /llm/usage）<br/>- 新增成本估算接口（POST /llm/cost-estimate）<br/>- 新增预算设置接口（POST /config/budget）<br/>- 新增成本优化建议接口（GET /llm/optimization-suggestions）<br/>- 新增6个LLM相关错误码<br/>- 完善多提供商架构支持 |
| 1.0.0 | 2025-12-15 | 初始版本：基础API接口、WebSocket通信、LLM配置管理 |
