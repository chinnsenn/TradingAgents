"""
WebSocket 端点和连接管理器
提供实时任务进度更新、日志推送等功能
"""
from fastapi import (
    APIRouter,
    WebSocket,
    WebSocketDisconnect,
    Query,
    Depends,
    HTTPException,
    status,
)
from typing import Dict, List, Optional, Any
import json
import asyncio
from datetime import datetime
import redis
import os
import logging
from app.core.config import settings

# Configure logger
logger = logging.getLogger("websocket_manager")
logger.setLevel(logging.INFO)
# Prevent duplicate logs if handler already attached
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    handler.setFormatter(formatter)
    logger.addHandler(handler)

# ==================== 连接管理器 ====================

class ConnectionManager:
    """
    WebSocket 连接管理器
    管理所有活跃连接，支持按任务ID分组
    """

    def __init__(self):
        # 任务ID -> WebSocket连接列表的映射
        self.task_connections: Dict[str, List[WebSocket]] = {}
        # 全局连接列表
        self.global_connections: List[WebSocket] = []
        # WebSocket -> 任务ID 映射
        self.connection_task_map: Dict[WebSocket, Optional[str]] = {}

    async def connect(
        self,
        websocket: WebSocket,
        task_id: Optional[str] = None
    ) -> None:
        """
        接受新的 WebSocket 连接

        Args:
            websocket: WebSocket 连接对象
            task_id: 可选的任务ID，用于分组管理
        """
        await websocket.accept()

        if task_id:
            # 任务特定连接
            if task_id not in self.task_connections:
                self.task_connections[task_id] = []
            self.task_connections[task_id].append(websocket)
            self.connection_task_map[websocket] = task_id
        else:
            # 全局连接
            self.global_connections.append(websocket)
            self.connection_task_map[websocket] = None

    def disconnect(self, websocket: WebSocket) -> None:
        """
        断开 WebSocket 连接

        Args:
            websocket: WebSocket 连接对象
        """
        task_id = self.connection_task_map.pop(websocket, None)

        if task_id:
            # 从任务连接中移除
            connections = self.task_connections.get(task_id, [])
            if websocket in connections:
                connections.remove(websocket)
            # 如果任务连接为空，删除该任务ID
            if not connections and task_id in self.task_connections:
                del self.task_connections[task_id]
        else:
            # 从全局连接中移除
            if websocket in self.global_connections:
                self.global_connections.remove(websocket)

    async def send_personal_message(
        self,
        message: Dict[str, Any],
        websocket: WebSocket
    ) -> bool:
        """
        发送个人消息

        Args:
            message: 消息内容
            websocket: 目标连接

        Returns:
            bool: 是否发送成功
        """
        try:
            await websocket.send_text(json.dumps(message, ensure_ascii=False))
            return True
        except Exception as e:
            logger.error(f"发送个人消息失败: {e}")
            return False

    async def broadcast_to_task(
        self,
        task_id: str,
        message: Dict[str, Any]
    ) -> None:
        """
        向特定任务的所有连接广播消息

        Args:
            task_id: 任务ID
            message: 消息内容
        """
        connections = self.task_connections.get(task_id, [])
        if not connections:
            # Avoid logging excessive warnings for unconnected tasks
            # logger.warning(f"⚠️ [ConnectionManager] 没有找到任务 {task_id} 的连接")
            return

        logger.debug(f"📤 [ConnectionManager] 向任务 {task_id} 广播，连接数: {len(connections)}")

        message_str = json.dumps(message, ensure_ascii=False)
        disconnected = []

        for connection in connections:
            try:
                await connection.send_text(message_str)
            except Exception as e:
                logger.error(f"广播消息失败: {e}")
                disconnected.append(connection)

        # 清理断开的连接
        for conn in disconnected:
            self.disconnect(conn)

    async def broadcast_global(
        self,
        message: Dict[str, Any]
    ) -> None:
        """
        向所有全局连接广播消息

        Args:
            message: 消息内容
        """
        if not self.global_connections:
            return

        message_str = json.dumps(message, ensure_ascii=False)
        disconnected = []

        for connection in self.global_connections:
            try:
                await connection.send_text(message_str)
            except Exception as e:
                logger.error(f"全局广播失败: {e}")
                disconnected.append(connection)

        # 清理断开的连接
        for conn in disconnected:
            self.disconnect(conn)

    async def broadcast_all_tasks(
        self,
        message: Dict[str, Any]
    ) -> None:
        """
        向所有任务连接广播消息

        Args:
            message: 消息内容
        """
        for task_id in self.task_connections:
            await self.broadcast_to_task(task_id, message)

    def get_connection_count(self) -> Dict[str, int]:
        """
        获取连接统计信息

        Returns:
            Dict: 连接统计
        """
        task_counts = {
            task_id: len(connections)
            for task_id, connections in self.task_connections.items()
        }

        return {
            "task_connections": task_counts,
            "global_connections": len(self.global_connections),
            "total_connections": sum(task_counts.values()) + len(self.global_connections)
        }


