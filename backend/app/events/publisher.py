"""
Redis 事件发布器
使用统一的 Redis 连接管理器
"""
import redis
import json
import logging
from typing import Optional
from datetime import datetime

from app.core.config import settings
from app.core.redis_manager import redis_manager

logger = logging.getLogger(__name__)


class EventPublisher:
    """Redis 事件发布器"""

    CHANNEL_TASK_EVENTS = "task_events"
    CHANNEL_GLOBAL = "global_events"

    def __init__(self):
        pass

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
            client = redis_manager.get_client()
            ch = channel or self.CHANNEL_TASK_EVENTS
            message = json.dumps(event, default=str)
            result = client.publish(ch, message)
            logger.info(f"[PUBLISH] channel={ch}, type={event.get('type')}, task_id={event.get('task_id')}, subscribers={result}")
            return result
        except Exception as e:
            logger.error(f"发布事件失败: {e}")
            return 0

    def publish_global(self, event: dict) -> int:
        """发布全局广播事件"""
        return self.publish(event, self.CHANNEL_GLOBAL)

    def close(self) -> None:
        """关闭连接（委托给 RedisManager）"""
        pass  # 由 RedisManager 统一管理


# 全局单例
event_publisher = EventPublisher()
