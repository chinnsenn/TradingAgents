"""
LLM相关API路由
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime
from app.services.llm_service import llm_service
from app.schemas.llm import (
    ProviderResponse, LLMConfigUpdate, LLMConfigResponse,
    APIKeyCreate, APIKeyResponse, BudgetLimitUpdate, BudgetLimitResponse,
    UsageStatsResponse, CostEstimateRequest, CostEstimateResponse,
    OptimizationSuggestionsResponse
)
from app.schemas.response import SuccessResponse, ErrorResponse, ErrorDetail

router = APIRouter()


@router.get("/providers", response_model=SuccessResponse)
async def get_llm_providers():
    """
    获取LLM提供商列表

    - 返回支持的LLM提供商、模型列表及元数据
    """
    try:
        providers = llm_service.get_providers()
        return SuccessResponse(
            data=providers,
            message="获取提供商列表成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="INTERNAL_ERROR",
                message=f"获取LLM提供商列表失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/usage", response_model=SuccessResponse)
async def get_llm_usage(
    period: str = Query("month", description="时间周期: day, week, month, year"),
    provider: Optional[str] = Query(None, description="按提供商筛选"),
    model: Optional[str] = Query(None, description="按模型筛选")
):
    """
    获取LLM使用量统计和成本分析

    - **period**: 时间周期（默认: month）
    - **provider**: 按提供商筛选（可选）
    - **model**: 按模型筛选（可选）
    """
    try:
        usage_stats = llm_service.get_usage_stats(period, provider)
        return SuccessResponse(
            data=usage_stats,
            message="获取使用量统计成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="LLM_USAGE_DATA_NOT_FOUND",
                message=f"获取使用量统计数据失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.post("/cost-estimate", response_model=SuccessResponse)
async def estimate_llm_cost(request: CostEstimateRequest):
    """
    估算特定分析任务的成本

    - **request**: 成本估算请求参数
    """
    try:
        # 模拟成本估算（实际实现中需要根据模型定价计算）
        estimated_cost = 0.0

        # 根据提供商和模型估算成本
        if request.provider == "openai":
            if request.deep_think_model == "gpt-4.1-mini":
                estimated_cost = 0.06  # 每1M tokens
            elif request.deep_think_model == "o3-mini":
                estimated_cost = 0.01
            elif request.quick_think_model == "gpt-4.1-nano":
                estimated_cost = 0.00015
        elif request.provider == "anthropic":
            if "sonnet" in request.deep_think_model:
                estimated_cost = 0.015
            elif "haiku" in request.quick_think_model:
                estimated_cost = 0.00025

        # 根据预估token数计算总成本
        if request.estimated_tokens:
            estimated_cost = (estimated_cost * request.estimated_tokens) / 1000000

        response = CostEstimateResponse(
            provider=request.provider,
            quick_think_model=request.quick_think_model,
            deep_think_model=request.deep_think_model,
            estimated_tokens=request.estimated_tokens,
            estimated_cost_usd=round(estimated_cost, 6),
            currency="USD"
        )

        return SuccessResponse(
            data=response,
            message="成本估算成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="LLM_COST_ESTIMATE_FAILED",
                message=f"成本估算失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )


@router.get("/optimization-suggestions", response_model=SuccessResponse)
async def get_optimization_suggestions():
    """
    基于当前使用情况获取成本优化建议
    """
    try:
        # 生成优化建议
        suggestions = [
            OptimizationSuggestion(
                type="model_switch",
                title="切换到更经济的模型",
                description="对于简单任务，建议使用成本更低的模型如gpt-4.1-nano而非gpt-4o",
                current_config={
                    "deep_think_model": "gpt-4.1-mini",
                    "estimated_cost_usd": 2.34
                },
                suggested_config={
                    "deep_think_model": "o3-mini",
                    "estimated_cost_usd": 1.64
                },
                impact={
                    "cost_reduction_usd": 0.70,
                    "cost_reduction_percentage": 30
                }
            ),
            OptimizationSuggestion(
                type="provider_switch",
                title="考虑切换到更经济的提供商",
                description="Anthropic的Haiku模型在某些任务上表现良好且成本更低",
                current_config={
                    "provider": "openai",
                    "quick_think_model": "gpt-4.1-nano",
                    "estimated_cost_usd": 0.50
                },
                suggested_config={
                    "provider": "anthropic",
                    "quick_think_model": "claude-3-5-haiku-latest",
                    "estimated_cost_usd": 0.25
                },
                impact={
                    "cost_reduction_usd": 0.25,
                    "cost_reduction_percentage": 50
                }
            )
        ]

        # 预配置策略
        preconfigured_strategies = {
            "low_cost": {
                "name": "低成本策略",
                "description": "使用本地Ollama模型和OpenRouter免费模型",
                "estimated_monthly_cost_usd": 5.00,
                "configuration": {
                    "provider": "ollama",
                    "quick_think_model": "llama3.1",
                    "deep_think_model": "qwen3"
                }
            },
            "balanced": {
                "name": "平衡策略",
                "description": "在成本和性能之间找到平衡",
                "estimated_monthly_cost_usd": 50.00,
                "configuration": {
                    "provider": "openai",
                    "quick_think_model": "gpt-4.1-nano",
                    "deep_think_model": "o3-mini"
                }
            },
            "high_performance": {
                "name": "高性能策略",
                "description": "使用最新的高性能模型",
                "estimated_monthly_cost_usd": 200.00,
                "configuration": {
                    "provider": "openai",
                    "quick_think_model": "gpt-4o",
                    "deep_think_model": "o1"
                }
            }
        }

        response = OptimizationSuggestionsResponse(
            suggestions=suggestions,
            preconfigured_strategies=preconfigured_strategies
        )

        return SuccessResponse(
            data=response,
            message="获取优化建议成功"
        )
    except Exception as e:
        return ErrorResponse(
            error=ErrorDetail(
                code="LLM_OPTIMIZATION_SUGGESTION_FAILED",
                message=f"生成优化建议失败: {str(e)}"
            ),
            timestamp=datetime.now().isoformat()
        )
