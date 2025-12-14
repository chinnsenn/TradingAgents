# API 设计规范

## 1. API 概述

本文档定义 TradingAgents Web Interface 的 RESTful API 和 WebSocket 接口规范。所有 API 均基于 FastAPI 框架，使用 JSON 格式进行数据交换。

### 1.1 基础信息

- **Base URL**：`http://localhost:8000`
- **API 版本**：`v1`
- **协议**：HTTP/1.1, HTTP/2, WebSocket
- **内容类型**：`application/json`
- **字符编码**：UTF-8

### 1.2 通用响应格式

#### 成功响应

```json
{
  "success": true,
  "data": {
    // 具体数据
  },
  "message": "操作成功"
}
```

#### 错误响应

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述",
    "details": {
      // 错误详细信息
    }
  },
  "request_id": "唯一请求ID"
}
```

### 1.3 HTTP 状态码

| 状态码 | 说明 | 场景 |
|--------|------|------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证 |
| 403 | Forbidden | 无权限 |
| 404 | Not Found | 资源不存在 |
| 422 | Unprocessable Entity | 请求格式正确但语义错误 |
| 429 | Too Many Requests | 请求频率过高 |
| 500 | Internal Server Error | 服务器内部错误 |
| 503 | Service Unavailable | 服务不可用 |

## 2. RESTful API

### 2.1 分析任务管理

#### 2.1.1 启动分析任务

**接口**：`POST /api/v1/analysis/start`

**描述**：启动一个新的股票分析任务

**请求体**：

```json
{
  "ticker": "SPY",
  "date": "2024-12-14",
  "analyst_teams": ["market", "social", "news", "fundamentals"],
  "research_depth": 3,
  "config": {
    "deep_think_llm": "o4-mini",
    "quick_think_llm": "gpt-4o-mini",
    "max_debate_rounds": 3
  }
}
```

**参数说明**：

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| ticker | string | 是 | - | 股票代码（如 AAPL, SPY） |
| date | string | 是 | - | 分析日期（YYYY-MM-DD） |
| analyst_teams | array[string] | 是 | - | 分析师团队列表 |
| research_depth | integer | 否 | 3 | 研究深度（1-5） |
| config | object | 否 | 默认配置 | LLM 配置 |

**响应**：

```json
{
  "success": true,
  "data": {
    "task_id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "PENDING",
    "created_at": "2024-12-14T10:30:00Z",
    "estimated_duration": 300
  },
  "message": "分析任务已启动"
}
```

**错误代码**：

- `INVALID_TICKER`：无效的股票代码
- `INVALID_DATE`：无效的日期
- `EMPTY_ANALYST_TEAMS`：未选择分析师团队
- `TASK_ALREADY_RUNNING`：该股票日期已有任务在运行

#### 2.1.2 停止分析任务

**接口**：`POST /api/v1/analysis/stop/{task_id}`

**描述**：停止正在运行的分析任务

**路径参数**：

| 参数 | 类型 | 说明 |
|------|------|------|
| task_id | string | 任务 ID |

**响应**：

```json
{
  "success": true,
  "data": {
    "task_id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "REVOKED",
    "stopped_at": "2024-12-14T10:35:00Z"
  },
  "message": "任务已停止"
}
```

#### 2.1.3 查询任务状态

**接口**：`GET /api/v1/analysis/status/{task_id}`

**描述**：查询分析任务的当前状态

**路径参数**：

| 参数 | 类型 | 说明 |
|------|------|------|
| task_id | string | 任务 ID |

**响应**：

```json
{
  "success": true,
  "data": {
    "task_id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "PROGRESS",
    "progress": 0.45,
    "current_stage": "research_team",
    "started_at": "2024-12-14T10:30:00Z",
    "updated_at": "2024-12-14T10:33:00Z",
    "estimated_remaining": 180
  }
}
```

**状态说明**：

| 状态 | 说明 |
|------|------|
| PENDING | 任务已创建，等待执行 |
| STARTED | 任务开始执行 |
| PROGRESS | 任务进行中 |
| SUCCESS | 任务成功完成 |
| FAILURE | 任务执行失败 |
| REVOKED | 任务被手动停止 |
| RETRY | 任务正在重试 |

### 2.2 历史记录管理

#### 2.2.1 获取历史任务列表

**接口**：`GET /api/v1/history`

**描述**：获取历史分析任务列表

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | integer | 否 | 页码（从 1 开始） |
| page_size | integer | 否 | 每页数量（默认 20，最大 100） |
| ticker | string | 否 | 股票代码筛选 |
| status | string | 否 | 状态筛选（success/failure） |
| start_date | string | 否 | 开始日期（YYYY-MM-DD） |
| end_date | string | 否 | 结束日期（YYYY-MM-DD） |
| sort_by | string | 否 | 排序字段（created_at/ticker/status） |
| sort_order | string | 否 | 排序方向（asc/desc，默认 desc） |

**响应**：

```json
{
  "success": true,
  "data": {
    "total": 156,
    "page": 1,
    "page_size": 20,
    "total_pages": 8,
    "items": [
      {
        "task_id": "550e8400-e29b-41d4-a716-446655440000",
        "ticker": "SPY",
        "date": "2024-12-14",
        "status": "SUCCESS",
        "summary": "建议买入，目标价 450",
        "created_at": "2024-12-14T10:30:00Z",
        "duration": 285
      }
    ]
  }
}
```

#### 2.2.2 获取任务详情

**接口**：`GET /api/v1/history/{task_id}`

**描述**：获取特定任务的完整详情和报告

**路径参数**：

| 参数 | 类型 | 说明 |
|------|------|------|
| task_id | string | 任务 ID |

**响应**：

```json
{
  "success": true,
  "data": {
    "task_id": "550e8400-e29b-41d4-a716-446655440000",
    "ticker": "SPY",
    "date": "2024-12-14",
    "status": "SUCCESS",
    "created_at": "2024-12-14T10:30:00Z",
    "started_at": "2024-12-14T10:30:15Z",
    "completed_at": "2024-12-14T10:35:00Z",
    "duration": 285,
    "config": {
      "analyst_teams": ["market", "social", "news", "fundamentals"],
      "research_depth": 3
    },
    "final_decision": "BUY",
    "target_price": 450,
    "confidence": 0.85,
    "reports": {
      "market_report": "# 市场分析报告\n...",
      "sentiment_report": "# 社交情绪报告\n...",
      "news_report": "# 新闻分析报告\n...",
      "fundamentals_report": "# 基本面分析报告\n..."
    },
    "logs": {
      "analyst_team": "完整的分析师团队日志...",
      "research_team": "完整的研究团队日志...",
      "trading_team": "完整的交易团队日志..."
    }
  }
}
```

### 2.3 系统配置管理

#### 2.3.1 获取系统配置

**接口**：`GET /api/v1/config`

**描述**：获取当前系统配置

**响应**：

```json
{
  "success": true,
  "data": {
    "llm_provider": "openai",
    "deep_think_llm": "o4-mini",
    "quick_think_llm": "gpt-4o-mini",
    "max_debate_rounds": 3,
    "default_ticker": "SPY",
    "default_research_depth": 3,
    "data_vendors": {
      "core_stock_apis": "yfinance",
      "technical_indicators": "ta",
      "fundamental_data": "finnhub",
      "news_data": "newsapi"
    }
  }
}
```

#### 2.3.2 更新系统配置

**接口**：`POST /api/v1/config`

**描述**：更新系统配置

**请求体**：

```json
{
  "deep_think_llm": "o4-mini",
  "quick_think_llm": "gpt-4o-mini",
  "max_debate_rounds": 5,
  "default_ticker": "AAPL",
  "default_research_depth": 4
}
```

**响应**：

```json
{
  "success": true,
  "data": {
    "config": {
      "deep_think_llm": "o4-mini",
      "quick_think_llm": "gpt-4o-mini",
      "max_debate_rounds": 5,
      "default_ticker": "AAPL",
      "default_research_depth": 4
    }
  },
  "message": "配置更新成功"
}
```

### 2.4 API 密钥管理

#### 2.4.1 验证 API 密钥

**接口**：`POST /api/v1/config/validate-api-key`

**描述**：验证 API 密钥有效性

**请求体**：

```json
{
  "api_key": "sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```

**响应**：

```json
{
  "success": true,
  "data": {
    "valid": true,
    "provider": "openai",
    "model_access": ["gpt-4o", "gpt-4o-mini", "o4-mini"],
    "rate_limit": {
      "requests_per_minute": 500,
      "tokens_per_day": 1000000
    }
  },
  "message": "API 密钥有效"
}
```

### 2.5 系统健康检查

#### 2.5.1 健康检查

**接口**：`GET /health`

**描述**：系统健康状态检查

**响应**：

```json
{
  "status": "healthy",
  "timestamp": "2024-12-14T10:30:00Z",
  "version": "1.0.0",
  "uptime": 3600,
  "services": {
    "redis": "healthy",
    "celery": "healthy",
    "tradingagents": "healthy"
  }
}
```

## 3. WebSocket 接口

### 3.1 连接

**接口**：`WS /api/v1/ws/analysis/{task_id}`

**描述**：订阅分析任务的实时更新

**连接参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| task_id | string | 是 | 任务 ID |

**示例**：
```
ws://localhost:8000/api/v1/ws/analysis/550e8400-e29b-41d4-a716-446655440000
```

### 3.2 消息格式

#### 3.2.1 消息结构

```json
{
  "type": "log|state_update|error|complete",
  "timestamp": "2024-12-14T10:30:00Z",
  "task_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    // 消息内容
  }
}
```

#### 3.2.2 消息类型

##### log 类型

**用途**：日志消息和代理思考过程

**示例**：

```json
{
  "type": "log",
  "timestamp": "2024-12-14T10:30:15Z",
  "task_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "level": "INFO",
    "agent": "market_analyst",
    "stage": "analyst_team",
    "message": "开始分析市场趋势",
    "details": {
      "ticker": "SPY",
      "current_price": 445.20,
      "indicators": ["SMA", "RSI", "MACD"]
    }
  }
}
```

##### state_update 类型

**用途**：任务状态和进度更新

**示例**：

```json
{
  "type": "state_update",
  "timestamp": "2024-12-14T10:32:00Z",
  "task_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "status": "PROGRESS",
    "progress": 0.45,
    "current_stage": "research_team",
    "stages_completed": ["analyst_team"],
    "estimated_remaining": 180
  }
}
```

##### error 类型

**用途**：错误和异常信息

**示例**：

```json
{
  "type": "error",
  "timestamp": "2024-12-14T10:31:00Z",
  "task_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "code": "API_RATE_LIMIT",
    "message": "OpenAI API 请求频率超限",
    "details": {
      "retry_after": 30
    },
    "recoverable": true
  }
}
```

##### complete 类型

**用途**：任务完成通知

**示例**：

```json
{
  "type": "complete",
  "timestamp": "2024-12-14T10:35:00Z",
  "task_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "status": "SUCCESS",
    "final_decision": "BUY",
    "target_price": 450,
    "confidence": 0.85,
    "duration": 285,
    "reports_summary": {
      "market_report": "完成",
      "sentiment_report": "完成",
      "news_report": "完成",
      "fundamentals_report": "完成"
    }
  }
}
```

## 4. 数据模型

### 4.1 AgentState 模型

基于 `tradingagents/agents/utils/agent_states.py`

```typescript
interface AgentState {
  // 基本信息
  company_of_interest: string;
  trade_date: string;

  // 分析报告
  market_report?: string;
  sentiment_report?: string;
  news_report?: string;
  fundamentals_report?: string;

  // 投资辩论状态
  investment_debate_state?: {
    bull_history: string;
    bear_history: string;
    judge_decision: string;
  };

  // 交易计划
  trader_investment_plan?: string;

  // 风险辩论状态
  risk_debate_state?: {
    risky_history: string;
    safe_history: string;
    judge_decision: string;
  };

  // 最终决策
  final_trade_decision?: string;
}
```

### 4.2 SystemConfig 模型

```typescript
interface SystemConfig {
  llm_provider: 'openai';
  deep_think_llm: string;
  quick_think_llm: string;
  max_debate_rounds: number;
  default_ticker: string;
  default_research_depth: number;
  data_vendors: {
    core_stock_apis: string;
    technical_indicators: string;
    fundamental_data: string;
    news_data: string;
  };
}
```

### 4.3 Task 模型

```typescript
interface Task {
  task_id: string;
  ticker: string;
  date: string;
  status: TaskStatus;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  duration?: number;
  config: {
    analyst_teams: string[];
    research_depth: number;
    llm_config: {
      deep_think_llm: string;
      quick_think_llm: string;
    };
  };
  progress?: number;
  current_stage?: string;
  final_decision?: string;
  summary?: string;
}
```

## 5. 错误代码

| 错误代码 | HTTP 状态码 | 说明 |
|----------|-------------|------|
| INVALID_TICKER | 400 | 无效的股票代码 |
| INVALID_DATE | 400 | 无效的日期格式 |
| INVALID_API_KEY | 400 | API 密钥无效 |
| TASK_NOT_FOUND | 404 | 任务不存在 |
| TASK_ALREADY_RUNNING | 409 | 任务已在运行 |
| TASK_ALREADY_COMPLETED | 409 | 任务已完成 |
| UNAUTHORIZED | 401 | 未认证 |
| FORBIDDEN | 403 | 无权限 |
| RATE_LIMIT_EXCEEDED | 429 | 请求频率超限 |
| SERVICE_UNAVAILABLE | 503 | 服务不可用 |
| INTERNAL_ERROR | 500 | 服务器内部错误 |
| TRADINGAGENTS_ERROR | 500 | tradingagents 框架错误 |
| API_RATE_LIMIT | 503 | 上游 API 频率限制 |

## 6. SDK 和代码示例

### 6.1 JavaScript/TypeScript 客户端

```typescript
// 启动分析任务
const startAnalysis = async (config: AnalysisConfig) => {
  const response = await fetch('/api/v1/analysis/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  return response.json();
};

// WebSocket 订阅
const subscribeToTask = (taskId: string) => {
  const ws = new WebSocket(`ws://localhost:8000/api/v1/ws/analysis/${taskId}`);

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);

    switch (message.type) {
      case 'log':
        console.log(`[${message.data.agent}] ${message.data.message}`);
        break;
      case 'state_update':
        updateProgress(message.data.progress);
        break;
      case 'complete':
        showResults(message.data);
        break;
      case 'error':
        showError(message.data);
        break;
    }
  };

  return ws;
};
```

### 6.2 Python 客户端

```python
import httpx
import websockets
import json

