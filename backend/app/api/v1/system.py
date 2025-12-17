"""
系统管理相关API路由
"""
from fastapi import APIRouter, HTTPException
from typing import Dict, Any
import os
import sys
from datetime import datetime
from app.schemas.response import SuccessResponse, ErrorResponse, ErrorDetail
from app.schemas.llm import LLMConfigUpdate, APIKeyCreate, BudgetLimitUpdate, APIKeyTestRequest
from app.services.llm_service import llm_service

router = APIRouter()


@router.get("/health")
async def system_health():
    """
    系统健康检查
    """
    try:
        health_info = {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "version": "1.0.0",
            "services": {
                "database": "unknown",  # TODO: 检查数据库连接
                "redis": "unknown",     # TODO: 检查Redis连接
                "celery": "unknown"     # TODO: 检查Celery状态
            }
        }

        return SuccessResponse(
            data=health_info,
            message="系统健康检查成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"健康检查失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/config")
async def get_system_config():
    """
    获取系统配置信息（隐藏敏感信息）
    """
    try:
        # TODO: 从环境变量和配置文件读取
        # 隐藏API密钥等敏感信息
        config = {
            "app_name": "TradingAgents-MiniMax",
            "version": "1.0.0",
            "environment": os.getenv("ENVIRONMENT", "development"),
            "debug": os.getenv("DEBUG", "false").lower() == "true",
            "api_version": "v1",
            "features": {
                "yfinance": os.getenv("ENABLE_YFINANCE", "true").lower() == "true",
                "akshare": os.getenv("ENABLE_AKSHARE", "true").lower() == "true",
                "celery": os.getenv("ENABLE_CELERY", "true").lower() == "true"
            }
        }

        return SuccessResponse(
            data=config,
            message="系统配置获取成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取系统配置失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/logs")
async def get_system_logs(
    lines: int = 100,
    level: str = "INFO"
):
    """
    获取系统日志

    - **lines**: 返回日志行数（默认100）
    - **level**: 日志级别筛选（DEBUG, INFO, WARNING, ERROR）
    """
    try:
        # TODO: 实现日志查看功能
        # 可以从文件或日志服务获取日志
        logs_data = {
            "lines": lines,
            "level": level,
            "logs": [
                {
                    "timestamp": datetime.now().isoformat(),
                    "level": "INFO",
                    "message": "系统启动正常",
                    "source": "main"
                }
            ],
            "message": "日志查看功能待实现"
        }

        return SuccessResponse(
            data=logs_data,
            message="系统日志获取成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取系统日志失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/info")
async def get_system_info():
    """
    获取详细系统信息
    """
    try:
        info = {
            "python_version": sys.version,
            "platform": sys.platform,
            "architecture": os.getenv("ARCHITECTURE", "unknown"),
            "cpu_count": os.cpu_count(),
            "memory": {
                "total": os.getenv("TOTAL_MEMORY", "unknown"),
                "available": os.getenv("AVAILABLE_MEMORY", "unknown")
            },
            "environment": {
                "python_path": sys.path,
                "working_directory": os.getcwd(),
                "environment_variables": {k: v for k, v in os.environ.items() if not k.startswith("_")}
            }
        }

        return SuccessResponse(
            data=info,
            message="系统信息获取成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取系统信息失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.put("/config/llm")
async def update_llm_config(config: LLMConfigUpdate):
    """
    更新LLM配置

    - **config**: LLM配置参数
    """
    try:
        config_dict = config.dict()
        updated_config = llm_service.update_config(config_dict)

        return SuccessResponse(
            data=updated_config,
            message="LLM配置已更新"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="LLM_CONFIG_INVALID",
                message=f"更新LLM配置失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.post("/config/api-keys")
async def create_api_key(key_data: APIKeyCreate):
    """
    配置API密钥

    - **key_data**: API密钥信息
    """
    try:
        key_dict = key_data.dict()
        result = llm_service.manage_api_keys(
            action="create",
            provider=key_data.provider,
            key_data=key_dict
        )

        if result["success"]:
            return SuccessResponse(
                data={"key_id": result["key_id"]},
                message=result["message"]
            )
        else:
            return ErrorResponse(
                error=ErrorDetail(
                    code="API_KEY_NOT_CONFIGURED",
                    message=result["message"]
                ),
                timestamp=datetime.now().isoformat()
            )

    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INVALID_API_KEY",
                message=f"配置API密钥失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/config/api-keys")
async def list_api_keys(provider: str):
    """
    获取API密钥列表（脱敏）

    - **provider**: 提供商名称
    """
    try:
        result = llm_service.manage_api_keys(
            action="list",
            provider=provider
        )

        if result["success"]:
            return SuccessResponse(
                data={"keys": result["keys"], "total": result["total"]},
                message="API密钥列表获取成功"
            )
        else:
            return ErrorResponse(
                error=ErrorDetail(
                    code="API_KEY_NOT_FOUND",
                    message=result["message"]
                ),
                timestamp=datetime.now().isoformat()
            )

    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取API密钥列表失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.delete("/config/api-keys/{key_id}")
async def delete_api_key(key_id: int, provider: str):
    """
    删除API密钥

    - **key_id**: 密钥ID
    - **provider**: 提供商名称
    """
    try:
        result = llm_service.manage_api_keys(
            action="delete",
            provider=provider,
            key_data={"key_id": key_id}
        )

        if result["success"]:
            return SuccessResponse(
                data={},
                message=result["message"]
            )
        else:
            return ErrorResponse(
                error=ErrorDetail(
                    code="API_KEY_NOT_FOUND",
                    message=result["message"]
                ),
                timestamp=datetime.now().isoformat()
            )

    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"删除API密钥失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.put("/config/budget")
async def update_budget_limits(budget: BudgetLimitUpdate):
    """
    设置预算限制和警告阈值

    - **budget**: 预算限制参数
    """
    try:
        budget_dict = budget.dict()
        budget_response = llm_service.set_budget_limits(budget_dict)

        return SuccessResponse(
            data={"budget_config": budget_response},
            message="预算配置已更新"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="LLM_BUDGET_EXCEEDED",
                message=f"设置预算限制失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.post("/config/llm/test")
async def test_llm_connection(test_request: APIKeyTestRequest):
    """
    测试 LLM 提供商 API 连接

    - **test_request**: 包含提供商和 API 密钥的测试请求
    """
    try:
        # 验证提供商是否支持
        providers = llm_service.get_providers()
        provider_names = [p.name for p in providers.providers]

        if test_request.provider not in provider_names:
            return ErrorResponse(
                error=ErrorDetail(
                    code="PROVIDER_NOT_SUPPORTED",
                    message=f"不支持的提供商: {test_request.provider}"
                ),
                timestamp=datetime.now().isoformat()
            )

        # 调用 LLM 服务进行连接测试
        test_result = await llm_service.test_connection(
            provider=test_request.provider,
            api_key=test_request.api_key,
            test_model=test_request.test_model
        )

        # 返回测试结果
        if test_result["success"]:
            return SuccessResponse(
                data={
                    "provider": test_result["provider"],
                    "latency_ms": test_result["latency_ms"],
                    "model_used": test_result["model_used"],
                    "message": test_result["message"]
                },
                message="连接测试成功"
            )
        else:
            return ErrorResponse(
                error=ErrorDetail(
                    code="CONNECTION_TEST_FAILED",
                    message=test_result["message"]
                ),
                timestamp=datetime.now().isoformat()
            )

    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"连接测试失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )
