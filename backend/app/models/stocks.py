"""
股票数据模型
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from datetime import datetime

Base = declarative_base()


class Stock(Base):
    """
    股票基本信息表
    """
    __tablename__ = "stocks"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), unique=True, index=True, nullable=False, comment="股票代码")
    name = Column(String(100), nullable=False, comment="公司名称")
    exchange = Column(String(50), nullable=True, comment="交易所")
    sector = Column(String(50), nullable=True, comment="行业")
    industry = Column(String(100), nullable=True, comment="子行业")
    country = Column(String(50), nullable=True, comment="国家")
    currency = Column(String(10), default="USD", comment="货币")
    is_active = Column(Boolean, default=True, comment="是否活跃")

    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")

    # 创建索引
    __table_args__ = (
        Index("idx_stocks_symbol", "symbol"),
        Index("idx_stocks_exchange", "exchange"),
        Index("idx_stocks_sector", "sector"),
        Index("idx_stocks_is_active", "is_active"),
    )


class StockPrice(Base):
    """
    股票价格数据表
    """
    __tablename__ = "stock_prices"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), nullable=False, comment="股票代码")
    date = Column(DateTime, nullable=False, comment="日期")
    open_price = Column(Float, nullable=True, comment="开盘价")
    high_price = Column(Float, nullable=True, comment="最高价")
    low_price = Column(Float, nullable=True, comment="最低价")
    close_price = Column(Float, nullable=True, comment="收盘价")
    volume = Column(Integer, nullable=True, comment="成交量")
    adj_close = Column(Float, nullable=True, comment="调整后收盘价")

    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 创建索引
    __table_args__ = (
        Index("idx_stock_prices_symbol_date", "symbol", "date"),
        Index("idx_stock_prices_date", "date"),
    )


class StockIndicator(Base):
    """
    股票技术指标表
    """
    __tablename__ = "stock_indicators"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), nullable=False, comment="股票代码")
    date = Column(DateTime, nullable=False, comment="日期")
    indicator_name = Column(String(50), nullable=False, comment="指标名称")
    indicator_value = Column(Float, nullable=True, comment="指标值")
    indicator_data = Column(Text, nullable=True, comment="指标详细数据（JSON格式）")

    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 创建索引
    __table_args__ = (
        Index("idx_stock_indicators_symbol_date", "symbol", "date"),
        Index("idx_stock_indicators_name", "indicator_name"),
    )
