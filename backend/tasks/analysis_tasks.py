"""
分析任务Celery实现
"""
from celery import current_task
from datetime import datetime
from worker import celery_app
from app.services.analysis_service import analysis_service
from app.core.database import SessionLocal
from app.models.analysis import AnalysisTask, AnalysisResult, AnalysisStatus, AnalysisType
import traceback


@celery_app.task(bind=True)
def run_analysis(self, task_id: str, symbol: str, analysis_type: str, **kwargs):
    """
    Celery任务：运行交易智能体分析

    Args:
        task_id: 任务ID
        symbol: 股票代码
        analysis_type: 分析类型
        **kwargs: 其他参数
    """
    # 创建数据库会话
    db = SessionLocal()

    try:
        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 10, "total": 100, "status": "初始化分析任务"}
        )

        # 导入交易智能体
        from tradingagents.graph import TradingAgentsGraph

        # 创建交易智能体图实例
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 20, "total": 100, "status": "创建交易智能体图"}
        )

        trading_graph = TradingAgentsGraph()

        # 更新任务进度
        current_task.update_state(
            state="PROGRESS",
            meta={"current": 30, "total": 100, "status": "运行交易智能体分析"}
        )

        # 使用智能体运行分析，propagate方法需要股票代码和日期
        final_state, processed_signal = trading_graph.propagate(
            symbol,
            datetime.now().strftime('%Y-%m-%d')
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

        # 返回成功结果
        return {"status": "completed", "result": result}

    except Exception as e:
        # 记录错误
        error_message = f"分析任务失败: {str(e)}"
        current_task.update_state(
            state="FAILURE",
            meta={"error": error_message, "traceback": traceback.format_exc()}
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