# 启动分析任务
async def start_analysis(config):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            'http://localhost:8000/api/v1/analysis/start',
            json=config
        )
        return response.json()

# WebSocket 订阅
async def subscribe_to_task(task_id):
    uri = f'ws://localhost:8000/api/v1/ws/analysis/{task_id}'
    async with websockets.connect(uri) as websocket:
        async for message in websocket:
            data = json.loads(message)
            print(f"[{data['type']}] {data['data']}")
```

## 7. API 版本控制

### 7.1 版本策略

- **URL 版本控制**：`/api/v1/`, `/api/v2/`
- **向后兼容**：至少保持 2 个版本的 API 可用
- **弃用通知**：提前 6 个月通知 API 弃用
- **响应头**：`API-Version: v1`

### 7.2 版本迁移指南

**从 v1 到 v2 的主要变更**：

1. 字段名称规范化（下划线 → 驼峰）
2. 响应格式标准化
3. 新增字段向后兼容
4. 废弃字段标记为 deprecated

## 8. 限流和配额

### 8.1 限流策略

| 端点 | 限制 |
|------|------|
| POST /api/v1/analysis/start | 10 请求/分钟/用户 |
| GET /api/v1/history | 100 请求/分钟/用户 |
| WebSocket 连接 | 5 连接/用户 |
| 总体 API | 1000 请求/小时/用户 |

### 8.2 限流响应

当超过限流时，返回 429 状态码：

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "请求频率超限",
    "details": {
      "limit": 10,
      "window": 60,
      "retry_after": 30
    }
  }
}
```

## 9. API 测试

### 9.1 OpenAPI 规范

FastAPI 自动生成 OpenAPI 规范文档：

- **Swagger UI**：`http://localhost:8000/docs`
- **ReDoc**：`http://localhost:8000/redoc`

### 9.2 Postman 集合

提供 Postman 集合文件，包含所有 API 的测试用例：

```json
{
  "info": {
    "name": "TradingAgents API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Start Analysis",
      "request": {
        "method": "POST",
        "url": "{{baseUrl}}/api/v1/analysis/start",
        "body": {
          "mode": "raw",
          "raw": "{\"ticker\":\"SPY\",\"date\":\"2024-12-14\"}"
        }
      }
    }
  ]
}
```