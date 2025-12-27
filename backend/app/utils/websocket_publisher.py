"""
Redis WebSocket 消息发布器
提供统一的接口向 Redis 频道发布 WebSocket 消息
"""
import redis
import json
import os
from typing import Any, Optional, Dict
from datetime import datetime
from app.core.config import settings


# ==================== WebSocket 发布器类 ====================

class WebSocketPublisher:
    """
    WebSocket 消息发布器
    使用 Redis pub/sub 机制向 WebSocket 连接发布消息
    """

    def __init__(self):
        self.redis_client = None
        self._initialized = False

    def _init_redis(self) -> None:
        """初始化 Redis 连接"""
        if self._initialized:
            return

        # 优先使用 REDIS_URL 环境变量（Docker 环境）
        redis_url = os.getenv("REDIS_URL")
        if redis_url:
            # 解析 REDIS_URL 格式: redis://username:password@host:port/db
            # 或 redis://host:port/db
            try:
                from urllib.parse import urlparse
                parsed = urlparse(redis_url)
                redis_host = parsed.hostname or "redis"
                redis_port = parsed.port or 6379
                redis_db = int(parsed.path.lstrip("/")) if parsed.path else 0
                redis_password = parsed.password
            except Exception as e:
                print(f"解析 REDIS_URL 失败: {e}，回退到 settings 配置")
                redis_host = settings.REDIS_HOST
                redis_port = settings.REDIS_PORT
                redis_db = settings.REDIS_DB
                redis_password = settings.REDIS_PASSWORD
        else:
            # 检查是否在 Celery Worker 环境中
            # Celery Worker 会设置 CELERY_BROKER_URL
            celery_broker_url = os.getenv("CELERY_BROKER_URL")
            if celery_broker_url and celery_broker_url.startswith("redis://"):
                try:
                    from urllib.parse import urlparse
                    parsed = urlparse(celery_broker_url)
                    redis_host = parsed.hostname or "redis"
                    redis_port = parsed.port or 6379
                    redis_db = int(parsed.path.lstrip("/")) if parsed.path else 0
                    redis_password = parsed.password
                    print(f"检测到 Celery Worker 环境，使用 CELERY_BROKER_URL: {celery_broker_url}")
                except Exception as e:
                    print(f"解析 CELERY_BROKER_URL 失败: {e}，回退到 settings 配置")
                    redis_host = settings.REDIS_HOST
                    redis_port = settings.REDIS_PORT
                    redis_db = settings.REDIS_DB
                    redis_password = settings.REDIS_PASSWORD
            else:
                # 使用 settings 配置
                redis_host = settings.REDIS_HOST
                redis_port = settings.REDIS_PORT
                redis_db = settings.REDIS_DB
                redis_password = settings.REDIS_PASSWORD

        try:
            print(f"正在连接 Redis: {redis_host}:{redis_port}/{redis_db}")
            self.redis_client = redis.Redis(
                host=redis_host,
                port=redis_port,
                db=redis_db,
                password=redis_password,
                decode_responses=True,
                socket_connect_timeout=5,
                socket_timeout=5,
                retry_on_timeout=True,
                health_check_interval=30,
            )
            # 测试连接
            self.redis_client.ping()
            print(f"Redis 连接成功: {redis_host}:{redis_port}/{redis_db}")
            self._initialized = True
        except Exception as e:
            print(f"Redis 连接初始化失败: {e}")
            print(f"尝试的连接参数: host={redis_host}, port={redis_port}, db={redis_db}")
            # 不抛出异常，允许在无 Redis 的环境中运行
            self.redis_client = None
            self._initialized = True

    def _get_redis(self) -> Optional[redis.Redis]:
        """获取 Redis 客户端实例"""
        if not self._initialized:
            self._init_redis()
        return self.redis_client

    def reinitialize(self) -> None:
        """重新初始化 Redis 连接（用于 Celery Worker 环境）"""
        print("重新初始化 WebSocket Publisher Redis 连接...")
        self._initialized = False
        self.redis_client = None
        self._init_redis()
        if self.redis_client:
            print("Redis 连接重新初始化成功")
        else:
            print("Redis 连接重新初始化失败，将以无 Redis 模式运行")

    def _publish(self, channel: str, message: Dict[str, Any]) -> bool:
        """
        发布消息到 Redis 频道

        Args:
            channel: 频道名称
            message: 消息内容

        Returns:
            bool: 是否发布成功
        """
        redis_client = self._get_redis()
        if not redis_client:
            print(f"⚠️ Redis 不可用，跳过消息发布: channel={channel}")
            return False

        try:
            message_json = json.dumps(message, ensure_ascii=False)
            # 🆕 添加发布日志
            msg_type = message.get("type", "unknown")
            print(f"📡 [WebSocket Publisher] 发布消息: channel={channel}, type={msg_type}")
            result = redis_client.publish(channel, message_json)
            print(f"✅ [WebSocket Publisher] 消息发布成功: channel={channel}, subscribers={result}")
            return True
        except Exception as e:
            print(f"❌ [WebSocket Publisher] 发布消息到频道 {channel} 失败: {e}")
            return False

    def publish_task_progress(
        self,
        task_id: str,
        progress: int,
        stage: str,
        status: str,
        **kwargs
    ) -> bool:
        """
        发布任务进度更新

        Args:
            task_id: 任务ID
            progress: 进度百分比 (0-100)
            stage: 当前阶段
            status: 状态描述
            **kwargs: 其他进度数据

        Returns:
            bool: 是否发布成功
        """
        message = {
            "type": "task_progress",
            "taskId": task_id,
            "data": {
                "progress": progress,
                "stage": stage,
                "status": status,
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = f"task_updates:{task_id}"
        return self._publish(channel, message)

    def publish_task_update(
        self,
        task_id: str,
        status: str,
        **kwargs
    ) -> bool:
        """
        发布任务状态更新

        Args:
            task_id: 任务ID
            status: 任务状态
            **kwargs: 其他数据

        Returns:
            bool: 是否发布成功
        """
        message = {
            "type": "task_update",
            "taskId": task_id,
            "data": {
                "status": status,
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = f"task_updates:{task_id}"
        return self._publish(channel, message)

    def publish_task_complete(
        self,
        task_id: str,
        result: Any,
        **kwargs
    ) -> bool:
        """
        发布任务完成消息

        Args:
            task_id: 任务ID
            result: 任务结果
            **kwargs: 其他数据

        Returns:
            bool: 是否发布成功
        """
        message = {
            "type": "task_complete",
            "taskId": task_id,
            "data": {
                "result": result,
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = f"task_updates:{task_id}"
        return self._publish(channel, message)

    def publish_task_error(
        self,
        task_id: str,
        error_message: str,
        error_type: str = "error",
        **kwargs
    ) -> bool:
        """
        发布任务错误消息

        Args:
            task_id: 任务ID
            error_message: 错误消息
            error_type: 错误类型
            **kwargs: 其他数据

        Returns:
            bool: 是否发布成功
        """
        message = {
            "type": "task_error",
            "taskId": task_id,
            "data": {
                "error": error_message,
                "errorType": error_type,
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = f"task_updates:{task_id}"
        return self._publish(channel, message)

    def publish_log_update(
        self,
        task_id: str,
        level: str,
        message: str,
        **kwargs
    ) -> bool:
        """
        发布日志更新

        Args:
            task_id: 任务ID
            level: 日志级别 (info, warning, error, debug)
            message: 日志消息
            **kwargs: 其他数据

        Returns:
            bool: 是否发布成功
        """
        log_message = {
            "type": "log_update",
            "taskId": task_id,
            "data": {
                "level": level,
                "content": message,  # 前端期望 content 字段
                "agent": kwargs.pop("agent", "system"),
                "timestamp": datetime.now().isoformat(),
                "tool_call": kwargs.pop("tool_call", None),
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = f"task_updates:{task_id}"
        return self._publish(channel, log_message)

    def publish_system_notification(
        self,
        message: str,
        level: str = "info",
        **kwargs
    ) -> bool:
        """
        发布系统通知（广播给所有连接）

        Args:
            message: 通知消息
            level: 通知级别
            **kwargs: 其他数据

        Returns:
            bool: 是否发布成功
        """
        notification = {
            "type": "system_notification",
            "data": {
                "message": message,
                "level": level,
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = "system_notifications"
        return self._publish(channel, notification)

    def publish_custom_message(
        self,
        task_id: str,
        message_type: str,
        data: Dict[str, Any]
    ) -> bool:
        """
        发布自定义消息

        Args:
            task_id: 任务ID
            message_type: 消息类型
            data: 消息数据

        Returns:
            bool: 是否发布成功
        """
        message = {
            "type": message_type,
            "taskId": task_id,
            "data": data,
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = f"task_updates:{task_id}"
        return self._publish(channel, message)

    def publish_batch_update(
        self,
        tasks: Dict[str, Any],
        **kwargs
    ) -> bool:
        """
        发布批量任务更新

        Args:
            tasks: 任务数据字典
            **kwargs: 其他数据

        Returns:
            bool: 是否发布成功
        """
        message = {
            "type": "batch_update",
            "data": {
                "tasks": tasks,
                **kwargs
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }

        channel = "task_updates_all"
        return self._publish(channel, message)


# ==================== 全局实例 ====================

# 创建全局发布器实例
websocket_publisher = WebSocketPublisher()


# ==================== 便捷函数 ====================

def publish_progress(
    task_id: str,
    progress: int,
    stage: str,
    status: str,
    **kwargs
) -> bool:
    """
    便捷函数：发布任务进度

    Args:
        task_id: 任务ID
        progress: 进度百分比
        stage: 当前阶段
        status: 状态描述
        **kwargs: 其他数据

    Returns:
        bool: 是否发布成功
    """
    return websocket_publisher.publish_task_progress(
        task_id, progress, stage, status, **kwargs
    )


def publish_complete(task_id: str, result: Any, **kwargs) -> bool:
    """
    便捷函数：发布任务完成

    Args:
        task_id: 任务ID
        result: 任务结果
        **kwargs: 其他数据

    Returns:
        bool: 是否发布成功
    """
    return websocket_publisher.publish_task_complete(task_id, result, **kwargs)


def publish_error(task_id: str, error_message: str, **kwargs) -> bool:
    """
    便捷函数：发布任务错误

    Args:
        task_id: 任务ID
        error_message: 错误消息
        **kwargs: 其他数据

    Returns:
        bool: 是否发布成功
    """
    return websocket_publisher.publish_task_error(task_id, error_message, **kwargs)


def publish_log(task_id: str, level: str, message: str, **kwargs) -> bool:
    """
    便捷函数：发布日志

    Args:
        task_id: 任务ID
        level: 日志级别
        message: 日志消息
        **kwargs: 其他数据

    Returns:
        bool: 是否发布成功
    """
    return websocket_publisher.publish_log_update(task_id, level, message, **kwargs)
