"""
分析任务相关API路由
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime
from sqlalchemy import func
from app.services.analysis_service import analysis_service
from app.schemas.response import (
    SuccessResponse, ErrorResponse, ErrorDetail,
    AnalysisConfig, AnalysisTask, AnalysisReports,
    HistoryItem, PaginatedResponse, TaskProgress
)

router = APIRouter()


# 为符合API规范，添加POST请求体支持
from pydantic import BaseModel

class AnalysisRequest(BaseModel):
    ticker: str
    date: str
    analysts: list
    research_depth: int


@router.post("/start")
async def start_analysis_post(request: AnalysisRequest):
    """
    启动分析任务（符合API规范，使用请求体）

    - **request**: 分析请求参数
    """
    try:
        # 调用服务创建分析任务，使用传入的参数
        task_info = analysis_service.create_analysis_task(
            symbol=request.ticker,
            analysis_type="comprehensive",
            analysts=request.analysts,
            research_depth=request.research_depth
        )

        # 转换为规范格式
        config = AnalysisConfig(
            ticker=request.ticker,
            date=request.date,
            analysts=request.analysts,
            research_depth=request.research_depth
        )

        analysis_task = AnalysisTask(
            task_id=task_info["task_id"],
            config=config,
            status="pending",  # 映射为规范状态
            created_at=datetime.now().isoformat()
        )

        return SuccessResponse(
            data=analysis_task,
            message="分析任务已启动"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"启动分析任务失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )




@router.get("/history")
async def get_analysis_history(
    page: int = Query(1, description="页码，从 1 开始（默认: 1）"),
    limit: int = Query(20, description="每页数量（默认: 20，最大: 100）"),
    ticker: Optional[str] = Query(None, description="按股票代码筛选（可选）"),
    date_from: Optional[str] = Query(None, description="开始日期，格式 YYYY-MM-DD（可选）"),
    date_to: Optional[str] = Query(None, description="结束日期，格式 YYYY-MM-DD（可选）"),
    status: Optional[str] = Query(None, description="按状态筛选，可选值：pending, running, success, failed, cancelled（可选）"),
    include_reports: bool = Query(False, description="是否包含完整报告数据（可选，默认: false）")
):
    """
    获取历史记录列表（符合API规范）

    - **page**: 页码，从 1 开始（默认: 1）
    - **limit**: 每页数量（默认: 20，最大: 100）
    - **ticker**: 按股票代码筛选（可选）
    - **date_from**: 开始日期，格式 YYYY-MM-DD（可选）
    - **date_to**: 结束日期，格式 YYYY-MM-DD（可选）
    - **status**: 按状态筛选（可选）
    - **include_reports**: 是否包含完整报告数据（可选，默认: false）
    """
    try:
        # 转换参数名称
        offset = (page - 1) * limit

        history = analysis_service.get_analysis_history(
            symbol=ticker,
            include_reports=include_reports,  # 传递参数
            limit=limit,
            offset=offset
        )

        # 转换历史记录项为规范格式
        history_items = []
        for item in history["items"]:
            # 状态映射
            status_mapping = {
                "pending": "pending",
                "processing": "running",
                "completed": "success",
                "failed": "failed",
                "cancelled": "cancelled"
            }
            normalized_status = status_mapping.get(item["status"], item["status"])

            if include_reports:
                # 包含完整报告的响应
                history_item = {
                    "task_id": item["task_id"],
                    "ticker": item["symbol"],
                    "date": item["created_at"][:10] if item["created_at"] else "",
                    "created_at": item["created_at"],
                    "status": normalized_status,
                    "summary": item.get("summary", ""),
                    "analysts": item.get("analysts", ["market", "social", "news", "fundamentals"]),
                    "research_depth": item.get("research_depth", 3),
                    # 顶层返回 recommendation
                    "recommendation": item.get("recommendation"),
                    # 完整的报告数据
                    "report_data": {
                        "recommendation": item.get("recommendation"),
                        "risk_level": item.get("risk_level"),
                        "confidence_score": item.get("confidence_score"),
                        "detailed_analysis": item.get("detailed_analysis"),
                        "financial_metrics": item.get("financial_metrics"),
                        "technical_indicators": item.get("technical_indicators"),
                        "market_sentiment": item.get("market_sentiment"),
                        "news_analysis": item.get("news_analysis"),
                        "agents_results": item.get("agents_results"),
                        "result_created_at": item.get("result_created_at")
                    }
                }
            else:
                # 简化的响应（向后兼容）
                history_item = HistoryItem(
                    task_id=item["task_id"],
                    ticker=item["symbol"],
                    date=item["created_at"][:10] if item["created_at"] else "",
                    created_at=item["created_at"],
                    status=normalized_status,
                    summary=item.get("summary", ""),
                    recommendation=item.get("recommendation"),
                    analysts=item.get("analysts", ["market", "social", "news", "fundamentals"]),
                    research_depth=item.get("research_depth", 3)
                )

            history_items.append(history_item)

        # 构造分页信息
        total_pages = (history["total"] + limit - 1) // limit
        pagination = {
            "page": page,
            "limit": limit,
            "total": history["total"],
            "total_pages": total_pages
        }

        paginated_response = PaginatedResponse(
            items=history_items,
            pagination=pagination
        )

        return SuccessResponse(
            data=paginated_response,
            message="历史记录获取成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取分析历史记录失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )




@router.get("/status/{task_id}")
async def get_analysis_status(task_id: str):
    """
    查询分析状态（符合API规范）

    - **task_id**: 任务ID
    """
    try:
        # 获取任务状态
        status_info = analysis_service.get_task_status(task_id)

        # 映射状态
        status_mapping = {
            "pending": "pending",
            "processing": "running",  # 映射为规范状态
            "completed": "success",   # 映射为规范状态
            "failed": "failed",
            "cancelled": "cancelled"
        }
        normalized_status = status_mapping.get(status_info["status"], status_info["status"])

        # 构造返回数据
        # progress保持为整数（百分比）以兼容前端
        progress_value = status_info.get("progress", 0)
        current_step = status_info.get("current_step", "")
        request_params = status_info.get("request_params", {})

        # 构建 config
        config = AnalysisConfig(
            ticker=status_info.get("symbol", ""),
            date=status_info.get("created_at", "")[:10] if status_info.get("created_at") else "",
            analysts=request_params.get("analysts", []),
            research_depth=request_params.get("research_depth", 3),
            llm_provider=request_params.get("llm_provider"),
            estimated_cost=request_params.get("estimated_cost")
        )

        # Try to fetch summary from AnalysisResult if available
        summary = None
        if normalized_status == "success":
            result_record = analysis_service.get_analysis_result(task_id)
            if result_record:
                summary = result_record.get("summary")

        analysis_task = AnalysisTask(
            task_id=status_info["task_id"],
            config=config,
            status=normalized_status,
            summary=summary,  # Populate summary
            progress=progress_value if isinstance(progress_value, int) else None,  # 确保progress是整数或None
            created_at=status_info.get("created_at", datetime.now().isoformat()),  # 从数据库获取实际时间
            updated_at=datetime.now().isoformat(),  # 从数据库获取实际时间
            started_at=status_info.get("started_at"),  # 从数据库获取实际时间
            completed_at=status_info.get("completed_at")  # 从数据库获取实际时间
        )

        return SuccessResponse(
            data=analysis_task,
            message=f"任务状态: {normalized_status}"
        )
    except ValueError as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="TASK_NOT_FOUND",
                message=str(e)
            ),
            timestamp=datetime.now().isoformat()
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取分析任务状态失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/result/{task_id}")
async def get_analysis_result(task_id: str):
    """
    获取分析结果（符合API规范）

    - **task_id**: 任务ID
    """
    try:
        # 获取分析结果
        result = analysis_service.get_analysis_result(task_id)
        if result is None:
            return ErrorResponse(
                error=ErrorDetail(
                    code="RESULT_NOT_FOUND",
                    message="分析结果不存在或任务未完成"
                ),
                timestamp=datetime.now().isoformat()
            )

        # 获取任务状态信息
        status_info = analysis_service.get_task_status(task_id)

        # 构造返回数据
        # 映射状态
        status_mapping = {
            "pending": "pending",
            "processing": "running",
            "completed": "success",
            "failed": "failed",
            "cancelled": "cancelled"
        }
        normalized_status = status_mapping.get(status_info.get("status"), "unknown")

        # 构造返回数据
        analysis_result = {
            "task_id": task_id,
            "status": normalized_status,
            "ticker": status_info.get("symbol", ""),
            "created_at": result.get("created_at", ""),
            "completed_at": result.get("created_at", ""), 
            "summary": result.get("summary", ""),
            "recommendation": result.get("recommendation", ""),
            "risk_level": result.get("risk_level", ""),
            "confidence_score": result.get("confidence_score", 0.0),
            "detailed_analysis": result.get("detailed_analysis", {}),
            "financial_metrics": result.get("financial_metrics", {}),
            "technical_indicators": result.get("technical_indicators", {}),
            "market_sentiment": result.get("market_sentiment", {}),
            "news_analysis": result.get("news_analysis", {}),
            "agents_results": result.get("agents_results", {}),
            "messages": result.get("messages", []),
            # 添加解析后的字段
            "company_of_interest": result.get("company_of_interest", ""),
            "trade_date": result.get("trade_date", ""),
            "market_report": result.get("market_report", ""),
            "sentiment_report": result.get("sentiment_report", ""),
            "news_report": result.get("news_report", ""),
            "fundamentals_report": result.get("fundamentals_report", ""),
            "investment_plan": result.get("investment_plan", ""),
            "trader_investment_plan": result.get("trader_investment_plan", ""),
            "final_trade_decision": result.get("final_trade_decision", ""),
            "investment_debate_state": result.get("investment_debate_state", {}),
            "risk_debate_state": result.get("risk_debate_state", {}),
        }

        return SuccessResponse(
            data=analysis_result,
            message="分析结果获取成功"
        )
    except ValueError as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="TASK_NOT_FOUND",
                message=str(e)
            ),
            timestamp=datetime.now().isoformat()
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取分析结果失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.post("/stop/{task_id}")
async def stop_analysis_task(task_id: str):
    """
    停止分析任务（符合API规范）

    - **task_id**: 任务ID
    """
    try:
        # 验证任务ID格式
        if not task_id or len(task_id.strip()) == 0:
            return ErrorResponse(
                error=ErrorDetail(
                    code="INVALID_TASK_ID",
                    message="任务ID不能为空"
                ),
                timestamp=datetime.now().isoformat()
            )

        # 检查任务是否存在
        try:
            status_info = analysis_service.get_task_status(task_id)
        except (ValueError, Exception) as e:
            return ErrorResponse(
                error=ErrorDetail(
                    code="TASK_NOT_FOUND",
                    message=str(e)
                ),
                timestamp=datetime.now().isoformat()
            )

        # 检查任务状态 - 只有pending和processing状态的任务才能取消
        current_status = status_info["status"]
        cancellable_statuses = ["pending", "processing"]

        if current_status not in cancellable_statuses:
            status_mapping = {
                "pending": "等待执行",
                "processing": "执行中",
                "completed": "已完成",
                "failed": "已失败",
                "cancelled": "已取消"
            }
            status_display = status_mapping.get(current_status, current_status)

            return ErrorResponse(
                error=ErrorDetail(
                    code="TASK_NOT_CANCELLABLE",
                    message=f"任务当前状态为'{status_display}'，无法取消",
                    details={"current_status": current_status}
                ),
                timestamp=datetime.now().isoformat()
            )

        # 执行取消操作
        cancel_result = analysis_service.cancel_analysis_task(task_id)

        if not cancel_result:
            return ErrorResponse(
                error=ErrorDetail(
                    code="CANCEL_FAILED",
                    message="取消任务操作失败"
                ),
                timestamp=datetime.now().isoformat()
            )

        # 映射状态为规范格式
        status_mapping = {
            "pending": "pending",
            "processing": "running",
            "completed": "success",
            "failed": "failed",
            "cancelled": "cancelled"
        }
        normalized_status = status_mapping.get("cancelled", "cancelled")

        # 构造返回数据
        cancel_response = {
            "task_id": task_id,
            "cancelled": True,
            "status": normalized_status,
            "message": "任务已成功取消",
            "cancelled_at": datetime.now().isoformat()
        }

        return SuccessResponse(
            data=cancel_response,
            message="分析任务已取消"
        )

    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"取消分析任务失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/token/{task_id}")
async def get_websocket_token(task_id: str):
    """
    获取WebSocket连接的访问令牌

    - **task_id**: 任务ID
    """
    try:
        # 验证任务是否存在
        status_info = analysis_service.get_task_status(task_id)

        # 生成WebSocket访问令牌
        from app.core.websocket_security import create_task_token
        token = create_task_token(task_id)

        return SuccessResponse(
            data={"token": token},
            message="WebSocket令牌获取成功"
        )
    except ValueError as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="TASK_NOT_FOUND",
                message=str(e)
            ),
            timestamp=datetime.now().isoformat()
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取WebSocket令牌失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/tasks")
async def get_analysis_tasks(
    page: int = Query(1, description="页码，从 1 开始（默认: 1）"),
    limit: int = Query(20, description="每页数量（默认: 20，最大: 100）"),
    ticker: Optional[str] = Query(None, description="按股票代码筛选（可选）"),
    status: Optional[str] = Query(None, description="按状态筛选，可选值：pending, running, success, failed, cancelled（可选）"),
    date_from: Optional[str] = Query(None, description="开始日期，格式 YYYY-MM-DD（可选）"),
    date_to: Optional[str] = Query(None, description="结束日期，格式 YYYY-MM-DD（可选）")
):
    """
    获取所有分析任务列表，支持筛选和分页（包括待处理、运行中、已完成等所有状态的任务）

    - **page**: 页码，从 1 开始（默认: 1）
    - **limit**: 每页数量（默认: 20，最大: 100）
    - **ticker**: 按股票代码筛选（可选）
    - **status**: 按状态筛选，可选值：pending, running, success, failed, cancelled（可选）
    - **date_from**: 开始日期，格式 YYYY-MM-DD（可选）
    - **date_to**: 结束日期，格式 YYYY-MM-DD（可选）
    """
    try:
        # 验证参数
        if page < 1:
            return ErrorResponse(
                error=ErrorDetail(
                    code="INVALID_REQUEST",
                    message="页码必须大于等于1"
                ),
                timestamp=datetime.now().isoformat()
            )

        if limit < 1 or limit > 100:
            return ErrorResponse(
                error=ErrorDetail(
                    code="INVALID_REQUEST",
                    message="每页数量必须在1-100之间"
                ),
                timestamp=datetime.now().isoformat()
            )

        # 验证日期格式
        if date_from:
            try:
                datetime.strptime(date_from, "%Y-%m-%d")
            except ValueError:
                return ErrorResponse(
                    error=ErrorDetail(
                        code="INVALID_REQUEST",
                        message="开始日期格式错误，应为 YYYY-MM-DD"
                    ),
                    timestamp=datetime.now().isoformat()
                )

        if date_to:
            try:
                datetime.strptime(date_to, "%Y-%m-%d")
            except ValueError:
                return ErrorResponse(
                    error=ErrorDetail(
                        code="INVALID_REQUEST",
                        message="结束日期格式错误，应为 YYYY-MM-DD"
                    ),
                    timestamp=datetime.now().isoformat()
                )

        # 验证状态值
        if status:
            valid_statuses = ["pending", "running", "success", "failed", "cancelled"]
            if status not in valid_statuses:
                return ErrorResponse(
                    error=ErrorDetail(
                        code="INVALID_REQUEST",
                        message=f"无效的状态值: {status}，有效值为: {', '.join(valid_statuses)}"
                    ),
                    timestamp=datetime.now().isoformat()
                )

        # 计算偏移量
        offset = (page - 1) * limit

        # 获取任务列表
        tasks_data = analysis_service.get_all_tasks(
            symbol=ticker,
            status=status,
            date_from=date_from,
            date_to=date_to,
            limit=limit,
            offset=offset
        )

        # 获取各状态统计（独立于筛选条件）
        from app.models.analysis import AnalysisTask
        from app.core.database import SessionLocal

        db = SessionLocal()
        try:
            # 使用原始 SQL 避免 ORM 模型序列化问题
            from sqlalchemy import text
            result = db.execute(
                text("""
                    SELECT
                        COUNT(*) as total,
                        COUNT(*) FILTER (WHERE status = 'pending') as pending,
                        COUNT(*) FILTER (WHERE status = 'processing') as running,
                        COUNT(*) FILTER (WHERE status = 'completed') as success,
                        COUNT(*) FILTER (WHERE status = 'failed') as failed
                    FROM analysis_tasks
                """)
            ).fetchone()
            stats = {
                "total": result[0] or 0,
                "pending": result[1] or 0,
                "running": result[2] or 0,
                "success": result[3] or 0,
                "failed": result[4] or 0,
            }
        finally:
            db.close()

        # 构造分页信息
        total_pages = (tasks_data["total"] + limit - 1) // limit
        pagination = {
            "page": page,
            "limit": limit,
            "total": tasks_data["total"],
            "total_pages": total_pages,
            "stats": stats
        }

        return SuccessResponse(
            data={"items": tasks_data["items"], "pagination": pagination},
            message="任务列表获取成功"
        )
    except ValueError as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INVALID_REQUEST",
                message=str(e)
            ),
            timestamp=datetime.now().isoformat()
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取分析任务列表失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/events/{task_id}")
async def get_analysis_events(task_id: str, since: int = Query(0, description="时间戳（毫秒）")):
    """获取指定时间戳之后的事件（用于断线重连）"""
    try:
        # 获取任务状态
        status_info = analysis_service.get_task_status(task_id)
        
        events = []
        
        # 1. 构造当前状态的 task_update 事件
        # 这是状态同步，所以只需要当前的最新状态
        status_mapping = {
            "pending": "pending",
            "processing": "running",
            "completed": "success",
            "failed": "failed",
            "cancelled": "cancelled"
        }
        normalized_status = status_mapping.get(status_info.get("status"), "unknown")
        
        events.append({
            "type": "task_update",
            "task_id": task_id,
            "timestamp": int(datetime.now().timestamp() * 1000),
            "payload": {
                "status": normalized_status,
                "progress": status_info.get("progress", 0),
                "current_agent": status_info.get("current_step")
            }
        })
        
        # 2. 构造日志 update 事件 (如果有日志存储则在此处添加)
        # 目前 AnalysisTask 不存储日志，所以只能同步状态

        return events
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取事件失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )

