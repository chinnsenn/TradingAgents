"""
股票数据相关API路由
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from datetime import datetime
from app.services.data_service import data_service
from app.schemas.response import SuccessResponse, ErrorResponse, ErrorDetail

router = APIRouter()


@router.get("/search")
async def search_stocks(
    q: str = Query(..., description="搜索关键词"),
    limit: Optional[int] = Query(10, description="返回结果数量限制")
):
    """
    搜索股票

    - **q**: 搜索关键词（股票代码或公司名称）
    - **limit**: 返回结果数量限制（默认10）
    """
    try:
        results = data_service.search_stocks(q, limit)
        return SuccessResponse(
            data={
                "query": q,
                "limit": limit,
                "results": results
            },
            message="股票搜索成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"股票搜索失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/quote/{symbol}")
async def get_stock_quote(symbol: str):
    """
    获取股票实时报价

    - **symbol**: 股票代码（如 AAPL, TSLA）
    """
    try:
        quote_data = data_service.get_stock_quote(symbol)
        return SuccessResponse(
            data=quote_data,
            message="股票报价获取成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取股票报价失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/history/{symbol}")
async def get_stock_history(
    symbol: str,
    period: Optional[str] = Query("1y", description="时间周期：1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max"),
    interval: Optional[str] = Query("1d", description="数据间隔：1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo")
):
    """
    获取股票历史数据

    - **symbol**: 股票代码
    - **period**: 时间周期（默认1年）
    - **interval**: 数据间隔（默认1天）
    """
    try:
        history_data = data_service.get_stock_history(symbol, period, interval)
        return SuccessResponse(
            data={
                "symbol": symbol,
                "period": period,
                "interval": interval,
                "data": history_data
            },
            message="历史数据获取成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取历史数据失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/indicators/{symbol}")
async def get_stock_indicators(
    symbol: str,
    indicators: Optional[List[str]] = Query(None, description="技术指标列表")
):
    """
    获取股票技术指标

    - **symbol**: 股票代码
    - **indicators**: 要获取的技术指标列表
    """
    try:
        indicators_data = data_service.get_stock_indicators(symbol, indicators)
        return SuccessResponse(
            data={
                "symbol": symbol,
                "indicators": indicators or [],
                "data": indicators_data
            },
            message="技术指标计算成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"计算技术指标失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )
