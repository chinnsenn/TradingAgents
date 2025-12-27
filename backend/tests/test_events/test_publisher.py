"""
事件发布器测试
"""
import pytest
from unittest.mock import Mock, patch, MagicMock
import sys
import os

# 添加 backend 目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.events.publisher import EventPublisher


class TestEventPublisher:
    """EventPublisher 测试"""

    @pytest.fixture
    def publisher(self):
        """创建发布器实例"""
        return EventPublisher()

    @patch('app.events.publisher.redis.Redis')
    def test_publish_to_channel(self, mock_redis, publisher):
        """测试发布到指定频道"""
        mock_client = Mock()
        mock_redis.return_value = mock_client

        event = {"type": "test_event", "data": {"key": "value"}}
        result = publisher.publish(event, "test_channel")

        assert result == 1  # 发布到 1 个订阅者
        mock_client.publish.assert_called_once()
        call_args = mock_client.publish.call_args
        assert call_args[0][0] == "test_channel"
        assert "test_event" in call_args[0][1]

    @patch('app.events.publisher.redis.Redis')
    def test_publish_to_task(self, mock_redis, publisher):
        """测试发布到任务特定频道"""
        mock_client = Mock()
        mock_redis.return_value = mock_client

        event = {"type": "task_event", "taskId": "task-123"}
        result = publisher.publish_to_task("task-123", event)

        assert result == 1
        call_args = mock_client.publish.call_args
        assert call_args[0][0] == "task_events:task-123"

    @patch('app.events.publisher.redis.Redis')
    def test_publish_global(self, mock_redis, publisher):
        """测试全局广播"""
        mock_client = Mock()
        mock_redis.return_value = mock_client

        event = {"type": "global_notification"}
        result = publisher.publish_global(event)

        assert result == 1
        call_args = mock_client.publish.call_args
        assert call_args[0][0] == "global_events"

    @patch('app.events.publisher.redis.Redis')
    def test_reinitialize(self, mock_redis, publisher):
        """测试重新初始化连接"""
        # 首次初始化
        mock_client = Mock()
        mock_redis.return_value = mock_client
        publisher._client = mock_client
        publisher._initialized = True

        # 重新初始化
        publisher.reinitialize()

        # 应该关闭旧连接并创建新连接
        mock_client.close.assert_called_once()
        assert publisher._initialized is False

    @patch('app.events.publisher.redis.Redis')
    def test_reinitialize_after_publish(self, mock_redis, publisher):
        """测试发布后重新初始化"""
        mock_client = Mock()
        mock_redis.return_value = mock_client
        publisher._client = mock_client
        publisher._initialized = True

        publisher.reinitialize()
        mock_redis.assert_called()

    def test_close_without_client(self, publisher):
        """测试关闭时无客户端"""
        publisher._client = None
        publisher._pubsub = None
        # 不应抛出异常
        publisher.close()

    @patch('app.events.publisher.redis.Redis')
    def test_close_with_client(self, mock_redis, publisher):
        """测试关闭时客户端存在"""
        mock_client = Mock()
        mock_pubsub = Mock()
        mock_redis.return_value = mock_client
        publisher._client = mock_client
        publisher._pubsub = mock_pubsub

        publisher.close()

        mock_pubsub.close.assert_called_once()
        mock_client.close.assert_called_once()

    @patch('app.events.publisher.redis.Redis')
    def test_get_client_lazy_init(self, mock_redis, publisher):
        """测试懒加载获取客户端"""
        mock_client = Mock()
        mock_redis.return_value = mock_client

        result = publisher._get_client()

        assert result == mock_client
        mock_redis.assert_called_once()

    @patch('app.events.publisher.redis.Redis')
    def test_subscribe_channel(self, mock_redis, publisher):
        """测试订阅频道"""
        mock_client = Mock()
        mock_pubsub = Mock()
        mock_client.pubsub.return_value = mock_pubsub
        mock_redis.return_value = mock_client
        publisher._client = mock_client

        import asyncio
        asyncio.run(publisher.subscribe_channel("test_channel"))

        mock_pubsub.subscribe.assert_called_once_with("test_channel")

    @patch('app.events.publisher.redis.Redis')
    def test_publish_handles_redis_error(self, mock_redis, publisher):
        """测试 Redis 错误处理"""
        mock_client = Mock()
        mock_client.publish.side_effect = Exception("Redis 错误")
        mock_redis.return_value = mock_client

        event = {"type": "error_test"}
        result = publisher.publish(event, "error_channel")

        # 应该返回 0（发布失败）
        assert result == 0

    @patch('app.events.publisher.redis.Redis')
    def test_channel_naming(self, mock_redis, publisher):
        """测试频道命名"""
        mock_client = Mock()
        mock_redis.return_value = mock_client

        # 测试任务频道命名
        event = {"type": "test"}
        publisher.publish_to_task("my-task-id", event)

        call_args = mock_client.publish.call_args
        assert call_args[0][0] == "task_events:my-task-id"

    @patch('app.events.publisher.settings')
    @patch('app.events.publisher.redis.Redis')
    def test_uses_settings_for_redis(self, mock_redis, mock_settings, publisher):
        """测试使用 settings 配置 Redis"""
        mock_settings.REDIS_URL = "redis://localhost:6379/0"

        mock_client = Mock()
        mock_redis.return_value = mock_client

        publisher._get_client()

        # 验证 Redis.from_url 被调用
        mock_redis.assert_called()
