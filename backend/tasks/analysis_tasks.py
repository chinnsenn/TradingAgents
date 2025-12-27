"""
分析任务Celery实现
"""
from celery import current_task
from datetime import datetime
from worker import celery_app
from app.services.analysis_service import analysis_service
from app.core.database import SessionLocal
from app.models.analysis import AnalysisTask, AnalysisResult, AnalysisStatus, AnalysisType
from app.core.state_machine import StateMachine
from app.utils.websocket_publisher import websocket_publisher
import traceback
import requests
import os


# 定义可重试的异常类型
class RetryableError(Exception):
    """可重试的错误"""
    pass


class NonRetryableError(Exception):
    """不可重试的错误（如参数错误）"""
    pass


def get_current_stage(final_state: dict) -> str:
    """
    根据 final_state 中的 chunk key 判断当前分析阶段

    阶段映射（参考 technical_architecture.md）：
    - analyst_team: 分析师团队 (market_report, sentiment_report, news_report, fundamentals_report)
    - research_team: 研究团队 (investment_debate_state)
    - trading_team: 交易团队 (trader_investment_plan)
    - risk_management: 风控管理 (risk_debate_state, 无 judge_decision)
    - portfolio_management: 组合管理 (risk_debate_state, 有 judge_decision)
    """
    if not final_state:
        return "analyst_team"

    # 检查分析师团队阶段
    analyst_reports = ["market_report", "sentiment_report", "news_report", "fundamentals_report"]
    has_any_analyst_report = any(report in final_state for report in analyst_reports)
    all_analyst_reports_complete = all(report in final_state for report in analyst_reports)

    if has_any_analyst_report:
        # 如果所有报告都完成，进入研究团队阶段
        if all_analyst_reports_complete:
            return "research_team"
        return "analyst_team"

    # 检查研究团队阶段
    if "investment_debate_state" in final_state:
        debate_state = final_state["investment_debate_state"]
        if debate_state.get("judge_decision"):
            return "trading_team"
        return "research_team"

    # 检查交易团队阶段
    if "trader_investment_plan" in final_state:
        return "risk_management"

    # 检查风控/组合管理阶段
    if "risk_debate_state" in final_state:
        risk_state = final_state["risk_debate_state"]
        if risk_state.get("judge_decision"):
            return "portfolio_management"
        return "risk_management"

    return "analyst_team"


