"""
统一的 Redis 连接管理器（单例模式）
确保 Celery Worker 和后端服务共享同一个 Redis 连接
"""
import redis
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)


class RedisManager:
    """
    统一的 Redis 连接管理器（单例模式）

    设计目标：
    - Celery Worker 和后端服务共享同一个 Redis 连接实例
    - 解决 pub/sub 消息跨连接传递失效问题
    """

    _instance = None
    _client = None
    _pubsub = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def get_client(self) -> redis.Redis:
        """获取 Redis 客户端（懒加载单例）"""
        if self._client is None:
            self._client = redis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True
            )
            logger.info(f"Redis 客户端已初始化: {settings.redis_url}")
        return self._client

    def get_pubsub(self) -> redis.client.PubSub:
        """获取 PubSub 实例"""
        if self._pubsub is None:
            self._pubsub = self.get_client().pubsub()
            logger.info("Redis PubSub 实例已初始化")
        return self._pubsub

    def close(self) -> None:
        """关闭连接"""
        if self._pubsub:
            try:
                self._pubsub.close()
            except Exception as e:
                logger.warning(f"关闭 PubSub 失败: {e}")
            self._pubsub = None

        if self._client:
            try:
                self._client.close()
            except Exception as e:
                logger.warning(f"关闭 Redis 客户端失败: {e}")
            self._client = None

        logger.info("Redis 连接已关闭")

    def reset(self) -> None:
        """重置连接（用于 Worker 环境重新初始化）"""
        self.close()
        RedisManager._instance = None


# 全局单例
redis_manager = RedisManager()
