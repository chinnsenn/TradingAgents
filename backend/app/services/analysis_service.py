"""
分析服务层 - 规范化表结构
"""

import uuid
from typing import Optional, Dict, Any
from datetime import datetime
from celery import Celery

from app.models.analysis import (
    AnalysisTask,
    AnalysisResult,
    AnalysisStatus,
    AnalysisReport,
    AnalysisReportType,
    AnalysisDebateStates,
    AnalysisMessage,
)
from app.core.database import SessionLocal
from app.core.cache import (
    cache_analysis_result,
    get_cached_analysis_result,
    invalidate_analysis_cache,
)
from app.core.state_machine import StateMachine


class AnalysisService:
    """分析服务类"""

    def __init__(self):
        from worker import celery_app as app

        self.celery_app = app

    def create_analysis_task(
        self, symbol: str, analysis_type: str = "comprehensive", **kwargs
    ) -> Dict[str, Any]:
        """创建分析任务"""
        from tasks.analysis_tasks import run_analysis

        task_id = str(uuid.uuid4())
        db = SessionLocal()

        try:
            task = AnalysisTask(
                task_id=task_id,
                symbol=symbol,
                analysis_type=analysis_type,
                status=AnalysisStatus.PENDING.value,
                request_params=kwargs,
                created_at=datetime.now(),
            )
            db.add(task)
            db.commit()

            celery_task = run_analysis.apply_async(
                args=[task_id, symbol, analysis_type], kwargs=kwargs
            )
            task.celery_task_id = celery_task.id
            db.commit()

            return {
                "task_id": task_id,
                "symbol": symbol,
                "status": "pending",
                "message": "分析任务已创建",
            }

        except Exception as e:
            db.rollback()
            raise Exception(f"创建分析任务失败: {str(e)}")
        finally:
            db.close()

    def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """获取任务状态"""
        from tasks.analysis_tasks import run_analysis

        db = SessionLocal()
        try:
            task = (
                db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            )
            if not task:
                raise ValueError(f"任务不存在: {task_id}")

            celery_task_id = task.celery_task_id or task_id
            celery_task = None
            try:
                celery_task = run_analysis.AsyncResult(celery_task_id)
                celery_status = celery_task.status
            except Exception as e:
                print(f"无法获取 Celery 任务状态: {e}")
                celery_status = "UNKNOWN"

            if celery_status == "PENDING":
                status = "pending"
            elif celery_status == "STARTED":
                status = "processing"
            elif celery_status == "SUCCESS":
                status = "completed"
            elif celery_status == "FAILURE":
                status = "failed"
            elif celery_status == "UNKNOWN":
                # Fallback to DB status
                status_mapping = {
                    AnalysisStatus.PENDING.value: "pending",
                    AnalysisStatus.PROCESSING.value: "processing",
                    AnalysisStatus.COMPLETED.value: "completed",
                    AnalysisStatus.FAILED.value: "failed",
                    AnalysisStatus.CANCELLED.value: "cancelled",
                }
                status = status_mapping.get(task.status, "unknown")
            else:
                status = celery_status.lower()

            progress = task.progress
            current_step = task.current_step or "等待执行"

            if (
                celery_task
                and hasattr(celery_task, "info")
                and celery_task.info
                and "current" in celery_task.info
            ):
                progress = celery_task.info["current"]
                if "status" in celery_task.info:
                    current_step = celery_task.info["status"]

            return {
                "task_id": task_id,
                "status": status,
                "progress": progress,
                "current_step": current_step,
                "created_at": task.created_at.isoformat() if task.created_at else None,
                "started_at": task.started_at.isoformat() if task.started_at else None,
                "completed_at": task.completed_at.isoformat()
                if task.completed_at
                else None,
                "symbol": task.symbol,
                "analysis_type": task.analysis_type,
                "request_params": task.request_params,
                "message": f"任务状态: {status}",
            }

        finally:
            db.close()

    def get_analysis_result(self, task_id: str) -> Optional[Dict[str, Any]]:
        """获取分析结果（从规范化表读取）"""
        cached_result = get_cached_analysis_result(task_id)
        if cached_result:
            return cached_result

        db = SessionLocal()
        try:
            result = (
                db.query(AnalysisResult)
                .filter(AnalysisResult.task_id == task_id)
                .first()
            )
            if not result:
                return None

            # 基础字段
            result_data = {
                "task_id": task_id,
                "summary": result.summary,
                "recommendation": result.recommendation,
                "risk_level": result.risk_level,
                "confidence_score": result.confidence_score,
                "company_of_interest": result.company_of_interest,
                "trade_date": result.trade_date.isoformat()
                if result.trade_date
                else None,
                "final_trade_decision": result.final_trade_decision,
                "created_at": result.created_at.isoformat(),
            }

            # 从 analysis_reports 读取报告
            reports = (
                db.query(AnalysisReport)
                .filter(AnalysisReport.result_id == result.id)
                .all()
            )
            for report in reports:
                field_map = {
                    "MARKET": "market_report",
                    "SENTIMENT": "sentiment_report",
                    "NEWS": "news_report",
                    "FUNDAMENTALS": "fundamentals_report",
                    "INVESTMENT": "investment_plan",
                    "TRADER": "trader_investment_plan",
                }
                field_name = field_map.get(report.report_type)
                if field_name:
                    result_data[field_name] = report.content

            # 从 analysis_debate_states_v2 读取辩论状态
            debates = (
                db.query(AnalysisDebateStates)
                .filter(AnalysisDebateStates.result_id == result.id)
                .all()
            )

            for debate in debates:
                if debate.debate_type == "INVESTMENT":
                    result_data["investment_debate_state"] = {
                        "bull_history": debate.bull_history,
                        "bear_history": debate.bear_history,
                        "history": debate.history,
                        "current_response": debate.current_response,
                        "judge_decision": debate.judge_decision,
                        "count": debate.count,
                    }
                elif debate.debate_type == "RISK":
                    result_data["risk_debate_state"] = {
                        "risky_history": debate.risky_history,
                        "safe_history": debate.safe_history,
                        "neutral_history": debate.neutral_history,
                        "history": debate.history,
                        "latest_speaker": debate.latest_speaker,
                        "current_risky_response": debate.current_response,
                        "judge_decision": debate.judge_decision,
                        "count": debate.count,
                    }
                    if debate.judge_decision:
                        result_data["final_trade_decision"] = debate.judge_decision

            # 从 analysis_messages 读取消息
            messages = (
                db.query(AnalysisMessage)
                .filter(AnalysisMessage.result_id == result.id)
                .order_by(AnalysisMessage.message_index)
                .all()
            )
            result_data["messages"] = [
                {"role": msg.role, "content": msg.content} for msg in messages
            ]

            cache_analysis_result(task_id, result_data)
            return result_data

        finally:
            db.close()

    def save_analysis_result(self, task_id: str, result_data: Dict[str, Any]):
        """保存分析结果（仅写入规范化表）"""
        db = SessionLocal()
        try:
            detailed_analysis = result_data.get("detailed_analysis", {})

            # 字段映射
            def get_field(data_dict, field_name, alternatives=None):
                if not isinstance(data_dict, dict):
                    return None
                for name in [field_name] + (alternatives or []):
                    if name in data_dict:
                        return data_dict[name]
                return None

            company_of_interest = get_field(detailed_analysis, "company_of_interest")
            trade_date = get_field(detailed_analysis, "trade_date")
            final_trade_decision = get_field(detailed_analysis, "final_trade_decision")

            # 创建结果记录
            result = AnalysisResult(
                task_id=task_id,
                summary=result_data.get("summary"),
                recommendation=result_data.get("recommendation"),
                risk_level=result_data.get("risk_level"),
                confidence_score=result_data.get("confidence_score"),
                company_of_interest=company_of_interest,
                trade_date=trade_date,
                final_trade_decision=final_trade_decision,
                created_at=datetime.now(),
            )
            db.add(result)
            db.flush()

            # 写入 reports
            report_fields = [
                ("MARKET", get_field(detailed_analysis, "market_report")),
                ("SENTIMENT", get_field(detailed_analysis, "sentiment_report")),
                ("NEWS", get_field(detailed_analysis, "news_report")),
                ("FUNDAMENTALS", get_field(detailed_analysis, "fundamentals_report")),
                ("INVESTMENT", get_field(detailed_analysis, "investment_plan")),
                ("TRADER", get_field(detailed_analysis, "trader_investment_plan")),
            ]
            for report_type, content in report_fields:
                if content:
                    db.add(
                        AnalysisReport(
                            result_id=result.id,
                            report_type=report_type,
                            content=content,
                            created_at=datetime.now(),
                        )
                    )

            # 写入辩论状态
            investment_debate = get_field(detailed_analysis, "investment_debate_state")
            if investment_debate:
                db.add(
                    AnalysisDebateStates(
                        result_id=result.id,
                        debate_type="INVESTMENT",
                        bull_history=investment_debate.get("bull_history"),
                        bear_history=investment_debate.get("bear_history"),
                        history=investment_debate.get("history"),
                        current_response=investment_debate.get("current_response"),
                        judge_decision=investment_debate.get("judge_decision"),
                        count=investment_debate.get("count"),
                        created_at=datetime.now(),
                    )
                )

            risk_debate = get_field(detailed_analysis, "risk_debate_state")
            if risk_debate:
                db.add(
                    AnalysisDebateStates(
                        result_id=result.id,
                        debate_type="RISK",
                        risky_history=risk_debate.get("risky_history"),
                        safe_history=risk_debate.get("safe_history"),
                        neutral_history=risk_debate.get("neutral_history"),
                        history=risk_debate.get("history"),
                        latest_speaker=risk_debate.get("latest_speaker"),
                        current_response=risk_debate.get("current_risky_response"),
                        judge_decision=risk_debate.get("judge_decision")
                        or final_trade_decision,
                        count=risk_debate.get("count"),
                        created_at=datetime.now(),
                    )
                )

            # 写入消息
            messages = get_field(detailed_analysis, "messages")
            if messages and isinstance(messages, list):
                for idx, msg in enumerate(messages):
                    if isinstance(msg, dict):
                        db.add(
                            AnalysisMessage(
                                result_id=result.id,
                                message_index=idx,
                                role=msg.get("role", "unknown"),
                                content=msg.get("content", ""),
                                created_at=datetime.now(),
                            )
                        )

            # 更新任务状态
            task = (
                db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            )
            if task:
                task.status = AnalysisStatus.COMPLETED.value
                task.progress = 100
                task.completed_at = datetime.now()

            db.commit()
            print(f"[规范化存储] 已为任务 {task_id} 写入规范化表")

        except Exception as e:
            db.rollback()
            raise Exception(f"保存分析结果失败: {str(e)}")
        finally:
            db.close()

    def get_analysis_history(
        self,
        symbol: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
        include_reports: bool = False,
    ) -> Dict[str, Any]:
        """获取分析历史"""
        db = SessionLocal()
        try:
            query = db.query(AnalysisTask).order_by(AnalysisTask.created_at.desc())
            if symbol:
                query = query.filter(AnalysisTask.symbol == symbol)

            total = query.count()
            tasks = query.offset(offset).limit(limit).all()

            history = []
            for task in tasks:
                result = (
                    db.query(AnalysisResult)
                    .filter(AnalysisResult.task_id == task.task_id)
                    .first()
                )
                item = {
                    "task_id": task.task_id,
                    "symbol": task.symbol,
                    "analysis_type": task.analysis_type,
                    "status": task.status,
                    "progress": task.progress,
                    "created_at": task.created_at.isoformat(),
                    "completed_at": task.completed_at.isoformat()
                    if task.completed_at
                    else None,
                    "request_params": task.request_params or {},
                    "summary": result.summary if result else "",
                    "recommendation": result.recommendation if result else None,
                }
                # 如果需要完整报告数据，额外查询并附加
                if include_reports and result:
                    item["full_report"] = result.full_report
                history.append(item)

            return {"total": total, "items": history}

        finally:
            db.close()

    def cancel_analysis_task(self, task_id: str) -> bool:
        """取消分析任务"""
        try:
            # 使用状态机标记任务取消
            sm = StateMachine(task_id)
            try:
                sm.mark_cancelled(reason="user_cancelled")
            finally:
                sm.close()

            # 撤销 Celery 任务
            self.celery_app.control.revoke(task_id, terminate=True)

            return True
        except Exception as e:
            raise Exception(f"取消分析任务失败: {str(e)}")

    def get_all_tasks(
        self,
        symbol: Optional[str] = None,
        status: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
    ) -> Dict[str, Any]:
        """获取所有分析任务列表"""
        from datetime import datetime, date, time as dt_time
        from sqlalchemy import and_

        db = SessionLocal()
        try:
            query = db.query(AnalysisTask).order_by(AnalysisTask.created_at.desc())

            if symbol:
                query = query.filter(AnalysisTask.symbol == symbol)

            if status:
                status_mapping = {
                    "pending": AnalysisStatus.PENDING.value,
                    "running": AnalysisStatus.PROCESSING.value,
                    "success": AnalysisStatus.COMPLETED.value,
                    "failed": AnalysisStatus.FAILED.value,
                    "cancelled": AnalysisStatus.CANCELLED.value,
                }
                if status in status_mapping:
                    query = query.filter(AnalysisTask.status == status_mapping[status])

            if date_from:
                date_from_obj = datetime.strptime(date_from, "%Y-%m-%d")
                query = query.filter(AnalysisTask.created_at >= date_from_obj)

            if date_to:
                date_to_obj = datetime.strptime(date_to, "%Y-%m-%d")
                date_to_obj = datetime.combine(date_to_obj.date(), dt_time.max)
                query = query.filter(AnalysisTask.created_at <= date_to_obj)

            total = query.count()
            tasks = query.offset(offset).limit(limit).all()

            # 状态值转换：数据库大写枚举 → API 小写字符串
            status_mapping = {
                AnalysisStatus.COMPLETED.value: "success",
                AnalysisStatus.FAILED.value: "failed",
                AnalysisStatus.PENDING.value: "pending",
                AnalysisStatus.PROCESSING.value: "running",
                AnalysisStatus.CANCELLED.value: "cancelled",
            }

            task_list = []
            for task in tasks:
                result = (
                    db.query(AnalysisResult)
                    .filter(AnalysisResult.task_id == task.task_id)
                    .first()
                )
                recommendation = result.recommendation if result else None

                # 从 request_params 构建 config
                request_params = task.request_params or {}
                config = {
                    "ticker": task.symbol,
                    "date": task.created_at.strftime("%Y-%m-%d")
                    if task.created_at
                    else "",
                    "analysts": request_params.get("analysts", []),
                    "research_depth": request_params.get("research_depth", 3),
                }

                task_list.append(
                    {
                        "task_id": task.task_id,
                        "config": config,
                        "status": status_mapping.get(task.status, task.status.lower()),
                        "progress": task.progress,
                        "created_at": task.created_at.isoformat()
                        if task.created_at
                        else "",
                        "updated_at": task.updated_at.isoformat()
                        if task.updated_at
                        else "",
                        "started_at": task.started_at.isoformat()
                        if task.started_at
                        else "",
                        "completed_at": task.completed_at.isoformat()
                        if task.completed_at
                        else "",
                        "recommendation": recommendation,
                    }
                )

            return {"total": total, "items": task_list}

        finally:
            db.close()

    @staticmethod
    def normalize_status(db_status: str) -> str:
        status_mapping = {
            "COMPLETED": "success",
            "FAILED": "failed",
            "PENDING": "pending",
            "PROCESSING": "running",
            "CANCELLED": "cancelled",
        }
        return status_mapping.get(db_status.upper(), db_status.lower())

    @staticmethod
    def normalize_history_item(
        task: AnalysisTask, result: Optional[AnalysisResult] = None
    ) -> Dict[str, Any]:
        request_params = task.request_params or {}

        return {
            "task_id": task.task_id,
            "ticker": task.symbol,
            "date": task.created_at.strftime("%Y-%m-%d") if task.created_at else "",
            "created_at": task.created_at.isoformat() if task.created_at else "",
            "status": AnalysisService.normalize_status(task.status),
            "summary": result.summary if result else "",
            "analysts": request_params.get(
                "analysts", ["market", "social", "news", "fundamentals"]
            ),
            "research_depth": request_params.get("research_depth", 3),
            "recommendation": result.recommendation if result else None,
        }


analysis_service = AnalysisService()