@celery_app.task(
    bind=True,
    autoretry_for=(
        RetryableError,
        ConnectionError,
        TimeoutError,
        requests.exceptions.ConnectionError,
        requests.exceptions.Timeout,
        requests.exceptions.RequestException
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
    Celery任务：运行交易智能体分析

    Args:
        task_id: 任务ID
        symbol: 股票代码
        analysis_type: 分析类型
        **kwargs: 其他参数
    """
    # 在 Celery Worker 环境中重新初始化 WebSocket Publisher
    # 这确保了 Worker 进程能使用正确的 Redis 配置
    websocket_publisher.reinitialize()

    # 🆕 任务开始时立即发布初始状态（不依赖后续逻辑）
    print(f"📡 [Task {task_id}] 发布任务启动消息")
    websocket_publisher.publish_task_update(
        task_id=task_id,
        status="running",
        current_agent="initializing",
        progress=5,
        ticker=symbol
    )
    websocket_publisher.publish_task_progress(
        task_id=task_id,
        progress=5,
        stage="initializing",
        status="正在初始化分析任务..."
    )

    # 初始化状态机
    sm = StateMachine(task_id)

    try:
        # ==================== 检查点 1: 初始化 ====================
        sm.create_checkpoint("initializing", {
            "symbol": symbol,
            "analysis_type": analysis_type
        })

        # 创建数据库会话
        db = SessionLocal()

        try:
            # 获取任务记录并更新状态为运行中
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.PROCESSING
                task.started_at = datetime.now()
                task.progress = 10
                task.current_step = "analyst_team"
                db.commit()
                db.refresh(task)
        finally:
            db.close()

        # 发布 WebSocket 任务状态更新
        websocket_publisher.publish_task_update(
            task_id=task_id,
            status="running",
            current_agent="analyst_team",
            progress=10
        )

        # 发布 WebSocket 进度更新
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=10,
            stage="analyst_team",
            status="初始化分析任务"
        )

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 10, "total": 100, "status": "初始化分析任务"}
        )

        # 获取当前日期
        analysis_date = datetime.now().strftime('%Y-%m-%d')

        # 构建请求
        tradingagents_url = os.getenv("TRADINGAGENTS_URL", "http://tradingagents:8001")
        request_url = f"{tradingagents_url}/analyze"

        # ==================== 检查点 2: 调用服务前 ====================
        sm.create_checkpoint("calling_service", {
            "symbol": symbol,
            "analysis_date": analysis_date,
            "url": request_url
        })

        # 发布 WebSocket 进度更新
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=30,
            stage="analyst_team",
            status="正在调用 TradingAgents 服务"
        )

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 30, "total": 100, "status": "正在调用 TradingAgents 服务"}
        )

        # 发送 HTTP 请求
        response = requests.post(
            request_url,
            json={
                "symbol": symbol,
                "date": analysis_date,
                "analysts": ["market", "social", "news", "fundamentals"],
                "debug": False
            },
            timeout=1200  # 20分钟超时
        )

        # 检查响应
        if response.status_code != 200:
            error_msg = f"TradingAgents 服务调用失败: HTTP {response.status_code}"
            websocket_publisher.publish_task_error(
                task_id=task_id,
                error_message=error_msg,
                error_type="connection_error"
            )
            raise RetryableError(error_msg)

        result_data = response.json()

        # 检查业务逻辑是否成功
        if not result_data.get("success", False):
            error_msg = result_data.get("error", "TradingAgents 分析失败")
            websocket_publisher.publish_task_error(
                task_id=task_id,
                error_message=error_msg,
                error_type="analysis_error"
            )
            raise RetryableError(error_msg)

        # 提取结果
        final_state = result_data.get("final_state")
        processed_signal = result_data.get("processed_signal")

        if not final_state or not processed_signal:
            raise RetryableError("TradingAgents 返回的数据格式错误")

        # ==================== 检查点 3: 服务调用成功 ====================
        sm.create_checkpoint("service_called", {
            "response_size": len(response.text),
            "has_final_state": final_state is not None,
            "processed_signal": processed_signal
        })

        # 根据 final_state 确定当前分析阶段并更新数据库
        current_stage = get_current_stage(final_state)

        # 发布 WebSocket 进度更新
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=80,
            stage=current_stage,
            status="处理分析结果"
        )

        # 同步更新数据库 current_step
        db = SessionLocal()
        try:
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.current_step = current_stage
                db.commit()
        finally:
            db.close()

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 80, "total": 100, "status": "处理分析结果"}
        )

        # 格式化结果以匹配AnalysisResult模型结构
        result = {
            "summary": f"分析已完成，股票代码: {symbol}",
            "recommendation": processed_signal if processed_signal else "无具体建议",
            "risk_level": "moderate",  # 应该从分析中确定
            "confidence_score": 0.7,   # 应该从分析中计算
            "detailed_analysis": final_state,
            "financial_metrics": {},   # 如果有则从final_state提取
            "technical_indicators": {}, # 如果有则从final_state提取
            "market_sentiment": {},    # 如果有则从final_state提取
            "news_analysis": {},       # 如果有则从final_state提取
            "agents_results": final_state  # 存储来自智能体的完整状态
        }

        # 发布 WebSocket 进度更新
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=90,
            stage=current_stage,
            status="保存分析结果"
        )

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 90, "total": 100, "status": "保存分析结果"}
        )

        # ==================== 检查点 4: 保存结果前 ====================
        sm.create_checkpoint("saving_result", {
            "result_summary": result.get("summary", "")[:100]
        })

        # 使用AnalysisService保存分析结果，这样会自动解析detailed_analysis字段
        analysis_service.save_analysis_result(task_id, result)

        # ==================== 检查点 5: 任务完成 ====================
        sm.create_checkpoint("completed", {
            "completed_at": datetime.now().isoformat()
        })

        # 发布任务完成消息
        websocket_publisher.publish_task_complete(
            task_id=task_id,
            result=result,
            message="分析任务已完成"
        )

        # 标记任务完成（清除检查点）
        sm.complete()

        # 返回成功结果
        return {"status": "completed", "result": result}

    except (requests.exceptions.ConnectionError,
            requests.exceptions.Timeout,
            requests.exceptions.RequestException) as e:
        # 网络相关错误，可重试
        error_message = f"TradingAgents 服务连接失败: {str(e)}"

        # 发布错误消息
        websocket_publisher.publish_task_error(
            task_id=task_id,
            error_message=error_message,
            error_type="network_error"
        )

        # 标记失败（保留检查点以便重试时恢复）
        sm.mark_failed(error_message)

        raise RetryableError(error_message)

    except Exception as e:
        # 其他错误
        error_message = f"分析任务失败: {str(e)}"

        # 发布错误消息
        websocket_publisher.publish_task_error(
            task_id=task_id,
            error_message=error_message,
            error_type="unknown_error"
        )

        # 标记失败（清除检查点）
        sm.mark_failed(error_message)

        raise e

    finally:
        # 关闭状态机
        sm.close()
