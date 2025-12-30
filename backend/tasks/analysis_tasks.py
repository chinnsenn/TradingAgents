"""
分析任务 Celery 实现
使用事件驱动的进度追踪系统
"""
from celery import current_task
from datetime import datetime
from worker import celery_app
from app.services.analysis_service import analysis_service
from app.core.database import SessionLocal
from app.models.analysis import AnalysisTask, AnalysisStatus
from app.core.state_machine import StateMachine
from app.events.emitter import emitter
from app.events.models import EventType
from app.graph.traced_graph import TracedStateGraph
from tradingagents.graph.trading_graph import TradingAgentsGraph
from tradingagents.graph.confidence_calculator import ConfidenceCalculator
import traceback
import re


def extract_recommendation(text: str, trading_graph: TradingAgentsGraph = None) -> str:
    """
    Extract short recommendation (BUY/HOLD/SELL) from LLM's full decision text
    Uses SignalProcessor (same as CLI) to extract decision via LLM
    
    Args:
        text: Full decision text from LLM (final_trade_decision)
        trading_graph: TradingAgentsGraph instance for LLM access
        
    Returns:
        "BUY", "HOLD", "SELL" or "无具体建议"
    """
    if not text:
        return "无具体建议"
    
    # Use SignalProcessor (same logic as CLI)
    if trading_graph is not None:
        try:
            result = trading_graph.process_signal(text)
            # Normalize the result
            result_upper = result.strip().upper()
            if result_upper in ['BUY', 'SELL', 'HOLD']:
                return result_upper
            # Handle Chinese responses
            if 'BUY' in result_upper or '买' in result:
                return 'BUY'
            if 'SELL' in result_upper or '卖' in result:
                return 'SELL'
            if 'HOLD' in result_upper or '持' in result:
                return 'HOLD'
        except Exception:
            pass  # Fall through to regex fallback
    
    # Fallback: regex matching (in case LLM extraction fails)
    match = re.search(r'Recommendation:\s*(BUY|HOLD|SELL)', text, re.IGNORECASE)
    if match:
        return match.group(1).upper()
    
    first_part = text[:200].upper()
    for signal in ['BUY', 'SELL', 'HOLD']:
        if signal in first_part:
            return signal
    
    return "无具体建议"


# 定义可重试的异常类型
class RetryableError(Exception):
    """可重试的错误"""
    pass


class NonRetryableError(Exception):
    """不可重试的错误（如参数错误）"""
    pass