# ==================== Redis 订阅管理器 ====================

class RedisSubscriptionManager:
    """
    Redis 订阅管理器
    监听 Redis pub/sub 频道并将消息推送到 WebSocket 连接
    """

    def __init__(self, manager: ConnectionManager):
        self.manager = manager
        self.redis_client = None
        self.pubsub = None
        self.listen_task = None

    def init_redis(self) -> None:
        """初始化 Redis 连接"""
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
            except Exception as e:
                logger.error(f"解析 REDIS_URL 失败: {e}，回退到 settings 配置")
                redis_host = settings.REDIS_HOST
                redis_port = settings.REDIS_PORT
                redis_db = settings.REDIS_DB
        else:
            # 检查是否在 Celery Worker 环境中
            celery_broker_url = os.getenv("CELERY_BROKER_URL")
            if celery_broker_url and celery_broker_url.startswith("redis://"):
                try:
                    from urllib.parse import urlparse
                    parsed = urlparse(celery_broker_url)
                    redis_host = parsed.hostname or "redis"
                    redis_port = parsed.port or 6379
                    redis_db = int(parsed.path.lstrip("/")) if parsed.path else 0
                    logger.info(f"检测到 Celery Worker 环境，使用 CELERY_BROKER_URL: {celery_broker_url}")
                except Exception as e:
                    logger.warning(f"解析 CELERY_BROKER_URL 失败: {e}，回退到 settings 配置")
                    redis_host = settings.REDIS_HOST
                    redis_port = settings.REDIS_PORT
                    redis_db = settings.REDIS_DB
            else:
                # 使用 settings 配置
                redis_host = settings.REDIS_HOST
                redis_port = settings.REDIS_PORT
                redis_db = settings.REDIS_DB

        try:
            logger.info(f"正在连接 Redis (RedisSubscriptionManager): {redis_host}:{redis_port}/{redis_db}")
            self.redis_client = redis.Redis(
                host=redis_host,
                port=redis_port,
                db=redis_db,
                decode_responses=True
            )
            self.pubsub = self.redis_client.pubsub()
            logger.info(f"Redis 连接成功 (RedisSubscriptionManager): {redis_host}:{redis_port}/{redis_db}")
        except Exception as e:
            logger.error(f"Redis 连接初始化失败 (RedisSubscriptionManager): {e}")
            logger.error(f"尝试的连接参数: host={redis_host}, port={redis_port}, db={redis_db}")
            self.redis_client = None
            self.pubsub = None

    async def subscribe_channel(self, channel: str) -> None:
        """
        订阅 Redis 频道

        Args:
            channel: 频道名称
        """
        if not self.pubsub:
            self.init_redis()
        self.pubsub.subscribe(channel)

    async def start_listening(self) -> None:
        """开始监听 Redis 消息（使用后台线程）"""
        import threading

        if not self.pubsub:
            self.init_redis()

        logger.info("🎧 [RedisSubscriptionManager] 启动后台监听线程")

        # 订阅新事件系统频道
        await self.subscribe_channel("task_events")

        # 在后台线程中运行监听循环
        def thread_loop():
            import time
            import threading
            logger.info("🎧 [RedisSubscriptionManager] 后台线程启动")
            try:
                # 为线程创建事件循环
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)

                while True:
                    try:
                        # 同步获取消息（阻塞最多 1 秒）
                        message = self.pubsub.get_message(timeout=1.0)
                        if message:
                            logger.debug(f"🔔 [RedisSubscriptionManager] 收到消息: type={message.get('type')}")
                        if message and message['type'] == 'message':
                            # 在线程的事件循环中处理消息
                            loop.run_until_complete(self._handle_redis_message(message))
                    except asyncio.CancelledError:
                        break
                    except Exception as e:
                        logger.error(f"Redis 消息处理错误: {e}")
                        time.sleep(1)
            except Exception as e:
                logger.error(f"监听线程异常: {e}")

        self.listen_thread = threading.Thread(target=thread_loop, daemon=True)
        self.listen_thread.start()
        logger.info("🎧 [RedisSubscriptionManager] 后台线程已启动")

    async def stop_listening(self) -> None:
        """停止监听"""
        logger.info("🛑 [RedisSubscriptionManager] 停止监听...")
        if hasattr(self, 'listen_thread') and self.listen_thread:
            self.listen_thread = None  # 线程会在下一次循环检查时退出
        if hasattr(self, 'listen_task') and self.listen_task:
            self.listen_task.cancel()
            try:
                await self.listen_task
            except asyncio.CancelledError:
                pass

        if self.pubsub:
            self.pubsub.close()
        logger.info("✅ [RedisSubscriptionManager] 监听已停止")

    async def _listen_loop(self) -> None:
        """监听循环（异步安全版本）"""
        logger.info(f"🎧 [RedisSubscriptionManager] 启动监听循环")
        try:
            while True:
                try:
                    # 使用线程池执行同步 Redis 调用，避免阻塞事件循环
                    message = await asyncio.to_thread(
                        self.pubsub.get_message,
                        timeout=1.0
                    )
                    if message:
                        logger.debug(f"🔔 [RedisSubscriptionManager] 收到原始消息: type={message.get('type')}")
                    if message and message['type'] == 'message':
                        await self._handle_redis_message(message)
                except Exception as e:
                    logger.error(f"Redis 消息处理错误: {e}")
                    await asyncio.sleep(1)
        except asyncio.CancelledError:
            logger.info("Redis 监听循环已取消")

    async def _handle_redis_message(self, message: Dict[str, Any]) -> None:
        """
        处理 Redis 消息

        Args:
            message: Redis 消息
        """
        try:
            channel = message['channel']
            data = json.loads(message['data'])
            logger.debug(f"📨 [RedisSubscriptionManager] 收到消息: channel={channel}")

            # 根据频道名称确定消息类型和目标
            if channel.startswith('task_events:'):
                # 新事件系统：任务特定事件
                task_id = channel.split(':', 1)[1]
                msg_type = data.get("type", "unknown")
                logger.debug(f"📡 [RedisSubscriptionManager] 事件推送到任务 {task_id}: type={msg_type}")
                await self.manager.broadcast_to_task(task_id, data)
            elif channel.startswith('task_updates:'):
                # 旧格式：任务特定更新
                task_id = channel.split(':', 1)[1]
                msg_type = data.get("type", "unknown")
                logger.debug(f"📡 [RedisSubscriptionManager] 旧格式广播到任务 {task_id}: type={msg_type}")
                await self.manager.broadcast_to_task(task_id, data)
            elif channel == 'task_updates_all':
                # 全局任务更新
                await self.manager.broadcast_all_tasks(data)
            elif channel == 'system_notifications':
                # 系统通知
                await self.manager.broadcast_global(data)
            elif channel == 'task_events':
                # 新事件系统：全局事件
                await self.manager.broadcast_all_tasks(data)
        except Exception as e:
            logger.error(f"处理 Redis 消息失败: {e}")


