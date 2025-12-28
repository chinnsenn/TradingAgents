"""
WebSocket 端点和连接管理器
提供实时任务进度更新、日志推送等功能
"""
import sys
import logging

# 强制输出到 stderr
print("[WS MODULE] Loading ws.py...", flush=True, file=sys.stderr)
sys.stderr.flush()

from fastapi import (
    APIRouter,
    WebSocket,
    WebSocketDisconnect,
    Query,
)
from typing import Dict, List, Optional, Any
import json
import asyncio
from datetime import datetime
from app.core.redis_manager import redis_manager

# Configure logger - 使用 stderr
logger = logging.getLogger("websocket_manager")
logger.setLevel(logging.DEBUG)

# 添加 handler 输出到 stderr
handler = logging.StreamHandler(sys.stderr)
handler.setFormatter(logging.Formatter('%(levelname)s: %(message)s'))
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
        """接受新的 WebSocket 连接"""
        await websocket.accept()

        if task_id:
            if task_id not in self.task_connections:
                self.task_connections[task_id] = []
            self.task_connections[task_id].append(websocket)
            self.connection_task_map[websocket] = task_id
        else:
            self.global_connections.append(websocket)
            self.connection_task_map[websocket] = None

    def disconnect(self, websocket: WebSocket) -> None:
        """断开 WebSocket 连接"""
        task_id = self.connection_task_map.pop(websocket, None)

        if task_id:
            connections = self.task_connections.get(task_id, [])
            if websocket in connections:
                connections.remove(websocket)
            if not connections and task_id in self.task_connections:
                del self.task_connections[task_id]
        else:
            if websocket in self.global_connections:
                self.global_connections.remove(websocket)

    async def send_personal_message(
        self,
        message: Dict[str, Any],
        websocket: WebSocket
    ) -> bool:
        """发送个人消息"""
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
        """向特定任务的所有连接广播消息"""
        connections = self.task_connections.get(task_id, [])
        if not connections:
            # 调试：记录连接状态
            print(f"📤 [Broadcast] 任务 {task_id} 没有活跃连接，task_connections 键: {list(self.task_connections.keys())}", flush=True, file=sys.stderr)
            return

        print(f"📤 [Broadcast] 向任务 {task_id} 广播，连接数: {len(connections)}", flush=True, file=sys.stderr)

        message_str = json.dumps(message, ensure_ascii=False)
        disconnected = []

        for connection in connections:
            try:
                await connection.send_text(message_str)
            except Exception as e:
                logger.error(f"广播消息失败: {e}")
                disconnected.append(connection)

        for conn in disconnected:
            self.disconnect(conn)

    async def broadcast_global(
        self,
        message: Dict[str, Any]
    ) -> None:
        """向所有全局连接广播消息"""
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

        for conn in disconnected:
            self.disconnect(conn)

    async def broadcast_all_tasks(
        self,
        message: Dict[str, Any]
    ) -> None:
        """向所有任务连接广播消息"""
        for task_id in self.task_connections:
            await self.broadcast_to_task(task_id, message)

    def get_connection_count(self) -> Dict[str, int]:
        """获取连接统计信息"""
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
    使用统一的 Redis 连接，监听全局频道并分发给 WebSocket 连接
    """

    CHANNEL_TASK_EVENTS = "task_events"

    def __init__(self, manager: ConnectionManager):
        self.manager = manager
        self.listen_thread = None

    async def start_listening(self) -> None:
        """开始监听 Redis 消息"""
        import threading

        logger.info("[WS] 1. 开始启动 Redis 监听...")

        pubsub = redis_manager.get_pubsub()
        logger.info(f"[WS] 2. 获取到 pubsub: {pubsub}")

        # pubsub.subscribe() 是同步方法
        pubsub.subscribe(self.CHANNEL_TASK_EVENTS)
        logger.info(f"[WS] 3. 已订阅频道: {self.CHANNEL_TASK_EVENTS}")

        def thread_loop():
            import time
            import asyncio

            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

            print("🎧 [Thread] 后台线程启动", flush=True, file=sys.stderr)

            msg_count = 0
            while True:
                try:
                    message = pubsub.get_message(timeout=1.0)
                    msg_count += 1
                    if msg_count % 10 == 0:
                        print(f"🎧 [Thread] 检查消息 #{msg_count}, pubsub: {pubsub}", flush=True, file=sys.stderr)

                    if message:
                        print(f"🎧 [Thread] 收到原始消息: type={message.get('type')}", flush=True, file=sys.stderr)
                    if message and message['type'] == 'message':
                        print(f"🎧 [Thread] 收到消息数据: {message.get('data')[:100]}...", flush=True, file=sys.stderr)
                        loop.run_until_complete(self._handle_redis_message(message))
                except asyncio.CancelledError:
                    print("🎧 [Thread] 收到取消信号，退出", flush=True, file=sys.stderr)
                    break
                except Exception as e:
                    print(f"🎧 [Thread] 错误: {e}", flush=True, file=sys.stderr)
                    time.sleep(1)

            print("🎧 [Thread] 后台线程已停止", flush=True, file=sys.stderr)

        self.listen_thread = threading.Thread(target=thread_loop, daemon=True)
        self.listen_thread.start()
        logger.info("🎧 [RedisSubscriptionManager] 后台线程已启动")

    async def _handle_redis_message(self, message: dict) -> None:
        """处理 Redis 消息"""
        try:
            data = json.loads(message['data'])
            task_id = data.get("task_id")
            msg_type = data.get("type", "unknown")

            logger.info(f"[SUBSCRIBE] 收到消息: task={task_id}, type={msg_type}")

            if task_id:
                await self.manager.broadcast_to_task(task_id, data)
            else:
                await self.manager.broadcast_all_tasks(data)

        except Exception as e:
            logger.error(f"处理 Redis 消息失败: {e}")

    async def stop_listening(self) -> None:
        """停止监听"""
        logger.info("🛑 [RedisSubscriptionManager] 停止监听...")
        self.listen_thread = None
        if redis_manager._pubsub:
            redis_manager._pubsub = None
        logger.info("✅ [RedisSubscriptionManager] 监听已停止")


# ==================== 全局实例 ====================

from app.core.redis_manager import redis_manager

manager = ConnectionManager()
redis_sub_manager = RedisSubscriptionManager(manager)

# 导出 RedisSubscriptionManager 实例供 main.py 使用
__all__ = ['manager', 'redis_sub_manager']


# ==================== WebSocket 端点 ====================

router = APIRouter()


@router.websocket("/ws/{task_id}")
async def websocket_task_endpoint(websocket: WebSocket, task_id: str, token: Optional[str] = Query(None)):
    """单个任务实时更新 WebSocket 端点"""
    # 验证连接
    from app.core.websocket_security import verify_websocket_connection
    try:
        await verify_websocket_connection(websocket, task_id, token)
    except Exception as e:
        await websocket.close(code=4401)
        return

    await manager.connect(websocket, task_id)

    # 发送连接成功消息
    await manager.send_personal_message({
        "type": "connection_established",
        "taskId": task_id,
        "timestamp": int(datetime.now().timestamp() * 1000),
        "message": "已连接到任务更新通道"
    }, websocket)

    try:
        while True:
            data = await websocket.receive_text()
            try:
                message_data = json.loads(data)
                if message_data.get("type") == "ping":
                    await manager.send_personal_message({
                        "type": "pong",
                        "timestamp": int(datetime.now().timestamp() * 1000)
                    }, websocket)
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket 错误: {e}")
        manager.disconnect(websocket)


@router.websocket("/ws/tasks")
async def websocket_tasks_endpoint(websocket: WebSocket, token: Optional[str] = Query(None)):
    """批量任务更新 WebSocket 端点"""
    await manager.connect(websocket, None)

    await manager.send_personal_message({
        "type": "connection_established",
        "timestamp": int(datetime.now().timestamp() * 1000),
        "message": "已连接到全局任务更新通道"
    }, websocket)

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
    """获取 WebSocket 连接统计信息"""
    return manager.get_connection_count()


@router.post("/ws/test/broadcast")
async def test_broadcast(
    task_id: Optional[str] = None,
    message: Optional[Dict[str, Any]] = None
):
    """测试广播消息（开发环境使用）"""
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
