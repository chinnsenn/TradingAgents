"""
分析服务层
处理分析任务的创建、执行和管理
"""
import uuid
from typing import Optional, Dict, Any
from datetime import datetime
from celery import Celery

# 导入数据库模型
from app.models.analysis import (
    AnalysisTask, AnalysisResult, AnalysisStatus, AnalysisType,
    AnalysisDetailedData, AnalysisAgentResults, AnalysisDebateStates,
    AnalysisDataType, DebateType
)
from app.core.database import SessionLocal
from app.core.config import settings
# 导入缓存模块
from app.core.cache import (
    cache_analysis_result,
    get_cached_analysis_result,
    invalidate_analysis_cache
)


class AnalysisService:
    """
    分析服务类
    负责管理分析任务和分析结果
    """

    def __init__(self):
        # 复用已配置的Celery应用实例
        from worker import celery_app as app
        self.celery_app = app

    def create_analysis_task(
        self,
        symbol: str,
        analysis_type: str = "comprehensive",
        **kwargs
    ) -> Dict[str, Any]:
        """
        创建分析任务

        Args:
            symbol: 股票代码
            analysis_type: 分析类型
            **kwargs: 其他参数

        Returns:
            任务信息
        """
        # 延迟导入Celery任务以避免循环导入
        from tasks.analysis_tasks import run_analysis

        # 生成任务ID
        task_id = str(uuid.uuid4())

        # 创建数据库会话
        db = SessionLocal()

        try:
            # 保存任务到数据库
            task = AnalysisTask(
                task_id=task_id,
                symbol=symbol,
                analysis_type=analysis_type,
                status=AnalysisStatus.PENDING,
                request_params=kwargs,
                created_at=datetime.now()
            )
            db.add(task)
            db.commit()

            # 提交Celery任务
            celery_task = run_analysis.apply_async(
                args=[task_id, symbol, analysis_type],
                kwargs=kwargs
            )

            # 更新数据库中的实际Celery任务ID
            task.celery_task_id = celery_task.id
            db.commit()

            return {
                "task_id": task_id,
                "symbol": symbol,
                "analysis_type": analysis_type,
                "status": "pending",
                "message": "分析任务已创建"
            }

        except Exception as e:
            # 回滚数据库更改
            db.rollback()
            raise Exception(f"创建分析任务失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """
        获取任务状态

        Args:
            task_id: 任务ID

        Returns:
            任务状态信息
        """
        # 延迟导入Celery任务以避免循环导入
        from tasks.analysis_tasks import run_analysis

        # 创建数据库会话
        db = SessionLocal()

        try:
            # 从数据库查询任务状态
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if not task:
                raise ValueError(f"任务不存在: {task_id}")

            # 使用数据库中存储的实际Celery任务ID
            celery_task_id = task.celery_task_id or task_id
            celery_task = run_analysis.AsyncResult(celery_task_id)

            # 获取Celery任务状态
            celery_status = celery_task.status

            # 映射Celery状态到我们的状态
            if celery_status == "PENDING":
                status = "pending"
            elif celery_status == "STARTED":
                status = "processing"
            elif celery_status == "SUCCESS":
                status = "completed"
            elif celery_status == "FAILURE":
                status = "failed"
            else:
                status = celery_status.lower()

            # 获取进度信息
            progress = task.progress
            current_step = task.current_step or "等待执行"

            # 如果Celery任务有进度信息，则使用它
            if hasattr(celery_task, 'info') and celery_task.info and 'current' in celery_task.info:
                progress = celery_task.info['current']
                if 'status' in celery_task.info:
                    current_step = celery_task.info['status']

            # 返回包含时间信息的完整状态信息
            result = {
                "task_id": task_id,
                "status": status,
                "progress": progress,
                "current_step": current_step,
                "created_at": task.created_at.isoformat() if task.created_at else None,
                "started_at": task.started_at.isoformat() if task.started_at else None,
                "completed_at": task.completed_at.isoformat() if task.completed_at else None,
                "symbol": task.symbol,
                "analysis_type": task.analysis_type.value if hasattr(task.analysis_type, 'value') else task.analysis_type,
                "request_params": task.request_params,
                "message": f"任务状态: {status}"
            }

            return result

        except Exception as e:
            raise Exception(f"获取任务状态失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def get_analysis_result(self, task_id: str) -> Optional[Dict[str, Any]]:
        """
        获取分析结果（仅从规范化新表读取）

        Args:
            task_id: 任务ID

        Returns:
            分析结果
        """
        # 先尝试从缓存获取
        cached_result = get_cached_analysis_result(task_id)
        if cached_result:
            return cached_result

        # 创建数据库会话
        db = SessionLocal()

        try:
            # 从数据库查询分析结果
            result = db.query(AnalysisResult).filter(AnalysisResult.task_id == task_id).first()
            if not result:
                return None

            # 构建返回数据（API 兼容格式）
            result_data = {
                "task_id": task_id,
                "summary": result.summary,
                "recommendation": result.recommendation,
                "risk_level": result.risk_level,
                "confidence_score": result.confidence_score,
                "company_of_interest": result.company_of_interest,
                "trade_date": result.trade_date.isoformat() if result.trade_date else None,
                "final_trade_decision": result.final_trade_decision,
                "created_at": result.created_at.isoformat()
            }

            # ===== 从新表读取详细数据=====
            # 从详细数据表读取数据
            detailed_data_map = {}
            for dd in result.detailed_data:
                if dd.data_content:
                    detailed_data_map[dd.data_type.value] = dd.data_content
                elif dd.data_text:
                    detailed_data_map[dd.data_type.value] = dd.data_text

            # 填充API响应字段
            result_data.update({
                "detailed_analysis": detailed_data_map.get("detailed_analysis", {}),
                "financial_metrics": detailed_data_map.get("financial_metrics", {}),
                "technical_indicators": detailed_data_map.get("technical_indicators", {}),
                "market_sentiment": detailed_data_map.get("market_sentiment", {}),
                "news_analysis": detailed_data_map.get("news_analysis", {}),
                "market_report": detailed_data_map.get("market_report", ""),
                "sentiment_report": detailed_data_map.get("sentiment_report", ""),
                "news_report": detailed_data_map.get("news_report", ""),
                "fundamentals_report": detailed_data_map.get("fundamentals_report", ""),
                "investment_plan": detailed_data_map.get("investment_plan", ""),
                "trader_investment_plan": detailed_data_map.get("trader_investment_plan", ""),
            })

            # 读取智能体结果
            if result.agent_results:
                result_data["agents_results"] = result.agent_results.agents_results
            else:
                result_data["agents_results"] = {}

            # 读取辩论状态
            debate_map = {ds.debate_type.value: ds.debate_state for ds in result.debate_states}
            result_data["investment_debate_state"] = debate_map.get("investment")
            result_data["risk_debate_state"] = debate_map.get("risk")

            print(f"[规范化读取] 任务 {task_id} 从新表结构读取数据")

            # 将结果写入缓存（TTL 1小时）
            cache_analysis_result(task_id, result_data)

            return result_data

        except Exception as e:
            raise Exception(f"获取分析结果失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def get_analysis_history(
        self,
        symbol: Optional[str] = None,
        include_reports: bool = False,  # 新增参数
        limit: int = 20,
        offset: int = 0
    ) -> Dict[str, Any]:
        """
        获取分析历史记录

        Args:
            symbol: 股票代码（可选）
            include_reports: 是否包含完整报告数据（可选，默认: false）
            limit: 返回数量限制
            offset: 偏移量

        Returns:
            历史记录列表
        """
        # 创建数据库会话
        db = SessionLocal()

        try:
            if include_reports:
                # 关联查询任务和结果表，获取完整报告数据
                query = db.query(AnalysisTask, AnalysisResult).outerjoin(
                    AnalysisResult, AnalysisTask.task_id == AnalysisResult.task_id
                ).order_by(AnalysisTask.created_at.desc())

                if symbol:
                    query = query.filter(AnalysisTask.symbol == symbol)

                results = query.offset(offset).limit(limit).all()

                history = []
                for task, result in results:
                    # 提取请求参数中的配置信息
                    request_params = task.request_params or {}

                    # 为符合API规范，使用默认的分析师列表和研究深度
                    # 在实际应用中，这些应该从request_params中获取
                    analysts = request_params.get('analysts', ['market', 'social', 'news', 'fundamentals'])
                    research_depth = request_params.get('research_depth', 3)

                    # 从关联表查询详细数据
                    detailed_data_map = {}
                    if result:
                        # 查询 detailed_data
                        detailed_data_query = db.query(AnalysisDetailedData).filter(
                            AnalysisDetailedData.result_id == result.id
                        )
                        for dd in detailed_data_query.all():
                            if dd.data_content:
                                detailed_data_map[dd.data_type.value] = dd.data_content
                            else:
                                detailed_data_map[dd.data_type.value] = dd.data_text

                        # 查询 agents_results
                        agent_results = db.query(AnalysisAgentResults).filter(
                            AnalysisAgentResults.result_id == result.id
                        ).first()

                    # 构建历史项，包含分析结果
                    history_item = {
                        "task_id": task.task_id,
                        "symbol": task.symbol,
                        "analysis_type": task.analysis_type.value if hasattr(task.analysis_type, 'value') else task.analysis_type,
                        "status": task.status.value if hasattr(task.status, 'value') else task.status,
                        "progress": task.progress,
                        "created_at": task.created_at.isoformat(),
                        "completed_at": task.completed_at.isoformat() if task.completed_at else None,
                        "request_params": request_params,
                        "analysts": analysts,
                        "research_depth": research_depth,
                        # 从 AnalysisResult 直接获取的字段
                        "summary": result.summary if result else "",
                        "recommendation": result.recommendation if result else None,
                        "risk_level": result.risk_level if result else None,
                        "confidence_score": result.confidence_score if result else None,
                        # 从 detailed_data 关联表获取的字段
                        "detailed_analysis": detailed_data_map.get("detailed_analysis", {}),
                        "financial_metrics": detailed_data_map.get("financial_metrics", {}),
                        "technical_indicators": detailed_data_map.get("technical_indicators", {}),
                        "market_sentiment": detailed_data_map.get("market_sentiment", {}),
                        "news_analysis": detailed_data_map.get("news_analysis", {}),
                        "agents_results": agent_results.agents_results if agent_results else None,
                        "result_created_at": result.created_at.isoformat() if result and result.created_at else None
                    }
                    history.append(history_item)
            else:
                # 即使不包含完整报告，也关联查询以获取基本摘要信息
                query = db.query(AnalysisTask, AnalysisResult).outerjoin(
                    AnalysisResult, AnalysisTask.task_id == AnalysisResult.task_id
                ).order_by(AnalysisTask.created_at.desc())

                if symbol:
                    query = query.filter(AnalysisTask.symbol == symbol)

                results = query.offset(offset).limit(limit).all()

                history = []
                for task, result in results:
                    # 提取请求参数中的配置信息
                    request_params = task.request_params or {}

                    # 为符合API规范，使用默认的分析师列表和研究深度
                    # 在实际应用中，这些应该从request_params中获取
                    analysts = request_params.get('analysts', ['market', 'social', 'news', 'fundamentals'])
                    research_depth = request_params.get('research_depth', 3)

                    history_item = {
                        "task_id": task.task_id,
                        "symbol": task.symbol,
                        "analysis_type": task.analysis_type.value if hasattr(task.analysis_type, 'value') else task.analysis_type,
                        "status": task.status.value if hasattr(task.status, 'value') else task.status,
                        "progress": task.progress,
                        "created_at": task.created_at.isoformat(),
                        "completed_at": task.completed_at.isoformat() if task.completed_at else None,
                        "request_params": request_params,
                        "analysts": analysts,
                        "research_depth": research_depth,
                        # 即使不包含完整报告，也获取基本摘要
                        "summary": result.summary if result else ""
                    }
                    history.append(history_item)

            # 获取总数量
            total_query = db.query(AnalysisTask)
            if symbol:
                total_query = total_query.filter(AnalysisTask.symbol == symbol)
            total = total_query.count()

            return {
                "total": total,
                "items": history
            }

        except Exception as e:
            raise Exception(f"获取分析历史记录失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def get_all_tasks(
        self,
        symbol: Optional[str] = None,
        status: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        limit: int = 20,
        offset: int = 0
    ) -> Dict[str, Any]:
        """
        获取所有分析任务列表，支持筛选和分页

        Args:
            symbol: 股票代码筛选（可选）
            status: 状态筛选（可选）- API规范值: pending, running, success, failed, cancelled
            date_from: 开始日期筛选，格式 YYYY-MM-DD（可选）
            date_to: 结束日期筛选，格式 YYYY-MM-DD（可选）
            limit: 每页数量限制
            offset: 偏移量

        Returns:
            包含任务列表和总数的字典
        """
        from datetime import datetime, date
        from sqlalchemy import and_

        # 创建数据库会话
        db = SessionLocal()

        try:
            # 从数据库查询所有分析任务
            query = db.query(AnalysisTask).order_by(AnalysisTask.created_at.desc())

            # 应用股票代码筛选
            if symbol:
                query = query.filter(AnalysisTask.symbol == symbol)

            # 应用状态筛选（需要映射API规范值到内部枚举值）
            if status:
                # 映射API规范状态到内部枚举值
                status_mapping = {
                    "pending": AnalysisStatus.PENDING,
                    "running": AnalysisStatus.PROCESSING,
                    "success": AnalysisStatus.COMPLETED,
                    "failed": AnalysisStatus.FAILED,
                    "cancelled": AnalysisStatus.CANCELLED
                }
                if status in status_mapping:
                    internal_status = status_mapping[status]
                    query = query.filter(AnalysisTask.status == internal_status)
                else:
                    raise ValueError(f"无效的状态值: {status}")

            # 应用日期范围筛选
            if date_from:
                from datetime import datetime
                date_from_obj = datetime.strptime(date_from, "%Y-%m-%d")
                query = query.filter(AnalysisTask.created_at >= date_from_obj)

            if date_to:
                from datetime import datetime
                from datetime import datetime as dt_module
                date_to_obj = dt_module.strptime(date_to, "%Y-%m-%d")
                # 包含整个日期，直到当天的23:59:59
                from datetime import time
                date_to_obj = datetime.combine(date_to_obj.date(), time.max)
                query = query.filter(AnalysisTask.created_at <= date_to_obj)

            # 获取总数量（应用相同的筛选条件）
            total_query = db.query(AnalysisTask)
            if symbol:
                total_query = total_query.filter(AnalysisTask.symbol == symbol)
            if status:
                if status in status_mapping:
                    internal_status = status_mapping[status]
                    total_query = total_query.filter(AnalysisTask.status == internal_status)
            if date_from:
                total_query = total_query.filter(AnalysisTask.created_at >= date_from_obj)
            if date_to:
                total_query = total_query.filter(AnalysisTask.created_at <= date_to_obj)
            total = total_query.count()

            # 应用分页
            tasks = query.offset(offset).limit(limit).all()

            # 转换任务为API规范格式
            from app.schemas.response import AnalysisTask as AnalysisTaskSchema, AnalysisConfig, TaskProgress
            task_list = []
            for task in tasks:
                # 提取请求参数中的配置信息
                request_params = task.request_params or {}

                # 为符合API规范，使用默认的分析师列表和研究深度
                # 在实际应用中，这些应该从request_params中获取
                analysts = request_params.get('analysts', ['market', 'social', 'news', 'fundamentals'])
                research_depth = request_params.get('research_depth', 3)

                # 映射内部状态到API规范状态
                reverse_status_mapping = {
                    AnalysisStatus.PENDING: "pending",
                    AnalysisStatus.PROCESSING: "running",
                    AnalysisStatus.COMPLETED: "success",
                    AnalysisStatus.FAILED: "failed",
                    AnalysisStatus.CANCELLED: "cancelled"
                }
                api_status = reverse_status_mapping.get(task.status, task.status.value if hasattr(task.status, 'value') else task.status)

                # 从 analysis_results 表获取 recommendation
                result = db.query(AnalysisResult).filter(AnalysisResult.task_id == task.task_id).first()
                recommendation = result.recommendation if result else None

                # 构造配置对象
                config = AnalysisConfig(
                    ticker=task.symbol,
                    date=task.created_at.strftime("%Y-%m-%d") if task.created_at else "",
                    analysts=analysts,
                    research_depth=research_depth
                )

                # 构造任务对象
                task_schema = AnalysisTaskSchema(
                    task_id=task.task_id,
                    config=config,
                    status=api_status,
                    created_at=task.created_at.isoformat() if task.created_at else "",
                    updated_at=task.updated_at.isoformat() if task.updated_at else "",
                    started_at=task.started_at.isoformat() if task.started_at else "",
                    completed_at=task.completed_at.isoformat() if task.completed_at else "",
                    progress=task.progress,  # 使用整数进度值，而不是TaskProgress对象
                    recommendation=recommendation
                )

                task_list.append(task_schema)

            return {
                "total": total,
                "items": task_list
            }

        except Exception as e:
            raise Exception(f"获取分析任务列表失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def cancel_analysis_task(self, task_id: str) -> bool:
        """
        取消分析任务

        Args:
            task_id: 任务ID

        Returns:
            是否成功取消
        """
        # 创建数据库会话
        db = SessionLocal()

        try:
            # 取消Celery任务
            self.celery_app.control.revoke(task_id, terminate=True)

            # 更新数据库中的任务状态
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.CANCELLED
                task.completed_at = datetime.now()
                db.commit()

            return True

        except Exception as e:
            db.rollback()
            raise Exception(f"取消分析任务失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def update_task_progress(
        self,
        task_id: str,
        progress: int,
        current_step: str,
        status: str = "processing"
    ):
        """
        更新任务进度

        Args:
            task_id: 任务ID
            progress: 进度百分比
            current_step: 当前步骤
            status: 任务状态
        """
        # 创建数据库会话
        db = SessionLocal()

        try:
            # 更新数据库中的任务进度
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.progress = progress
                task.current_step = current_step
                task.status = status
                if status == "processing" and not task.started_at:
                    task.started_at = datetime.now()
                db.commit()

        except Exception as e:
            db.rollback()
            raise Exception(f"更新任务进度失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def save_analysis_result(
        self,
        task_id: str,
        result_data: Dict[str, Any]
    ):
        """
        保存分析结果（仅写入规范化新表结构）

        Args:
            task_id: 任务ID
            result_data: 分析结果数据
        """
        # 创建数据库会话
        db = SessionLocal()

        try:
            # 解析detailed_analysis字段并提取特定字段
            detailed_analysis = result_data.get("detailed_analysis", {})

            # 字段名映射，处理可能的字段名变化
            FIELD_MAPPINGS = {
                'company_of_interest': ['company_of_interest'],
                'trade_date': ['trade_date'],
                'market_report': ['market_report', 'market_analysis'],
                'sentiment_report': ['sentiment_report', 'sentiment_analysis'],
                'news_report': ['news_report', 'news_analysis'],
                'fundamentals_report': ['fundamentals_report', 'fundamental_analysis'],
                'investment_plan': ['investment_plan', 'investment_strategy'],
                'trader_investment_plan': ['trader_investment_plan', 'trader_investment_decision', 'trader_decision'],
                'final_trade_decision': ['final_trade_decision', 'trade_decision', 'final_decision'],
                'investment_debate_state': ['investment_debate_state', 'invest_debate_state'],
                'risk_debate_state': ['risk_debate_state', 'risk_assessment_state'],
            }

            def get_field_value(data_dict, field_name):
                """
                从数据字典中获取字段值，支持多种可能的字段名
                """
                if not isinstance(data_dict, dict):
                    return None

                possible_names = FIELD_MAPPINGS.get(field_name, [field_name])
                for name in possible_names:
                    if name in data_dict:
                        return data_dict[name]
                return None

            # 从detailed_analysis中提取字段
            company_of_interest = get_field_value(detailed_analysis, 'company_of_interest')
            trade_date = get_field_value(detailed_analysis, 'trade_date')
            final_trade_decision = get_field_value(detailed_analysis, 'final_trade_decision')

            # ===== 1. 创建核心结果记录（仅写入核心字段）=====
            result = AnalysisResult(
                task_id=task_id,
                summary=result_data.get("summary"),
                recommendation=result_data.get("recommendation"),
                risk_level=result_data.get("risk_level"),
                confidence_score=result_data.get("confidence_score"),
                company_of_interest=company_of_interest,
                trade_date=trade_date,
                final_trade_decision=final_trade_decision,
                created_at=datetime.now()
            )
            db.add(result)
            db.flush()  # 获取 result.id

            # ===== 2. 写入详细数据表=====
            detailed_data_items = [
                (AnalysisDataType.DETAILED_ANALYSIS, result_data.get("detailed_analysis"), None),
                (AnalysisDataType.FINANCIAL_METRICS, result_data.get("financial_metrics"), None),
                (AnalysisDataType.TECHNICAL_INDICATORS, result_data.get("technical_indicators"), None),
                (AnalysisDataType.MARKET_SENTIMENT, result_data.get("market_sentiment"), None),
                (AnalysisDataType.NEWS_ANALYSIS, result_data.get("news_analysis"), None),
                (AnalysisDataType.MARKET_REPORT, None, get_field_value(detailed_analysis, 'market_report')),
                (AnalysisDataType.SENTIMENT_REPORT, None, get_field_value(detailed_analysis, 'sentiment_report')),
                (AnalysisDataType.NEWS_REPORT, None, get_field_value(detailed_analysis, 'news_report')),
                (AnalysisDataType.FUNDAMENTALS_REPORT, None, get_field_value(detailed_analysis, 'fundamentals_report')),
                (AnalysisDataType.INVESTMENT_PLAN, None, get_field_value(detailed_analysis, 'investment_plan')),
                (AnalysisDataType.TRADER_INVESTMENT_PLAN, None, get_field_value(detailed_analysis, 'trader_investment_plan')),
            ]

            for data_type, json_content, text_content in detailed_data_items:
                if json_content or text_content:
                    db.add(AnalysisDetailedData(
                        result_id=result.id,
                        data_type=data_type,
                        data_content=json_content,
                        data_text=text_content
                    ))

            # ===== 3. 写入智能体结果表=====
            agents_data = result_data.get("agents_results")
            if agents_data:
                db.add(AnalysisAgentResults(
                    result_id=result.id,
                    agents_results=agents_data
                ))

            # ===== 4. 写入辩论状态表=====
            investment_debate = get_field_value(detailed_analysis, 'investment_debate_state')
            if investment_debate:
                db.add(AnalysisDebateStates(
                    result_id=result.id,
                    debate_type=DebateType.INVESTMENT,
                    debate_state=investment_debate
                ))

            risk_debate = get_field_value(detailed_analysis, 'risk_debate_state')
            if risk_debate:
                db.add(AnalysisDebateStates(
                    result_id=result.id,
                    debate_type=DebateType.RISK,
                    debate_state=risk_debate
                ))

            # 更新任务状态
            task = db.query(AnalysisTask).filter(AnalysisTask.task_id == task_id).first()
            if task:
                task.status = AnalysisStatus.COMPLETED
                task.progress = 100
                task.completed_at = datetime.now()

            db.commit()
            print(f"[规范化存储] 已为任务 {task_id} 写入新表结构")

        except Exception as e:
            db.rollback()
            raise Exception(f"保存分析结果失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()


# 创建全局分析服务实例
analysis_service = AnalysisService()