# ==================== 全局实例 ====================

# 创建全局连接管理器实例
manager = ConnectionManager()
redis_manager = RedisSubscriptionManager(manager)


# ==================== WebSocket 端点 ====================

router = APIRouter()


@router.websocket("/ws/{task_id}")
async def websocket_task_endpoint(
    websocket: WebSocket,
    task_id: str,
    token: Optional[str] = Query(None)
):
    """
    单个任务实时更新 WebSocket 端点

    Args:
        websocket: WebSocket 连接
        task_id: 任务ID
        token: 可选的访问令牌
    """
    # 添加安全验证
    from app.core.websocket_security import verify_websocket_connection
    try:
        await verify_websocket_connection(websocket, task_id, token)
    except Exception as e:
        # 验证失败，关闭连接
        await websocket.close(code=4401)
        return

    await manager.connect(websocket, task_id)

    # 🛠️ 修正：订阅与事件发布器相同格式的 Redis 频道
    channel_name = f"task_events:{task_id}"
    await redis_manager.subscribe_channel(channel_name)
    logger.info(f"📡 已订阅 Redis 频道: {channel_name}")

    # 发送连接成功消息
    await manager.send_personal_message(
        {
            "type": "connection_established",
            "taskId": task_id,
            "timestamp": int(datetime.now().timestamp() * 1000),
            "message": "已连接到任务更新通道"
        },
        websocket
    )

    try:
        # 保持连接并处理消息
        while True:
            # 接收客户端消息（用于心跳等）
            data = await websocket.receive_text()

            # 处理客户端发送的消息，如心跳检测
            try:
                message_data = json.loads(data)
                message_type = message_data.get("type")

                # 如果是心跳消息，发送确认
                if message_type == "ping":
                    await manager.send_personal_message(
                        {
                            "type": "pong",
                            "timestamp": int(datetime.now().timestamp() * 1000)
                        },
                        websocket
                    )
            except json.JSONDecodeError:
                # 如果不是JSON格式的消息，继续处理
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket 错误: {e}")
        manager.disconnect(websocket)


