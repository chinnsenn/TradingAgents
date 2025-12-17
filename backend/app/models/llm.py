"""
LLM相关数据模型
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, JSON, Index, Enum
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class LLMProviderStatus(str, enum.Enum):
    """LLM提供商状态枚举"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"


class LLMProvider(Base):
    """LLM提供商信息"""
    __tablename__ = "llm_providers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False, comment="提供商名称")
    display_name = Column(String(100), nullable=False, comment="显示名称")
    description = Column(Text, nullable=True, comment="描述")
    supported_models = Column(JSON, nullable=True, comment="支持的模型列表")
    capabilities = Column(JSON, nullable=True, comment="能力描述")
    status = Column(Enum(LLMProviderStatus), default=LLMProviderStatus.ACTIVE, comment="状态")
    is_active = Column(Boolean, default=True, comment="是否激活")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")

    # 索引
    __table_args__ = (
        Index("idx_llm_providers_name", "name"),
        Index("idx_llm_providers_status", "status"),
    )


class LLMConfig(Base):
    """LLM使用配置"""
    __tablename__ = "llm_configs"

    id = Column(Integer, primary_key=True, index=True)
    provider_name = Column(String(50), nullable=False, comment="提供商名称")
    default_model = Column(String(100), nullable=False, comment="默认模型")
    quick_think_model = Column(String(100), nullable=True, comment="快速思考模型")
    deep_think_model = Column(String(100), nullable=True, comment="深度思考模型")
    backend_url = Column(String(200), nullable=True, comment="后端URL")
    max_tokens = Column(Integer, default=4096, comment="最大token数")
    temperature = Column(Float, default=0.7, comment="温度参数")
    top_p = Column(Float, default=0.9, comment="Top-p参数")
    timeout = Column(Integer, default=30, comment="超时时间(秒)")
    retry_count = Column(Integer, default=3, comment="重试次数")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")

    # 索引
    __table_args__ = (
        Index("idx_llm_configs_provider", "provider_name"),
    )


class APIKey(Base):
    """API密钥管理"""
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    provider_name = Column(String(50), nullable=False, comment="提供商名称")
    key_alias = Column(String(100), nullable=False, comment="密钥别名")
    encrypted_key = Column(Text, nullable=False, comment="加密后的密钥")
    is_active = Column(Boolean, default=True, comment="是否激活")
    expires_at = Column(DateTime, nullable=True, comment="过期时间")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    last_used_at = Column(DateTime, nullable=True, comment="最后使用时间")

    # 索引
    __table_args__ = (
        Index("idx_api_keys_provider", "provider_name"),
        Index("idx_api_keys_active", "is_active"),
    )


class BudgetLimit(Base):
    """预算限制"""
    __tablename__ = "budget_limits"

    id = Column(Integer, primary_key=True, index=True)
    provider_name = Column(String(50), nullable=False, comment="提供商名称")
    period = Column(String(20), nullable=False, comment="周期: daily, monthly, total")
    max_tokens = Column(Integer, default=0, comment="最大token数")
    max_cost = Column(Float, default=0.0, comment="最大成本(USD)")
    current_usage = Column(Integer, default=0, comment="当前使用量")
    current_cost = Column(Float, default=0.0, comment="当前成本")
    warning_threshold = Column(Float, default=0.8, comment="警告阈值")
    hard_limit = Column(Boolean, default=False, comment="是否硬限制")
    reset_date = Column(DateTime, nullable=True, comment="重置日期")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")

    # 索引
    __table_args__ = (
        Index("idx_budget_limits_provider_period", "provider_name", "period"),
        Index("idx_budget_limits_reset_date", "reset_date"),
    )


class UsageLog(Base):
    """使用量追踪"""
    __tablename__ = "usage_logs"

    id = Column(Integer, primary_key=True, index=True)
    provider_name = Column(String(50), nullable=False, comment="提供商名称")
    model_name = Column(String(100), nullable=False, comment="模型名称")
    task_id = Column(String(100), nullable=True, comment="关联任务ID")
    tokens_prompt = Column(Integer, default=0, comment="提示token数")
    tokens_completion = Column(Integer, default=0, comment="完成token数")
    tokens_total = Column(Integer, default=0, comment="总token数")
    cost = Column(Float, default=0.0, comment="成本(USD)")
    duration_ms = Column(Integer, default=0, comment="耗时(毫秒)")
    request_type = Column(String(50), nullable=True, comment="请求类型")
    extra_data = Column(JSON, nullable=True, comment="额外数据")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")

    # 索引
    __table_args__ = (
        Index("idx_usage_logs_provider", "provider_name"),
        Index("idx_usage_logs_created_at", "created_at"),
        Index("idx_usage_logs_task_id", "task_id"),
    )
