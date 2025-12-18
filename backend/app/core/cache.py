"""
Redis缓存连接和工具 - 分层缓存策略
"""
from typing import Optional, Any
import json
import redis
from app.core.config import REDIS_CONFIG

# ==================== 缓存 TTL 常量 ====================
CACHE_TTL_STOCK_DATA = 30           # 股票数据: 30秒
CACHE_TTL_STOCK_QUOTE = 30          # 股票报价: 30秒
CACHE_TTL_INDICATORS = 3600         # 技术指标: 1小时
CACHE_TTL_ANALYSIS_RESULT = 3600    # 分析结果: 1小时
CACHE_TTL_USER_SETTINGS = 86400     # 用户设置: 24小时
CACHE_TTL_MARKET_DATA = 60          # 市场数据: 1分钟

# ==================== 缓存键前缀 ====================
CACHE_PREFIX_STOCK = "stock:"
CACHE_PREFIX_QUOTE = "quote:"
CACHE_PREFIX_INDICATORS = "indicators:"
CACHE_PREFIX_ANALYSIS = "analysis:"
CACHE_PREFIX_USER = "user:"
CACHE_PREFIX_MARKET = "market:"

# ==================== Redis 客户端 ====================
redis_client = redis.Redis(
    host=REDIS_CONFIG["host"],
    port=REDIS_CONFIG["port"],
    db=REDIS_CONFIG["db"],
    password=REDIS_CONFIG["password"],
    decode_responses=REDIS_CONFIG["decode_responses"]
)


def get_cache():
    """
    获取Redis客户端的依赖注入函数
    """
    return redis_client


# ==================== 基础缓存操作 ====================

def cache_set(key: str, value: str, ttl: int = 30) -> bool:
    """
    设置缓存

    Args:
        key: 缓存键
        value: 缓存值
        ttl: 生存时间（秒）

    Returns:
        是否成功
    """
    return redis_client.setex(key, ttl, value)


def cache_get(key: str) -> Optional[str]:
    """
    获取缓存

    Args:
        key: 缓存键

    Returns:
        缓存值或None
    """
    return redis_client.get(key)


def cache_delete(key: str) -> int:
    """
    删除缓存

    Args:
        key: 缓存键

    Returns:
        被删除的键的数量
    """
    return redis_client.delete(key)


def cache_exists(key: str) -> bool:
    """
    检查键是否存在

    Args:
        key: 缓存键

    Returns:
        键是否存在
    """
    return redis_client.exists(key) > 0


def cache_expire(key: str, ttl: int) -> bool:
    """
    设置键的过期时间

    Args:
        key: 缓存键
        ttl: 生存时间（秒）

    Returns:
        是否成功
    """
    return redis_client.expire(key, ttl)


def invalidate_cache_pattern(pattern: str) -> int:
    """
    按模式删除缓存

    Args:
        pattern: 匹配模式（如 "stock:*"）

    Returns:
        被删除的键的数量
    """
    keys = redis_client.keys(pattern)
    if keys:
        return redis_client.delete(*keys)
    return 0


# ==================== 股票数据缓存 ====================

def cache_stock_data(symbol: str, data: dict, ttl: int = CACHE_TTL_STOCK_DATA) -> bool:
    """
    缓存股票数据

    Args:
        symbol: 股票代码
        data: 股票数据字典
        ttl: 生存时间（秒），默认30秒

    Returns:
        是否成功
    """
    key = f"{CACHE_PREFIX_STOCK}{symbol.upper()}"
    return cache_set(key, json.dumps(data, default=str), ttl)


def get_cached_stock_data(symbol: str) -> Optional[dict]:
    """
    获取缓存的股票数据

    Args:
        symbol: 股票代码

    Returns:
        股票数据字典或None
    """
    key = f"{CACHE_PREFIX_STOCK}{symbol.upper()}"
    data = cache_get(key)
    if data:
        return json.loads(data)
    return None


def cache_stock_quote(symbol: str, quote: dict, ttl: int = CACHE_TTL_STOCK_QUOTE) -> bool:
    """
    缓存股票报价

    Args:
        symbol: 股票代码
        quote: 报价数据
        ttl: 生存时间（秒），默认30秒

    Returns:
        是否成功
    """
    key = f"{CACHE_PREFIX_QUOTE}{symbol.upper()}"
    return cache_set(key, json.dumps(quote, default=str), ttl)


def get_cached_stock_quote(symbol: str) -> Optional[dict]:
    """
    获取缓存的股票报价

    Args:
        symbol: 股票代码

    Returns:
        报价数据或None
    """
    key = f"{CACHE_PREFIX_QUOTE}{symbol.upper()}"
    data = cache_get(key)
    if data:
        return json.loads(data)
    return None


# ==================== 技术指标缓存 ====================

def cache_indicators(symbol: str, indicators: dict, ttl: int = CACHE_TTL_INDICATORS) -> bool:
    """
    缓存技术指标

    Args:
        symbol: 股票代码
        indicators: 技术指标数据
        ttl: 生存时间（秒），默认1小时

    Returns:
        是否成功
    """
    key = f"{CACHE_PREFIX_INDICATORS}{symbol.upper()}"
    return cache_set(key, json.dumps(indicators, default=str), ttl)