@router.websocket("/ws/tasks")
async def websocket_tasks_endpoint(
    websocket: WebSocket,
    token: Optional[str] = Query(None)
):
    """
    批量任务更新 WebSocket 端点

    Args:
        websocket: WebSocket 连接
        token: 可选的访问令牌
    """
    # TODO: 添加安全验证

    await manager.connect(websocket, None)

    # 发送连接成功消息
    await manager.send_personal_message(
        {
            "type": "connection_established",
            "timestamp": int(datetime.now().timestamp() * 1000),
            "message": "已连接到全局任务更新通道"
        },
        websocket
    )

    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket 错误: {e}")
        manager.disconnect(websocket)


@router.get("/ws/stats")
async def get_connection_stats():
    """
    获取 WebSocket 连接统计信息

    Returns:
        连接统计信息
    """
    return manager.get_connection_count()


@router.post("/ws/test/broadcast")
async def test_broadcast(
    task_id: Optional[str] = None,
    message: Optional[Dict[str, Any]] = None
):
    """
    测试广播消息（开发环境使用）

    Args:
        task_id: 可选的任务ID
        message: 消息内容

    Returns:
        广播结果
    """
    if not message:
        message = {
            "type": "test_message",
            "timestamp": int(datetime.now().timestamp() * 1000),
            "message": "这是一条测试消息"
        }

    if task_id:
        await manager.broadcast_to_task(task_id, message)
    else:
        await manager.broadcast_global(message)

    return {"status": "消息已发送", "task_id": task_id}
