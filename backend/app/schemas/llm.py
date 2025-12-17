"""
LLM相关Pydantic模式
"""
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


# ==================== 响应模式 ====================

class LLMProviderInfo(BaseModel):
    """LLM提供商信息"""
    name: str = Field(..., description="提供商名称")
    display_name: str = Field(..., description="显示名称")
    description: Optional[str] = Field(None, description="描述")
    supported_models: Optional[List[str]] = Field(None, description="支持的模型列表")
    capabilities: Optional[Dict[str, Any]] = Field(None, description="能力描述")
    status: str = Field(..., description="状态")
    is_active: bool = Field(..., description="是否激活")


class ProviderResponse(BaseModel):
    """提供商列表响应"""
    providers: List[LLMProviderInfo] = Field(..., description="提供商列表")
    total: int = Field(..., description="总数")


# ==================== 配置模式 ====================

class LLMConfigUpdate(BaseModel):
    """LLM配置更新请求"""
    provider: str = Field(..., description="提供商名称")
    quick_think_model: Optional[str] = Field(None, description="快速思考模型")
    deep_think_model: Optional[str] = Field(None, description="深度思考模型")
    backend_url: Optional[str] = Field(None, description="后端URL")
    max_tokens: Optional[int] = Field(None, description="最大token数")
    temperature: Optional[float] = Field(None, description="温度参数")
    top_p: Optional[float] = Field(None, description="Top-p参数")
    timeout: Optional[int] = Field(None, description="超时时间(秒)")
    retry_count: Optional[int] = Field(None, description="重试次数")


class LLMConfigResponse(BaseModel):
    """LLM配置响应"""
    provider: str = Field(..., description="提供商名称")
    quick_think_model: Optional[str] = Field(None, description="快速思考模型")
    deep_think_model: Optional[str] = Field(None, description="深度思考模型")
    backend_url: Optional[str] = Field(None, description="后端URL")
    max_tokens: int = Field(..., description="最大token数")
    temperature: float = Field(..., description="温度参数")
    top_p: float = Field(..., description="Top-p参数")
    timeout: int = Field(..., description="超时时间(秒)")
    retry_count: int = Field(..., description="重试次数")


# ==================== API密钥模式 ====================

class APIKeyCreate(BaseModel):
    """API密钥创建请求"""
    provider: str = Field(..., description="提供商名称")
    key_alias: str = Field(..., description="密钥别名")
    api_key: str = Field(..., description="API密钥")
    expires_at: Optional[datetime] = Field(None, description="过期时间")


class APIKeyResponse(BaseModel):
    """API密钥响应（脱敏）"""
    id: int = Field(..., description="密钥ID")
    provider: str = Field(..., description="提供商名称")
    key_alias: str = Field(..., description="密钥别名")
    masked_key: str = Field(..., description="脱敏密钥")
    is_active: bool = Field(..., description="是否激活")
    expires_at: Optional[datetime] = Field(None, description="过期时间")
    created_at: datetime = Field(..., description="创建时间")
    last_used_at: Optional[datetime] = Field(None, description="最后使用时间")


# ==================== 预算限制模式 ====================

class BudgetLimitUpdate(BaseModel):
    """预算限制更新请求"""
    monthly_budget_usd: float = Field(..., ge=0, description="月度预算(USD)")
    warning_threshold: float = Field(0.8, ge=0, le=1, description="警告阈值")
    hard_limit: bool = Field(False, description="是否硬限制")


class BudgetLimitResponse(BaseModel):
    """预算限制响应"""
    provider: str = Field(..., description="提供商名称")
    monthly_budget_usd: float = Field(..., description="月度预算(USD)")
    current_usage_usd: float = Field(..., description="当前使用量(USD)")
    remaining_budget_usd: float = Field(..., description="剩余预算(USD)")
    warning_threshold: float = Field(..., description="警告阈值")
    hard_limit: bool = Field(..., description="是否硬限制")
    usage_percentage: float = Field(..., description="使用百分比")


# ==================== 使用量统计模式 ====================

class UsageStats(BaseModel):
    """使用量统计"""
    total_tokens: int = Field(..., description="总token数")
    total_cost: float = Field(..., description="总成本")
    request_count: int = Field(..., description="请求数")
    average_duration_ms: float = Field(..., description="平均耗时")


class UsageStatsResponse(BaseModel):
    """使用量统计响应"""
    period: str = Field(..., description="统计周期")
    provider: Optional[str] = Field(None, description="提供商")
    start_date: datetime = Field(..., description="开始日期")
    end_date: datetime = Field(..., description="结束日期")
    usage_by_provider: Dict[str, UsageStats] = Field(..., description="按提供商统计")
    total_usage: UsageStats = Field(..., description="总使用量")


# ==================== 成本估算模式 ====================

class CostEstimateRequest(BaseModel):
    """成本估算请求"""
    provider: str = Field(..., description="提供商名称")
    quick_think_model: Optional[str] = Field(None, description="快速思考模型")
    deep_think_model: Optional[str] = Field(None, description="深度思考模型")
    estimated_tokens: Optional[int] = Field(None, description="预估token数")


class CostEstimateResponse(BaseModel):
    """成本估算响应"""
    provider: str = Field(..., description="提供商名称")
    quick_think_model: Optional[str] = Field(None, description="快速思考模型")
    deep_think_model: Optional[str] = Field(None, description="深度思考模型")
    estimated_tokens: Optional[int] = Field(None, description="预估token数")
    estimated_cost_usd: float = Field(..., description="预估成本(USD)")
    currency: str = Field(..., description="货币")


# ==================== 优化建议模式 ====================

class OptimizationSuggestion(BaseModel):
    """优化建议"""
    type: str = Field(..., description="建议类型")
    title: str = Field(..., description="标题")
    description: str = Field(..., description="描述")
    current_config: Optional[Dict[str, Any]] = Field(None, description="当前配置")
    suggested_config: Optional[Dict[str, Any]] = Field(None, description="建议配置")
    impact: Optional[Dict[str, Any]] = Field(None, description="影响")


class OptimizationSuggestionsResponse(BaseModel):
    """优化建议响应"""
    suggestions: List[OptimizationSuggestion] = Field(..., description="建议列表")
    preconfigured_strategies: Optional[Dict[str, Any]] = Field(None, description="预配置策略")


# ==================== 连接测试模式 ====================

class APIKeyTestRequest(BaseModel):
    """API 密钥测试请求"""
    provider: str = Field(..., description="提供商名称")
    api_key: str = Field(..., description="API 密钥")
    test_model: Optional[str] = Field(None, description="测试用模型")


class APIKeyTestResponse(BaseModel):
    """API 密钥测试响应"""
    success: bool = Field(..., description="测试是否成功")
    provider: str = Field(..., description="提供商名称")
    latency_ms: float = Field(..., description="响应延迟(毫秒)")
    model_used: str = Field(..., description="使用的模型")
    message: str = Field(..., description="测试结果消息")
    error: Optional[str] = Field(None, description="错误信息")