@celery_app.task(
    bind=True,
    autoretry_for=(
        RetryableError,
        ConnectionError,
        TimeoutError,
    ),
    retry_kwargs={'max_retries': 3, 'countdown': 60},
    retry_backoff=True,
    retry_backoff_max=600,
    retry_jitter=True,
    soft_time_limit=1500,  # 25分钟软限制
    time_limit=1800,       # 30分钟硬限制
)
def run_analysis(self, task_id: str, symbol: str, analysis_type: str, **kwargs):
    """
    Celery 任务：运行交易智能体分析（事件驱动版本）

    Args:
        task_id: 任务ID
        symbol: 股票代码
        analysis_type: 分析类型
        **kwargs: 其他参数
    """
    # ==================== 1. 初始化事件上下文 ====================
    # 设置任务上下文（使用统一的 RedisManager，无需 reinitialize）
    emitter.set_context({
        "task_id": task_id,
        "symbol": symbol,
        "analysis_type": analysis_type
    })

    # 发射图开始事件
    emitter.graph_start("initializing", 5, {"symbol": symbol})

    # 初始化状态机
    sm = StateMachine(task_id)

    try:
        # ==================== 2. 数据库状态更新 ====================
        sm.create_checkpoint("initializing", {
            "symbol": symbol,
            "analysis_type": analysis_type
        })

        db = SessionLocal()
        try:
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.PROCESSING
                task.started_at = datetime.now()
                task.progress = 5
                task.current_step = "initializing"
                db.commit()
        finally:
            db.close()

        # 发射初始化完成事件
        emitter.node_start("initializing", {"action": "开始分析任务"})

        # ==================== 3. 创建并执行 TracedStateGraph ====================
        # 发射节点开始事件
        emitter.emit(
            EventType.NODE_START,
            "analyst_team",
            10,
            None,
            {"action": "创建分析图"}
        )

        # 创建 TradingAgentsGraph
        trading_graph = TradingAgentsGraph(
            selected_analysts=["market", "social", "news", "fundamentals"],
            debug=False
        )

        # 创建 TracedStateGraph
        traced_graph = TracedStateGraph.from_trading_graph(trading_graph)

        # 获取当前日期
        trade_date = datetime.now().strftime('%Y-%m-%d')

        # 发射节点开始事件
        emitter.node_start("market_analyst", {"action": "开始市场分析"})

        # 直接执行 Graph（无 HTTP 调用！）
        final_state, signal = traced_graph.execute(symbol, trade_date)

        # ==================== 4. 保存结果 ====================
        emitter.graph_end("complete", 100, {"signal": signal})

        # Extract short recommendation (BUY/HOLD/SELL) from full decision text using LLM
        processed_signal = extract_recommendation(signal, trading_graph)

        # Calculate dynamic confidence score based on analysis results
        confidence_calculator = ConfidenceCalculator()
        confidence_score = confidence_calculator.calculate(final_state, processed_signal)

        # Update request_params with defaults if missing
        params = kwargs.copy()
        if not params.get('llm_provider'):
            params['llm_provider'] = "MiniMax-01"
        if not params.get('estimated_cost'):
            params['estimated_cost'] = 0.05  # Estimated cost in USD
            
        # Extract meaningful summary from processed signal or final state
        summary_text = f"Analysis completed for {symbol}."
        if processed_signal and processed_signal != "无具体建议":
             summary_text = f"Based on comprehensive analysis, the recommendation for {symbol} is {processed_signal}."
        
        # 格式化结果
        result = {
            "summary": summary_text,
            "recommendation": processed_signal,  # Store only BUY/HOLD/SELL, not full text
            "risk_level": "moderate",
            "confidence_score": confidence_score,
            "detailed_analysis": final_state,  # final_state contains full final_trade_decision
            "financial_metrics": {},
            "technical_indicators": {},
            "market_sentiment": {},
            "news_analysis": {},
            "agents_results": final_state
        }

        # 保存到数据库
        analysis_service.save_analysis_result(task_id, result)

        # Update database status and parameters
        db = SessionLocal()
        try:
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.COMPLETED
                task.completed_at = datetime.now()
                task.progress = 100
                task.current_step = "completed"
                # Update request params with any defaults we added
                if not task.request_params:
                    task.request_params = {}
                # Merge existing with new params
                current_params = dict(task.request_params) if task.request_params else {}
                current_params.update(params)
                task.request_params = current_params
                
                db.commit()
                # logger.info used in outer scope, ensure we use print or import logging
                print(f"[DEBUG] Successfully updated request_params for task {task_id}: {current_params}")
            else:
                print(f"[ERROR] Task {task_id} not found in database during final update")
        except Exception as update_err:
             print(f"[ERROR] Failed to update task request_params: {update_err}")
             db.rollback()
        finally:
            db.close()

        # 标记完成
        sm.complete()

        return {"status": "completed", "signal": signal}

    except Exception as e:
        error_msg = str(e)
        tb = traceback.format_exc()

        # 发射错误事件
        emitter.error(error_msg, tb, "error")

        # 标记失败
        sm.mark_failed(error_msg)

        # 根据错误类型决定是否重试
        if isinstance(e, (ConnectionError, TimeoutError)):
            raise RetryableError(error_msg)
        raise

    finally:
        # 清理上下文
        emitter.clear_context()
        sm.close()
