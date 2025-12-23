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
    analysts: List[str]
    research_depth: int


class PaginatedResponse(BaseModel, Generic[T]):
    """分页响应"""
    items: List[T]
    pagination: Dict[str, Union[int, str]]