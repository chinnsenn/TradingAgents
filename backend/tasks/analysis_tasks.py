"""
分析任务Celery实现
"""
from celery import current_task
from datetime import datetime
from worker import celery_app
from app.services.analysis_service import analysis_service
from app.core.database import SessionLocal
from app.models.analysis import AnalysisTask, AnalysisResult, AnalysisStatus, AnalysisType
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

        # 通过 HTTP 调用 TradingAgents 服务
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=20,
            stage="连接服务",
            status="连接 TradingAgents 服务"
        )

        current_task.update_state(
            state="PROGRESS",
            meta={"current": 20, "total": 100, "status": "连接 TradingAgents 服务"}
        )

        # 获取当前日期
        analysis_date = datetime.now().strftime('%Y-%m-%d')

        # 构建请求
        tradingagents_url = os.getenv("TRADINGAGENTS_URL", "http://tradingagents:8001")
        request_url = f"{tradingagents_url}/analyze"

        # 发布 WebSocket 进度更新
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=30,
            stage="发送请求",
            status="发送分析请求到 TradingAgents"
        )

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 30, "total": 100, "status": "发送分析请求到 TradingAgents"}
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

        # 发布 WebSocket 进度更新
        websocket_publisher.publish_task_progress(
            task_id=task_id,
            progress=80,
            stage="处理结果",
            status="处理分析结果"
        )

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
            stage="保存结果",
            status="保存结果"
        )

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 90, "total": 100, "status": "保存结果"}
        )

        # 保存分析结果到数据库
        with db:
            # 创建分析结果
            analysis_result = AnalysisResult(
                task_id=task_id,
                summary=result["summary"],
                recommendation=result["recommendation"],
                risk_level=result["risk_level"],
                confidence_score=result["confidence_score"],
                detailed_analysis=result["detailed_analysis"],
                financial_metrics=result["financial_metrics"],
                technical_indicators=result["technical_indicators"],
                market_sentiment=result["market_sentiment"],
                news_analysis=result["news_analysis"],
                agents_results=result["agents_results"]
            )
            db.add(analysis_result)
            db.commit()

            # 更新任务状态为已完成
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.COMPLETED
                task.progress = 100
                task.current_step = "分析完成"
                task.completed_at = datetime.now()
                db.commit()

        # 发布任务完成消息
        websocket_publisher.publish_task_complete(
            task_id=task_id,
            result=result,
            message="分析任务已完成"
        )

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

        # 更新数据库中的任务状态
        with db:
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.FAILED
                task.error_message = error_message
                task.current_step = "分析失败"
                db.commit()

        raise e

    finally:
        # 关闭数据库会话
        db.close()
