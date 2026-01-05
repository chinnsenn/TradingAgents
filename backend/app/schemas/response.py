"""
统一的API响应格式模型
"""
from typing import Generic, TypeVar, Optional, Dict, Any, List, Union
from pydantic import BaseModel
from datetime import datetime

T = TypeVar('T')

class SuccessResponse(BaseModel, Generic[T]):
    """成功响应格式"""
    success: bool = True
    data: T
    message: Optional[str] = None


class ErrorDetail(BaseModel):
    """错误详情"""
    code: str
    message: str
    details: Optional[Dict[str, Any]] = None


class ErrorResponse(BaseModel):
    """错误响应格式"""
    success: bool = False
    error: ErrorDetail
    timestamp: str = datetime.now().isoformat()


class AnalysisConfig(BaseModel):
    """分析配置"""
    ticker: str
    date: str
    analysts: List[str]
    research_depth: int
    llm_provider: Optional[str] = None
    estimated_cost: Optional[Union[str, float]] = None


class TaskProgress(BaseModel):
    """任务进度"""
    stage: str
    progress: float  # 0.0 - 1.0
    current_agent: Optional[str] = None
    agent_status: Dict[str, str]  # Record<AgentName, AgentStatus>


class AnalysisTask(BaseModel):
    """分析任务"""
    task_id: str
    config: Optional[AnalysisConfig] = None
    status: str  # pending, running, success, failed, cancelled
    created_at: str
    updated_at: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    progress: Optional[int] = None  # 进度百分比（0-100）
    recommendation: Optional[str] = None  # 最终交易建议


class AnalysisReports(BaseModel):
    """分析报告"""
    market_report: Optional[str] = None
    sentiment_report: Optional[str] = None
    news_report: Optional[str] = None
    fundamentals_report: Optional[str] = None
    investment_plan: Optional[str] = None
    trader_investment_plan: Optional[str] = None
    final_trade_decision: Optional[str] = None


class HistoryItem(BaseModel):
    """历史记录项"""
    task_id: str
    ticker: str
    date: str
    created_at: str
    status: str
    summary: Optional[str] = None
    recommendation: Optional[str] = None
    analysts: List[str]
    research_depth: int


class PaginatedStats(BaseModel):
    """分页统计信息"""
    total: int
    pending: int
    running: int
    success: int
    failed: int


class PaginatedResponse(BaseModel, Generic[T]):
    """分页响应"""
    model_config = {"arbitrary_types_allowed": True}

    items: List[T]
    pagination: Dict[str, Union[int, str, PaginatedStats]]


# ==================== 规范化表 Schema ====================

class ReportItem(BaseModel):
    """单条报告项"""
    report_type: str  # MARKET, SENTIMENT, NEWS, FUNDAMENTALS, INVESTMENT, TRADER
    title: Optional[str] = None
    content: str
    metadata: Optional[Dict[str, Any]] = None


class DebateStateItem(BaseModel):
    """辩论状态项"""
    debate_type: str  # INVESTMENT, RISK
    bull_history: Optional[str] = None
    bear_history: Optional[str] = None
    history: Optional[str] = None
    current_response: Optional[str] = None
    judge_decision: Optional[str] = None
    count: Optional[int] = None
    risky_history: Optional[str] = None
    safe_history: Optional[str] = None
    neutral_history: Optional[str] = None
    latest_speaker: Optional[str] = None


class MessageItem(BaseModel):
    """消息项"""
    message_index: int
    role: str
    content: str
    timestamp: Optional[datetime] = None


class AnalysisResultDetail(BaseModel):
    """完整的分析结果详情（规范化格式）"""
    # 来自 analysis_results
    id: int
    task_id: str
    summary: Optional[str] = None
    recommendation: Optional[str] = None
    risk_level: Optional[str] = None
    confidence_score: Optional[float] = None
    company_of_interest: Optional[str] = None
    trade_date: Optional[datetime] = None
    created_at: datetime

    # 来自 analysis_reports (规范化)
    reports: List[ReportItem] = []

    # 来自 analysis_debate_states_v2 (规范化)
    debate_states: List[DebateStateItem] = []

    # 来自 analysis_messages (规范化)
    messages: List[MessageItem] = []

    # 兼容字段：合并后的格式（前端过渡期使用）
    market_report: Optional[str] = None
    sentiment_report: Optional[str] = None
    news_report: Optional[str] = None
    fundamentals_report: Optional[str] = None
    investment_plan: Optional[str] = None
    trader_investment_plan: Optional[str] = None
    investment_debate_state: Optional[DebateStateItem] = None
    risk_debate_state: Optional[DebateStateItem] = None
    final_trade_decision: Optional[str] = None
    agents_results: Optional[Dict[str, Any]] = None  # 保留 JSON 兼容

    class Config:
        from_attributes = True
