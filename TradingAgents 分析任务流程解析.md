## TradingAgents 分析任务流程解析

根据代码分析，以下是完整的分析任务执行链路：

---

### 核心架构概览

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          HTTP POST /analyze                             │
│                    tradingagents/app.py:analyze_stock()                 │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    TradingAgentsGraph.propagate()                       │
│               tradingagents/graph/trading_graph.py                      │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 1: 分析层 (Analyst Layer) - 4 位并行分析师               │   │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐   │   │
│  │  │   Market   │ │  Social    │ │   News     │ │Fundamentals│   │   │
│  │  │  Analyst   │ │  Analyst   │ │  Analyst   │ │  Analyst   │   │   │
│  │  └─────┬──────┘ └─────┬──────┘ └─────┬──────┘ └─────┬──────┘   │   │
│  │        │              │              │              │           │   │
│  │        └──────────────┴──────────────┴──────────────┘           │   │
│  │                           │                                       │   │
│  │                           ▼                                       │   │
│  │              DataFlows: get_stock_data, get_indicators,          │   │
│  │              get_news, get_fundamentals, get_balance_sheet...    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 2: 研究层 (Researcher Layer) - 辩论式推理                │   │
│  │     Bull Researcher ◄──────────────────────► Bear Researcher    │   │
│  │              │                                    │              │   │
│  │              └──────────────┬───────────────────┘              │   │
│  │                             │                                  │   │
│  │                             ▼                                  │   │
│  │                    Research Manager                            │   │
│  │                    → investment_plan                           │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 3: 交易层 (Trader Layer)                                 │   │
│  │                    Trader                                        │   │
│  │              → trader_investment_plan                           │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 4: 风险层 (Risk Layer) - 三方辩论                        │   │
│  │    Risky Analyst ◄──────► Neutral Analyst ◄────► Safe Analyst   │   │
│  │              \                │               /                 │   │
│  │               \               │              /                  │   │
│  │                └──────────────┼─────────────┘                   │   │
│  │                               │                                 │   │
│  │                               ▼                                 │   │
│  │                        Risk Judge                                │   │
│  │                   → final_trade_decision                        │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │              SignalProcessor.process_signal()                    │   │
│  │                   → BUY / HOLD / SELL                           │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 关键文件索引

| 层级 | 文件 | 职责 |
|------|------|------|
| **入口** | `tradingagents/app.py:1-110` | FastAPI 端点，解析请求并调用 `propagate` |
| **编排** | `tradingagents/graph/trading_graph.py` | `TradingAgentsGraph` 类，初始化图结构 |
| **状态** | `tradingagents/graph/propagation.py` | 初始化 `AgentState`，包含 4 份分析报告字段 |
| **图设置** | `tradingagents/graph/setup.py` | 定义所有节点（Analyst/Researcher/Trader/Risk）及边 |
| **条件** | `tradingagents/graph/conditional_logic.py` | `should_continue_debate()` 等流程控制 |
| **信号** | `tradingagents/graph/signal_processing.py` | 从 `final_trade_decision` 提取 BUY/HOLD/SELL |
| **数据源** | `tradingagents/dataflows/interface.py` | Vendor Fallback 路由：Alpha Vantage → YFinance → Local |

---

### 状态流转（AgentState）

```python
{
    "company_of_interest": str,      # 目标股票
    "trade_date": str,               # 交易日期
    
    # Phase 1 输出
    "market_report": str,            # 技术分析
    "sentiment_report": str,         # 社交情绪
    "news_report": str,              # 新闻分析
    "fundamentals_report": str,      # 基本面分析
    
    # Phase 2 输出
    "investment_debate_state": {...}, # 辩论历史
    "investment_plan": str,          # 研究经理决策
    
    # Phase 3 输出
    "trader_investment_plan": str,   # 交易员计划
    
    # Phase 4 输出
    "risk_debate_state": {...},       # 风险辩论历史
    "final_trade_decision": str,     # 最终决策
}
```

---

### 设计哲学（Architecture Insights）

**1. 辩论式推理（Debate Pattern）**
- 多智能体并非简单投票，而是通过 `Bull ↔ Bear` 辩论深化分析
- 每轮辩论产出新的 `investment_plan`，直至 `should_continue_debate()` 返回 False

**2. Vendor Fallback 机制**
```python
route_to_vendor(method, *args, **kwargs)
    ├── 读取 data_vendors / tool_vendors 配置
    ├── 主 Vendor 失败 → 自动降级
    └── 最终返回单结果或拼接多结果
```
数据源优先级可配置，避免单点故障。

**3. 状态分层**
- **分析层**：并行获取数据，各自生成报告
- **研究层**：辩论式整合观点
- **交易层**：生成执行计划
- **风控层**：逆向审视，输出最终决策
