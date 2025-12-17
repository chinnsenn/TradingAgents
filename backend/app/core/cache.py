"""
Redis缓存连接和工具
"""
from typing import Optional
import redis
from app.core.config import REDIS_CONFIG

# 创建Redis客户端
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


def cache_set(key: str, value: str, ttl: int = 30):
    """
    设置缓存

    Args:
        key: 缓存键
        value: 缓存值
        ttl: 生存时间（秒）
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


def cache_expire(key: str, ttl: int):
    """
    设置键的过期时间

    Args:
        key: 缓存键
        ttl: 生存时间（秒）

    Returns:
        是否成功
    """
    return redis_client.expire(key, ttl)