def get_cached_indicators(symbol: str) -> Optional[dict]:
    """
    获取缓存的技术指标

    Args:
        symbol: 股票代码

    Returns:
        技术指标数据或None
    """
    key = f"{CACHE_PREFIX_INDICATORS}{symbol.upper()}"
    data = cache_get(key)
    if data:
        return json.loads(data)
    return None


# ==================== 分析结果缓存 ====================

def cache_analysis_result(task_id: str, result: dict, ttl: int = CACHE_TTL_ANALYSIS_RESULT) -> bool:
    """
    缓存分析结果

    Args:
        task_id: 任务ID
        result: 分析结果数据
        ttl: 生存时间（秒），默认1小时

    Returns:
        是否成功
    """
    key = f"{CACHE_PREFIX_ANALYSIS}{task_id}"
    return cache_set(key, json.dumps(result, default=str), ttl)


def get_cached_analysis_result(task_id: str) -> Optional[dict]:
    """
    获取缓存的分析结果

    Args:
        task_id: 任务ID

    Returns:
        分析结果数据或None
    """
    key = f"{CACHE_PREFIX_ANALYSIS}{task_id}"
    data = cache_get(key)
    if data:
        return json.loads(data)
    return None


def invalidate_analysis_cache(task_id: str) -> int:
    """
    使分析结果缓存失效

    Args:
        task_id: 任务ID

    Returns:
        被删除的键的数量
    """
    key = f"{CACHE_PREFIX_ANALYSIS}{task_id}"
    return cache_delete(key)


# ==================== 用户设置缓存 ====================

def cache_user_settings(user_id: str, settings: dict, ttl: int = CACHE_TTL_USER_SETTINGS) -> bool:
    """
    缓存用户设置

    Args:
        user_id: 用户ID
        settings: 用户设置数据
        ttl: 生存时间（秒），默认24小时

    Returns:
        是否成功
    """
    key = f"{CACHE_PREFIX_USER}settings:{user_id}"
    return cache_set(key, json.dumps(settings, default=str), ttl)


def get_cached_user_settings(user_id: str) -> Optional[dict]:
    """
    获取缓存的用户设置

    Args:
        user_id: 用户ID

    Returns:
        用户设置数据或None
    """
    key = f"{CACHE_PREFIX_USER}settings:{user_id}"
    data = cache_get(key)
    if data:
        return json.loads(data)
    return None


def invalidate_user_settings_cache(user_id: str) -> int:
    """
    使用户设置缓存失效

    Args:
        user_id: 用户ID

    Returns:
        被删除的键的数量
    """
    key = f"{CACHE_PREFIX_USER}settings:{user_id}"
    return cache_delete(key)


# ==================== 市场数据缓存 ====================

def cache_market_data(market_key: str, data: dict, ttl: int = CACHE_TTL_MARKET_DATA) -> bool:
    """
    缓存市场数据

    Args:
        market_key: 市场数据键（如 "hot_stocks", "market_overview"）
        data: 市场数据
        ttl: 生存时间（秒），默认1分钟

    Returns:
        是否成功
    """
    key = f"{CACHE_PREFIX_MARKET}{market_key}"
    return cache_set(key, json.dumps(data, default=str), ttl)


def get_cached_market_data(market_key: str) -> Optional[dict]:
    """
    获取缓存的市场数据

    Args:
        market_key: 市场数据键

    Returns:
        市场数据或None
    """
    key = f"{CACHE_PREFIX_MARKET}{market_key}"
    data = cache_get(key)
    if data:
        return json.loads(data)
    return None


# ==================== 缓存统计 ====================

def get_cache_stats() -> dict:
    """
    获取缓存统计信息

    Returns:
        缓存统计数据
    """
    info = redis_client.info()
    return {
        "used_memory": info.get("used_memory_human", "N/A"),
        "used_memory_peak": info.get("used_memory_peak_human", "N/A"),
        "connected_clients": info.get("connected_clients", 0),
        "total_commands_processed": info.get("total_commands_processed", 0),
        "keyspace_hits": info.get("keyspace_hits", 0),
        "keyspace_misses": info.get("keyspace_misses", 0),
        "hit_rate": _calculate_hit_rate(
            info.get("keyspace_hits", 0),
            info.get("keyspace_misses", 0)
        ),
    }


def _calculate_hit_rate(hits: int, misses: int) -> str:
    """计算缓存命中率"""
    total = hits + misses
    if total == 0:
        return "0%"
    rate = (hits / total) * 100
    return f"{rate:.2f}%"


def get_cache_keys_count() -> dict:
    """
    获取各类缓存键的数量

    Returns:
        各类缓存键数量
    """
    return {
        "stock": len(redis_client.keys(f"{CACHE_PREFIX_STOCK}*")),
        "quote": len(redis_client.keys(f"{CACHE_PREFIX_QUOTE}*")),
        "indicators": len(redis_client.keys(f"{CACHE_PREFIX_INDICATORS}*")),
        "analysis": len(redis_client.keys(f"{CACHE_PREFIX_ANALYSIS}*")),
        "user": len(redis_client.keys(f"{CACHE_PREFIX_USER}*")),
        "market": len(redis_client.keys(f"{CACHE_PREFIX_MARKET}*")),
    }
