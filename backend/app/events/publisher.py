import redis
import json
import logging
from typing import Optional
from contextlib import contextmanager
from datetime import datetime

from app.core.config import settings

logger = logging.getLogger(__name__)


class EventPublisher:
    """Redis 事件发布器"""

    CHANNEL_TASK_EVENTS = "task_events"
    CHANNEL_GLOBAL = "global_events"

    def __init__(self):
        self._client: Optional[redis.Redis] = None
        self._pubsub: Optional[redis.client.PubSub] = None

    def _get_client(self) -> redis.Redis:
        """获取 Redis 客户端（懒加载）"""
        if self._client is None:
            self._client = redis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True
            )
        return self._client

    def reinitialize(self) -> None:
        """重新初始化连接（用于 Worker 环境）"""
        if self._client:
            try:
                self._client.close()
            except Exception:
                pass
        self._client = None
        self._pubsub = None

    def publish(self, event: dict, channel: Optional[str] = None) -> int:
        """
        发布事件到 Redis 频道

        Args:
            event: 事件数据字典
            channel: 可选频道名，默认使用 task_events

        Returns:
            接收者数量
        """
        try:
            client = self._get_client()
            ch = channel or self.CHANNEL_TASK_EVENTS
            message = json.dumps(event, default=str)
            return client.publish(ch, message)
        except Exception as e:
            logger.error(f"Failed to publish event: {e}")
            return 0

    def publish_to_task(self, task_id: str, event: dict) -> int:
        """发布事件到特定任务频道"""
        channel = f"task_events:{task_id}"
        return self.publish(event, channel)

    def publish_global(self, event: dict) -> int:
        """发布全局广播事件"""
        return self.publish(event, self.CHANNEL_GLOBAL)

    def close(self) -> None:
        """关闭连接"""
        if self._pubsub:
            try:
                self._pubsub.close()
            except Exception:
                pass
        if self._client:
            try:
                self._client.close()
            except Exception:
                pass
        self._client = None
        self._pubsub = None


# 全局单例
event_publisher = EventPublisher()
