"""
LLM服务层
处理LLM配置、管理和监控
"""
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import asyncio
import time
import httpx
from app.core.database import SessionLocal
from app.models.llm import (
    LLMProvider, LLMConfig, APIKey, BudgetLimit, UsageLog,
    LLMProviderStatus
)
from app.schemas.llm import (
    ProviderResponse, LLMConfigResponse, APIKeyResponse,
    BudgetLimitResponse, UsageStatsResponse, UsageStats,
    CostEstimateRequest, CostEstimateResponse,
    OptimizationSuggestionsResponse, OptimizationSuggestion,
    LLMProviderInfo
)
from app.utils.encryption import encrypt_api_key, decrypt_api_key, mask_api_key
import logging

logger = logging.getLogger(__name__)


class LLMService:
    """LLM服务类"""

    def __init__(self):
        """初始化LLM服务"""
        # 默认提供商配置
        self.default_providers = {
            "openai": {
                "name": "openai",
                "display_name": "OpenAI",
                "description": "OpenAI GPT模型",
                "supported_models": ["gpt-4o", "gpt-4.1-nano", "o3-mini", "gpt-4.1-mini"],
                "capabilities": {"text_generation": True, "reasoning": True},
            },
            "anthropic": {
                "name": "anthropic",
                "display_name": "Anthropic",
                "description": "Anthropic Claude模型",
                "supported_models": ["claude-3-5-sonnet-latest", "claude-3-5-haiku-latest"],
                "capabilities": {"text_generation": True, "reasoning": True},
            },
            "google": {
                "name": "google",
                "display_name": "Google",
                "description": "Google Gemini模型",
                "supported_models": ["gemini-pro", "gemini-pro-vision"],
                "capabilities": {"text_generation": True, "multimodal": True},
            },
            "openrouter": {
                "name": "openrouter",
                "display_name": "OpenRouter",
                "description": "OpenRouter多模型聚合",
                "supported_models": ["deepseek/deepseek-chat-v3-0324:free", "meta-llama/llama-3.1-70b-instruct"],
                "capabilities": {"text_generation": True, "cost_effective": True},
            },
            "ollama": {
                "name": "ollama",
                "display_name": "Ollama",
                "description": "本地Ollama模型",
                "supported_models": ["llama3.1", "qwen3"],
                "capabilities": {"text_generation": True, "local": True},
            }
        }

    def get_providers(self) -> ProviderResponse:
        """
        获取LLM提供商列表

        Returns:
            提供商列表响应
        """
        db = SessionLocal()
        try:
            # 查询数据库中的提供商
            providers_db = db.query(LLMProvider).all()

            # 合并默认配置和数据库配置
            providers_info = []
            for provider_config in self.default_providers.values():
                # 查找数据库中是否有覆盖配置
                db_provider = next(
                    (p for p in providers_db if p.name == provider_config["name"]),
                    None
                )

                if db_provider:
                    # 使用数据库配置
                    provider_info = LLMProviderInfo(
                        name=db_provider.name,
                        display_name=db_provider.display_name,
                        description=db_provider.description,
                        supported_models=db_provider.supported_models,
                        capabilities=db_provider.capabilities,
                        status=db_provider.status.value if db_provider.status and hasattr(db_provider.status, 'value') else "active",
                        is_active=db_provider.is_active,
                    )
                else:
                    # 使用默认配置
                    provider_info = LLMProviderInfo(
                        name=provider_config["name"],
                        display_name=provider_config["display_name"],
                        description=provider_config["description"],
                        supported_models=provider_config["supported_models"],
                        capabilities=provider_config["capabilities"],
                        status="active",
                        is_active=True,
                    )

                providers_info.append(provider_info)

            return ProviderResponse(
                providers=providers_info,
                total=len(providers_info)
            )

        except Exception as e:
            logger.error(f"获取提供商列表失败: {str(e)}")
            raise
        finally:
            db.close()

    def update_config(self, config_data: Dict[str, Any]) -> LLMConfigResponse:
        """
        更新LLM配置

        Args:
            config_data: 配置数据

        Returns:
            更新后的配置响应
        """
        db = SessionLocal()
        try:
            # 查询或创建配置
            config = db.query(LLMConfig).filter(
                LLMConfig.provider_name == config_data["provider"]
            ).first()

            if not config:
                # 创建新配置
                config = LLMConfig(
                    provider_name=config_data["provider"],
                    default_model=config_data.get("quick_think_model", ""),
                    quick_think_model=config_data.get("quick_think_model"),
                    deep_think_model=config_data.get("deep_think_model"),
                    backend_url=config_data.get("backend_url"),
                    max_tokens=config_data.get("max_tokens", 4096),
                    temperature=config_data.get("temperature", 0.7),
                    top_p=config_data.get("top_p", 0.9),
                    timeout=config_data.get("timeout", 30),
                    retry_count=config_data.get("retry_count", 3),
                )
                db.add(config)
            else:
                # 更新现有配置
                for key, value in config_data.items():
                    if hasattr(config, key) and value is not None:
                        setattr(config, key, value)

            db.commit()
            db.refresh(config)

            return LLMConfigResponse(
                provider=config.provider_name,
                quick_think_model=config.quick_think_model,
                deep_think_model=config.deep_think_model,
                backend_url=config.backend_url,
                max_tokens=config.max_tokens,
                temperature=config.temperature,
                top_p=config.top_p,
                timeout=config.timeout,
                retry_count=config.retry_count,
            )

        except Exception as e:
            db.rollback()
            logger.error(f"更新LLM配置失败: {str(e)}")
            raise
        finally:
            db.close()

    def manage_api_keys(self, action: str, provider: str, key_data: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        管理API密钥

        Args:
            action: 操作类型 (create, list, delete)
            provider: 提供商名称
            key_data: 密钥数据

        Returns:
            操作结果
        """
        db = SessionLocal()
        try:
            if action == "create":
                # 创建新密钥
                encrypted_key = encrypt_api_key(key_data["api_key"])
                api_key = APIKey(
                    provider_name=provider,
                    key_alias=key_data["key_alias"],
                    encrypted_key=encrypted_key,
                    expires_at=key_data.get("expires_at"),
                )
                db.add(api_key)
                db.commit()
                db.refresh(api_key)

                return {
                    "success": True,
                    "message": "API密钥创建成功",
                    "key_id": api_key.id
                }

            elif action == "list":
                # 列出密钥
                keys = db.query(APIKey).filter(
                    APIKey.provider_name == provider,
                    APIKey.is_active == True
                ).all()

                key_list = []
                for key in keys:
                    key_list.append(APIKeyResponse(
                        id=key.id,
                        provider=key.provider_name,
                        key_alias=key.key_alias,
                        masked_key=mask_api_key(decrypt_api_key(key.encrypted_key)),
                        is_active=key.is_active,
                        expires_at=key.expires_at,
                        created_at=key.created_at,
                        last_used_at=key.last_used_at
                    ))

                return {
                    "success": True,
                    "keys": key_list,
                    "total": len(key_list)
                }

            elif action == "delete":
                # 删除密钥
                key_id = key_data["key_id"]
                key = db.query(APIKey).filter(
                    APIKey.id == key_id,
                    APIKey.provider_name == provider
                ).first()

                if key:
                    key.is_active = False
                    db.commit()
                    return {"success": True, "message": "API密钥已删除"}
                else:
                    return {"success": False, "message": "API密钥不存在"}

            else:
                raise ValueError(f"不支持的操作: {action}")

        except Exception as e:
            db.rollback()
            logger.error(f"管理API密钥失败: {str(e)}")
            raise
        finally:
            db.close()

    def set_budget_limits(self, budget_data: Dict[str, Any]) -> BudgetLimitResponse:
        """
        设置预算限制

        Args:
            budget_data: 预算数据

        Returns:
            设置后的预算响应
        """
        db = SessionLocal()
        try:
            # 查询或创建月度预算限制
            budget = db.query(BudgetLimit).filter(
                BudgetLimit.provider_name == "default",
                BudgetLimit.period == "monthly"
            ).first()

            if not budget:
                # 创建新预算限制
                budget = BudgetLimit(
                    provider_name="default",
                    period="monthly",
                    max_cost=budget_data["monthly_budget_usd"],
                    warning_threshold=budget_data["warning_threshold"],
                    hard_limit=budget_data["hard_limit"],
                    reset_date=datetime.now().replace(day=1) + timedelta(days=32)
                )
                db.add(budget)
            else:
                # 更新现有预算限制
                budget.max_cost = budget_data["monthly_budget_usd"]
                budget.warning_threshold = budget_data["warning_threshold"]
                budget.hard_limit = budget_data["hard_limit"]

            db.commit()
            db.refresh(budget)

            # 计算当前使用量（模拟数据）
            current_usage_usd = 0.0  # TODO: 从UsageLog计算实际使用量
            remaining_budget = budget.max_cost - current_usage_usd
            usage_percentage = (current_usage_usd / budget.max_cost * 100) if budget.max_cost > 0 else 0

            return BudgetLimitResponse(
                provider="default",
                monthly_budget_usd=budget.max_cost,
                current_usage_usd=current_usage_usd,
                remaining_budget_usd=remaining_budget,
                warning_threshold=budget.warning_threshold,
                hard_limit=budget.hard_limit,
                usage_percentage=usage_percentage
            )

        except Exception as e:
            db.rollback()
            logger.error(f"设置预算限制失败: {str(e)}")
            raise
        finally:
            db.close()

    def track_usage(self, usage_data: Dict[str, Any]) -> None:
        """
        记录使用量

        Args:
            usage_data: 使用量数据
        """
        db = SessionLocal()
        try:
            usage_log = UsageLog(
                provider_name=usage_data["provider"],
                model_name=usage_data["model"],
                task_id=usage_data.get("task_id"),
                tokens_prompt=usage_data.get("tokens_prompt", 0),
                tokens_completion=usage_data.get("tokens_completion", 0),
                tokens_total=usage_data.get("tokens_total", 0),
                cost=usage_data.get("cost", 0.0),
                duration_ms=usage_data.get("duration_ms", 0),
                request_type=usage_data.get("request_type"),
                extra_data=usage_data.get("extra_data"),
            )
            db.add(usage_log)
            db.commit()

        except Exception as e:
            db.rollback()
            logger.error(f"记录使用量失败: {str(e)}")
            raise
        finally:
            db.close()

    def get_usage_stats(self, period: str = "month", provider: str = None) -> UsageStatsResponse:
        """
        获取使用量统计

        Args:
            period: 统计周期
            provider: 提供商筛选

        Returns:
            使用量统计响应
        """
        db = SessionLocal()
        try:
            # 计算日期范围
            end_date = datetime.now()
            if period == "day":
                start_date = end_date - timedelta(days=1)
            elif period == "week":
                start_date = end_date - timedelta(weeks=1)
            elif period == "month":
                start_date = end_date - timedelta(days=30)
            else:
                start_date = end_date - timedelta(days=30)

            # 查询使用量日志
            query = db.query(UsageLog).filter(
                UsageLog.created_at >= start_date,
                UsageLog.created_at <= end_date
            )

            if provider:
                query = query.filter(UsageLog.provider_name == provider)

            logs = query.all()

            # 按提供商统计
            usage_by_provider = {}
            total_stats = {
                "total_tokens": 0,
                "total_cost": 0.0,
                "request_count": 0,
                "average_duration_ms": 0.0
            }

            provider_logs = {}
            for log in logs:
                if log.provider_name not in provider_logs:
                    provider_logs[log.provider_name] = []
                provider_logs[log.provider_name].append(log)

            for provider_name, provider_log_list in provider_logs.items():
                tokens = sum(log.tokens_total for log in provider_log_list)
                cost = sum(log.cost for log in provider_log_list)
                count = len(provider_log_list)
                avg_duration = sum(log.duration_ms for log in provider_log_list) / count if count > 0 else 0

                usage_by_provider[provider_name] = UsageStats(
                    total_tokens=tokens,
                    total_cost=cost,
                    request_count=count,
                    average_duration_ms=avg_duration
                )

                total_stats["total_tokens"] += tokens
                total_stats["total_cost"] += cost
                total_stats["request_count"] += count

            if total_stats["request_count"] > 0:
                total_stats["average_duration_ms"] = sum(
                    log.duration_ms for log in logs
                ) / total_stats["request_count"]

            return UsageStatsResponse(
                period=period,
                provider=provider,
                start_date=start_date,
                end_date=end_date,
                usage_by_provider=usage_by_provider,
                total_usage=UsageStats(**total_stats)
            )

        except Exception as e:
            logger.error(f"获取使用量统计失败: {str(e)}")
            raise
        finally:
            db.close()

    async def test_connection(self, provider: str, api_key: str, test_model: str = None) -> Dict[str, Any]:
        """
        测试 LLM 提供商连接

        Args:
            provider: 提供商名称 (openai, anthropic, google, openrouter, ollama)
            api_key: API 密钥
            test_model: 测试用模型 (默认使用最便宜的模型)

        Returns:
            测试结果字典 {
                "success": bool,
                "provider": str,
                "latency_ms": float,
                "model_used": str,
                "error": Optional[str],
                "message": str
            }
        """
        # 验证提供商是否支持
        if provider not in self.default_providers:
            return {
                "success": False,
                "provider": provider,
                "latency_ms": 0.0,
                "model_used": "",
                "error": "PROVIDER_NOT_SUPPORTED",
                "message": f"不支持的提供商: {provider}"
            }

        # 获取默认测试模型
        if not test_model:
            # 使用默认配置中的第一个模型
            default_config = self.default_providers[provider]
            test_model = default_config["supported_models"][0] if default_config["supported_models"] else ""

        # 记录开始时间
        start_time = time.time()

        try:
            # 根据提供商类型进行测试
            if provider == "openai":
                result = await self._test_openai_connection(api_key, test_model)
            elif provider == "anthropic":
                result = await self._test_anthropic_connection(api_key, test_model)
            elif provider == "google":
                result = await self._test_google_connection(api_key, test_model)
            elif provider == "openrouter":
                result = await self._test_openrouter_connection(api_key, test_model)
            elif provider == "ollama":
                result = await self._test_ollama_connection(api_key, test_model)
            else:
                result = {
                    "success": False,
                    "error": "PROVIDER_NOT_IMPLEMENTED",
                    "message": f"提供商 {provider} 的测试功能未实现"
                }

            # 计算延迟
            latency_ms = (time.time() - start_time) * 1000

            # 返回结果
            return {
                "success": result.get("success", False),
                "provider": provider,
                "latency_ms": round(latency_ms, 2),
                "model_used": test_model,
                "error": result.get("error"),
                "message": result.get("message", "")
            }

        except Exception as e:
            latency_ms = (time.time() - start_time) * 1000
            logger.error(f"测试 {provider} 连接时发生错误: {str(e)}")
            return {
                "success": False,
                "provider": provider,
                "latency_ms": round(latency_ms, 2),
                "model_used": test_model,
                "error": "CONNECTION_TEST_FAILED",
                "message": f"连接测试失败: {str(e)}"
            }

    async def _test_openai_connection(self, api_key: str, model: str) -> Dict[str, Any]:
        """测试 OpenAI 连接"""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    "https://api.openai.com/v1/models",
                    headers={"Authorization": f"Bearer {api_key}"}
                )
                if response.status_code == 200:
                    return {
                        "success": True,
                        "message": "OpenAI 连接测试成功"
                    }
                else:
                    error_msg = response.json().get("error", {}).get("message", "未知错误")
                    return {
                        "success": False,
                        "error": "API_ERROR",
                        "message": f"OpenAI API 错误: {error_msg}"
                    }
        except httpx.TimeoutException:
            return {
                "success": False,
                "error": "TIMEOUT",
                "message": "OpenAI 连接超时"
            }
        except Exception as e:
            return {
                "success": False,
                "error": "CONNECTION_FAILED",
                "message": f"OpenAI 连接失败: {str(e)}"
            }

    async def _test_anthropic_connection(self, api_key: str, model: str) -> Dict[str, Any]:
        """测试 Anthropic 连接"""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": api_key,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json"
                    },
                    json={
                        "model": model,
                        "max_tokens": 10,
                        "messages": [{"role": "user", "content": "Hi"}]
                    }
                )
                if response.status_code == 200:
                    return {
                        "success": True,
                        "message": "Anthropic 连接测试成功"
                    }
                else:
                    error_msg = response.json().get("error", {}).get("message", "未知错误")
                    return {
                        "success": False,
                        "error": "API_ERROR",
                        "message": f"Anthropic API 错误: {error_msg}"
                    }
        except httpx.TimeoutException:
            return {
                "success": False,
                "error": "TIMEOUT",
                "message": "Anthropic 连接超时"
            }
        except Exception as e:
            return {
                "success": False,
                "error": "CONNECTION_FAILED",
                "message": f"Anthropic 连接失败: {str(e)}"
            }

    async def _test_google_connection(self, api_key: str, model: str) -> Dict[str, Any]:
        """测试 Google 连接"""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}",
                    headers={"content-type": "application/json"},
                    json={
                        "contents": [{
                            "parts": [{"text": "Hi"}]
                        }]
                    }
                )
                if response.status_code == 200:
                    return {
                        "success": True,
                        "message": "Google 连接测试成功"
                    }
                else:
                    error_msg = response.json().get("error", {}).get("message", "未知错误")
                    return {
                        "success": False,
                        "error": "API_ERROR",
                        "message": f"Google API 错误: {error_msg}"
                    }
        except httpx.TimeoutException:
            return {
                "success": False,
                "error": "TIMEOUT",
                "message": "Google 连接超时"
            }
        except Exception as e:
            return {
                "success": False,
                "error": "CONNECTION_FAILED",
                "message": f"Google 连接失败: {str(e)}"
            }

    async def _test_openrouter_connection(self, api_key: str, model: str) -> Dict[str, Any]:
        """测试 OpenRouter 连接"""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    "https://openrouter.ai/api/v1/models",
                    headers={"Authorization": f"Bearer {api_key}"}
                )
                if response.status_code == 200:
                    return {
                        "success": True,
                        "message": "OpenRouter 连接测试成功"
                    }
                else:
                    error_msg = response.json().get("error", {}).get("message", "未知错误")
                    return {
                        "success": False,
                        "error": "API_ERROR",
                        "message": f"OpenRouter API 错误: {error_msg}"
                    }
        except httpx.TimeoutException:
            return {
                "success": False,
                "error": "TIMEOUT",
                "message": "OpenRouter 连接超时"
            }
        except Exception as e:
            return {
                "success": False,
                "error": "CONNECTION_FAILED",
                "message": f"OpenRouter 连接失败: {str(e)}"
            }

    async def _test_ollama_connection(self, api_key: str, base_url: str = "http://localhost:11434") -> Dict[str, Any]:
        """测试 Ollama 连接"""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    f"{base_url}/api/tags",
                    headers={"Authorization": f"Bearer {api_key}"} if api_key else {}
                )
                if response.status_code == 200:
                    return {
                        "success": True,
                        "message": "Ollama 连接测试成功"
                    }
                else:
                    error_msg = response.text
                    return {
                        "success": False,
                        "error": "API_ERROR",
                        "message": f"Ollama API 错误: {error_msg}"
                    }
        except httpx.TimeoutException:
            return {
                "success": False,
                "error": "TIMEOUT",
                "message": "Ollama 连接超时"
            }
        except Exception as e:
            return {
                "success": False,
                "error": "CONNECTION_FAILED",
                "message": f"Ollama 连接失败: {str(e)}"
            }


# 创建全局服务实例
llm_service = LLMService()
