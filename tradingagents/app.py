# ==================== TradingAgents FastAPI 服务 ====================
# 提供 HTTP API 接口，避免直接模块导入

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Tuple, Optional, Union
import os
import sys
from datetime import date

# 添加项目根目录到 Python 路径
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

from tradingagents.graph import TradingAgentsGraph
from tradingagents.default_config import DEFAULT_CONFIG

# 创建 FastAPI 应用
app = FastAPI(
    title="TradingAgents API",
    description="独立运行的 TradingAgents 分析服务",
    version="1.0.0"
)

# 全局变量存储 TradingAgentsGraph 实例
_trading_graph: Optional[TradingAgentsGraph] = None


# ==================== 数据模型 ====================

class AnalyzeRequest(BaseModel):
    """分析请求模型"""
    symbol: str
    date: str  # YYYY-MM-DD 格式
    analysts: list = ["market", "social", "news", "fundamentals"]
    debug: bool = False


class AnalyzeResponse(BaseModel):
    """分析响应模型"""
    success: bool
    final_state: Optional[Dict[str, Any]] = None
    processed_signal: Optional[Union[Dict[str, Any], str]] = None
    error: Optional[str] = None


# ==================== API 端点 ====================

@app.get("/")
async def root():
    """健康检查端点"""
    return {
        "status": "ok",
        "service": "TradingAgents API",
        "version": "1.0.0"
    }


@app.get("/health")
async def health_check():
    """详细健康检查"""
    return {
        "status": "healthy",
        "trading_graph_initialized": _trading_graph is not None,
        "service": "TradingAgents API"
    }


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_stock(request: AnalyzeRequest):
    """执行股票分析

    Args:
        request: 包含股票代码、日期和分析类型的请求

    Returns:
        AnalyzeResponse: 包含分析结果的响应
    """
    try:
        # 初始化 TradingAgentsGraph（如果尚未初始化）
        global _trading_graph
        if _trading_graph is None:
            # 使用默认配置，可以从环境变量覆盖
            config = DEFAULT_CONFIG.copy()
            config.update({
                "llm_provider": os.getenv("LLM_PROVIDER", "openai"),
                "deep_think_llm": os.getenv("DEEP_THINK_LLM", "gpt-4.1-mini"),
                "quick_think_llm": os.getenv("QUICK_THINK_LLM", "gpt-4.1-nano"),
                "backend_url": os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
            })

            _trading_graph = TradingAgentsGraph(
                selected_analysts=request.analysts,
                debug=request.debug,
                config=config
            )

        # 解析日期
        try:
            trade_date = date.fromisoformat(request.date)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"无效的日期格式: {request.date}，请使用 YYYY-MM-DD 格式"
            )

        # 执行分析
        final_state, processed_signal = _trading_graph.propagate(
            company_name=request.symbol,
            trade_date=trade_date
        )

        # 返回成功响应
        return AnalyzeResponse(
            success=True,
            final_state=final_state,
            processed_signal=processed_signal
        )

    except Exception as e:
        # 记录错误并返回错误响应
        error_msg = f"分析失败: {str(e)}"
        import traceback
        print(f"[ERROR] {error_msg}")
        print(traceback.format_exc())

        return AnalyzeResponse(
            success=False,
            error=error_msg
        )


@app.get("/analyze/{symbol}")
async def get_analysis_status(symbol: str):
    """获取分析状态（预留接口）"""
    return {
        "symbol": symbol,
        "status": "not_implemented",
        "message": "状态查询功能尚未实现"
    }


# ==================== 启动配置 ====================

if __name__ == "__main__":
    import uvicorn

    # 启动服务器
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )
