"""
分析任务模型
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, Enum, JSON, Index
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
    分析结果表
    """
    __tablename__ = "analysis_results"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(100), unique=True, index=True, nullable=False, comment="关联的任务ID")

    # 分析结果数据
    summary = Column(Text, nullable=True, comment="分析摘要")
    recommendation = Column(Text, nullable=True, comment="投资建议")
    risk_level = Column(String(20), nullable=True, comment="风险等级")
    confidence_score = Column(Float, nullable=True, comment="信心分数")

    # 详细结果（JSON格式）
    detailed_analysis = Column(JSON, nullable=True, comment="详细分析数据")
    financial_metrics = Column(JSON, nullable=True, comment="财务指标")
    technical_indicators = Column(JSON, nullable=True, comment="技术指标")
    market_sentiment = Column(JSON, nullable=True, comment="市场情绪")
    news_analysis = Column(JSON, nullable=True, comment="新闻分析")

    # 智能体分析结果
    agents_results = Column(JSON, nullable=True, comment="各智能体分析结果")

    # 解析后的详细字段
    company_of_interest = Column(String(100), nullable=True, comment="关注的公司")
    trade_date = Column(DateTime, nullable=True, comment="交易日期")
    market_report = Column(Text, nullable=True, comment="市场分析报告")
    sentiment_report = Column(Text, nullable=True, comment="情绪分析报告")
    news_report = Column(Text, nullable=True, comment="新闻分析报告")
    fundamentals_report = Column(Text, nullable=True, comment="基本面分析报告")
    investment_plan = Column(Text, nullable=True, comment="投资计划")
    trader_investment_plan = Column(Text, nullable=True, comment="交易员投资计划")
    final_trade_decision = Column(Text, nullable=True, comment="最终交易决策")
    investment_debate_state = Column(JSON, nullable=True, comment="投资辩论状态")
    risk_debate_state = Column(JSON, nullable=True, comment="风险辩论状态")

    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 创建索引
    __table_args__ = (
        Index("idx_analysis_results_task_id", "task_id"),
        Index("idx_analysis_results_created_at", "created_at"),
        Index("idx_analysis_results_company", "company_of_interest"),
        Index("idx_analysis_results_trade_date", "trade_date"),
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
