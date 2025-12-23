"""
分析任务模型
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, Enum, JSON, Index, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
import enum
from typing import Dict, Any
from app.core.database import Base


class AnalysisType(str, enum.Enum):
    """分析类型枚举"""
    BASIC = "basic"
    COMPREHENSIVE = "comprehensive"
    DEEP = "deep"


class AnalysisStatus(str, enum.Enum):
    """分析状态枚举"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class AnalysisDataType(str, enum.Enum):
    """分析数据类型枚举"""
    DETAILED_ANALYSIS = "detailed_analysis"
    FINANCIAL_METRICS = "financial_metrics"
    TECHNICAL_INDICATORS = "technical_indicators"
    MARKET_SENTIMENT = "market_sentiment"
    NEWS_ANALYSIS = "news_analysis"
    MARKET_REPORT = "market_report"
    SENTIMENT_REPORT = "sentiment_report"
    NEWS_REPORT = "news_report"
    FUNDAMENTALS_REPORT = "fundamentals_report"
    INVESTMENT_PLAN = "investment_plan"
    TRADER_INVESTMENT_PLAN = "trader_investment_plan"


class DebateType(str, enum.Enum):
    """辩论类型枚举"""
    INVESTMENT = "investment"
    RISK = "risk"


class AnalysisTask(Base):
    """
    分析任务表
    """
    __tablename__ = "analysis_tasks"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(100), unique=True, index=True, nullable=False, comment="任务ID")
    celery_task_id = Column(String(100), nullable=True, comment="实际Celery任务ID")
    symbol = Column(String(20), nullable=False, comment="股票代码")
    analysis_type = Column(Enum('basic', 'comprehensive', 'deep', name='analysis_type', create_type=False), nullable=False, comment="分析类型")
    status = Column(Enum('pending', 'processing', 'completed', 'failed', 'cancelled', name='analysis_status', create_type=False), default='pending', comment="任务状态")

    # 请求参数
    request_params = Column(JSON, nullable=True, comment="请求参数（JSON格式）")

    # 进度信息
    progress = Column(Integer, default=0, comment="进度百分比")
    current_step = Column(String(100), nullable=True, comment="当前步骤")
    error_message = Column(Text, nullable=True, comment="错误信息")

    # 时间信息
    started_at = Column(DateTime, nullable=True, comment="开始时间")
    completed_at = Column(DateTime, nullable=True, comment="完成时间")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")

    # 创建索引
    __table_args__ = (
        Index("idx_analysis_tasks_symbol", "symbol"),
        Index("idx_analysis_tasks_status", "status"),
        Index("idx_analysis_tasks_created_at", "created_at"),
        Index("idx_analysis_tasks_task_id", "task_id"),
    )


class AnalysisResult(Base):
    """
    分析结果表（规范化精简版）
    """
    __tablename__ = "analysis_results"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(100), unique=True, index=True, nullable=False, comment="关联的任务ID")

    # 分析结果数据
    summary = Column(Text, nullable=True, comment="分析摘要")
    recommendation = Column(Text, nullable=True, comment="投资建议")
    risk_level = Column(String(20), nullable=True, comment="风险等级")
    confidence_score = Column(Float, nullable=True, comment="信心分数")

    # 基础业务字段
    company_of_interest = Column(String(100), nullable=True, comment="关注的公司")
    trade_date = Column(DateTime, nullable=True, comment="交易日期")
    final_trade_decision = Column(Text, nullable=True, comment="最终交易决策")

    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 关系定义（规范化存储）
    detailed_data = relationship("AnalysisDetailedData", back_populates="result", cascade="all, delete-orphan")
    agent_results = relationship("AnalysisAgentResults", back_populates="result", uselist=False, cascade="all, delete-orphan")
    debate_states = relationship("AnalysisDebateStates", back_populates="result", cascade="all, delete-orphan")

    # 创建索引
    __table_args__ = (
        Index("idx_analysis_results_task_id", "task_id"),
        Index("idx_analysis_results_created_at", "created_at"),
        Index("idx_analysis_results_company", "company_of_interest"),
        Index("idx_analysis_results_trade_date", "trade_date"),
    )


class AnalysisDetailedData(Base):
    """分析详细数据表"""
    __tablename__ = "analysis_detailed_data"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("analysis_results.id", ondelete="CASCADE"), nullable=False, comment="关联的分析结果ID")
    data_type = Column(Enum(AnalysisDataType), nullable=False, comment="数据类型")
    data_content = Column(JSON, nullable=True, comment="JSON格式数据内容")
    data_text = Column(Text, nullable=True, comment="文本格式数据内容")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 关系
    result = relationship("AnalysisResult", back_populates="detailed_data")

    # 创建索引
    __table_args__ = (
        Index("idx_detailed_data_result_id", "result_id"),
        Index("idx_detailed_data_type", "data_type"),
        Index("idx_detailed_data_created_at", "created_at"),
        {"comment": "分析详细数据表 - 存储详细分析数据的规范化表"},
    )


class AnalysisAgentResults(Base):
    """智能体分析结果表"""
    __tablename__ = "analysis_agent_results"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("analysis_results.id", ondelete="CASCADE"), unique=True, nullable=False, comment="关联的分析结果ID")
    agents_results = Column(JSON, nullable=False, comment="各智能体分析结果")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 关系
    result = relationship("AnalysisResult", back_populates="agent_results")

    # 创建索引
    __table_args__ = (
        Index("idx_agent_results_result_id", "result_id"),
        {"comment": "智能体分析结果表 - 存储各智能体的分析结果"},
    )


class AnalysisDebateStates(Base):
    """分析辩论状态表"""
    __tablename__ = "analysis_debate_states"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("analysis_results.id", ondelete="CASCADE"), nullable=False, comment="关联的分析结果ID")
    debate_type = Column(Enum(DebateType), nullable=False, comment="辩论类型")
    debate_state = Column(JSON, nullable=False, comment="辩论状态数据")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 关系
    result = relationship("AnalysisResult", back_populates="debate_states")

    # 创建索引
    __table_args__ = (
        Index("idx_debate_states_result_id", "result_id"),
        Index("idx_debate_states_type", "debate_type"),
        {"comment": "分析辩论状态表 - 存储投资和风险辩论状态"},
    )


class AnalysisHistory(Base):
    """
    分析历史记录表（用于快速查询）
    """
    __tablename__ = "analysis_history"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), nullable=False, comment="股票代码")
    analysis_type = Column(Enum('basic', 'comprehensive', 'deep', name='analysis_type', create_type=False), nullable=False, comment="分析类型")
    status = Column(Enum('pending', 'processing', 'completed', 'failed', 'cancelled', name='analysis_status', create_type=False), nullable=False, comment="分析状态")

    # 摘要信息
    summary = Column(Text, nullable=True, comment="分析摘要")
    recommendation = Column(Text, nullable=True, comment="投资建议")
    risk_level = Column(String(20), nullable=True, comment="风险等级")

    # 统计信息
    duration_seconds = Column(Integer, nullable=True, comment="分析耗时（秒）")

    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 创建索引
    __table_args__ = (
        Index("idx_analysis_history_symbol", "symbol"),
        Index("idx_analysis_history_created_at", "created_at"),
        Index("idx_analysis_history_type", "analysis_type"),
    )
