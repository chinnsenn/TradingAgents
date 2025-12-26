"""
分析任务模型 - 规范化表结构
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, JSON, Index, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
import enum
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


class AnalysisReportType(str, enum.Enum):
    """分析报告类型枚举"""
    MARKET = "MARKET"
    SENTIMENT = "SENTIMENT"
    NEWS = "NEWS"
    FUNDAMENTALS = "FUNDAMENTALS"
    INVESTMENT = "INVESTMENT"
    TRADER = "TRADER"


class AnalysisTask(Base):
    """分析任务表"""
    __tablename__ = "analysis_tasks"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(100), unique=True, index=True, nullable=False)
    celery_task_id = Column(String(100), nullable=True)
    symbol = Column(String(20), nullable=False)
    analysis_type = Column(String(20), nullable=False)
    status = Column(String(20), default='pending')
    request_params = Column(JSON, nullable=True)
    progress = Column(Integer, default=0)
    current_step = Column(String(100), nullable=True)
    error_message = Column(Text, nullable=True)
    checkpoint_data = Column(JSON, nullable=True)  # 检查点数据，用于断点续传
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    __table_args__ = (
        Index("idx_analysis_tasks_symbol", "symbol"),
        Index("idx_analysis_tasks_status", "status"),
        Index("idx_analysis_tasks_created_at", "created_at"),
    )


class AnalysisResult(Base):
    """分析结果表"""
    __tablename__ = "analysis_results"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(100), unique=True, index=True, nullable=False)

    # 核心结果字段
    summary = Column(Text, nullable=True)
    recommendation = Column(Text, nullable=True)
    risk_level = Column(String(20), nullable=True)
    confidence_score = Column(Float, nullable=True)
    company_of_interest = Column(String(100), nullable=True)
    trade_date = Column(DateTime, nullable=True)
    final_trade_decision = Column(Text, nullable=True)
    created_at = Column(DateTime, default=func.now())

    # 规范化关系
    reports = relationship("AnalysisReport", back_populates="result", cascade="all, delete-orphan")
    debate_states = relationship("AnalysisDebateStates", back_populates="result", cascade="all, delete-orphan")
    messages = relationship("AnalysisMessage", back_populates="result", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_analysis_results_task_id", "task_id"),
        Index("idx_analysis_results_created_at", "created_at"),
        Index("idx_analysis_results_company", "company_of_interest"),
    )


class AnalysisReport(Base):
    """分析报告表"""
    __tablename__ = "analysis_reports"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("analysis_results.id", ondelete="CASCADE"), nullable=False)
    report_type = Column(String(50), nullable=False)  # MARKET, SENTIMENT, NEWS, FUNDAMENTALS, INVESTMENT, TRADER
    title = Column(Text, nullable=True)
    content = Column(Text, nullable=False)
    report_metadata = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=func.now())

    result = relationship("AnalysisResult", back_populates="reports")

    __table_args__ = (
        UniqueConstraint("result_id", "report_type", name="uq_analysis_reports_result_type"),
        Index("idx_analysis_reports_result_id", "result_id"),
        Index("idx_analysis_reports_type", "report_type"),
    )


class AnalysisDebateStates(Base):
    """辩论状态表"""
    __tablename__ = "analysis_debate_states"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("analysis_results.id", ondelete="CASCADE"), nullable=False)
    debate_type = Column(String(20), nullable=False)  # INVESTMENT, RISK

    # 投资辩论字段
    bull_history = Column(Text, nullable=True)
    bear_history = Column(Text, nullable=True)
    history = Column(Text, nullable=True)
    current_response = Column(Text, nullable=True)
    judge_decision = Column(Text, nullable=True)
    count = Column(Integer, nullable=True)

    # 风险辩论字段
    risky_history = Column(Text, nullable=True)
    safe_history = Column(Text, nullable=True)
    neutral_history = Column(Text, nullable=True)
    latest_speaker = Column(String(50), nullable=True)

    created_at = Column(DateTime, default=func.now())

    result = relationship("AnalysisResult", back_populates="debate_states")

    __table_args__ = (
        UniqueConstraint("result_id", "debate_type", name="uq_debate_states_result_type"),
        Index("idx_debate_states_result_id", "result_id"),
        Index("idx_debate_states_type", "debate_type"),
    )


class AnalysisMessage(Base):
    """消息表"""
    __tablename__ = "analysis_messages"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("analysis_results.id", ondelete="CASCADE"), nullable=False)
    message_index = Column(Integer, nullable=False)
    role = Column(String(50), nullable=False)
    content = Column(Text, nullable=False)
    timestamp = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now())

    result = relationship("AnalysisResult", back_populates="messages")

    __table_args__ = (
        UniqueConstraint("result_id", "message_index", name="uq_analysis_messages_result_index"),
        Index("idx_analysis_messages_result_id", "result_id"),
        Index("idx_analysis_messages_role", "role"),
    )
