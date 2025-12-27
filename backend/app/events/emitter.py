import contextvars
from typing import Optional
from datetime import datetime
from .models import EventType, GraphEvent
from .publisher import event_publisher


# ==================== Context 管理 ====================
# Context 存储 task_id 和其他上下文
_task_context: contextvars.ContextVar[Optional[dict]] = contextvars.ContextVar(
    "task_context", default=None
)
_context_token: contextvars.Token = None


def get_task_id() -> str:
    """获取当前任务 ID"""
    ctx = _task_context.get()
    return ctx.get("task_id") if ctx else "unknown"


def get_task_context() -> Optional[dict]:
    """获取完整任务上下文"""
    return _task_context.get()


# ==================== EventEmitter ====================


class EventEmitter:
    """全局事件发射器"""

    # 节点到阶段和进度的映射
    PHASE_PROGRESS_MAP = {
        # Analyst Team (0-40)
        "Market Analyst": ("analyst_team", 10),
        "Social Analyst": ("analyst_team", 15),
        "News Analyst": ("analyst_team", 20),
        "Fundamentals": ("analyst_team", 25),
        # Researcher Team (40-70)
        "Bull Researcher": ("research_team", 45),
        "Bear Researcher": ("research_team", 50),
        "Research Manager": ("research_team", 55),
        # Trading Team (70-90)
        "Trader": ("trading_team", 75),
        # Risk Team (90-100)
        "Risky Analyst": ("risk_team", 92),
        "Neutral Analyst": ("risk_team", 95),
        "Safe Analyst": ("risk_team", 98),
        "Risk Judge": ("risk_team", 100),
    }

    def set_context(self, context: dict) -> None:
        """设置任务上下文"""
        global _context_token
        _context_token = _task_context.set(context)

    def clear_context(self) -> None:
        """清除任务上下文"""
        global _context_token
        if _context_token is not None:
            _task_context.reset(_context_token)
            _context_token = None

    def _create_event(
        self,
        event_type: EventType,
        phase: str,
        progress: int,
        node: Optional[str] = None,
        data: Optional[dict] = None
    ) -> GraphEvent:
        """创建事件对象"""
        return GraphEvent.create(
            event_type=event_type,
            task_id=get_task_id(),
            phase=phase,
            progress=progress,
            node=node,
            data=data
        )

    def emit(
        self,
        event_type: EventType,
        phase: str,
        progress: int,
        node: Optional[str] = None,
        data: Optional[dict] = None
    ) -> None:
        """发射事件到 Redis"""
        event = self._create_event(event_type, phase, progress, node, data)
        event_publisher.publish(event.to_dict())
        # 同时发送到任务特定频道
        event_publisher.publish_to_task(get_task_id(), event.to_dict())

    # 便捷方法
    def graph_start(
        self,
        phase: str = "initializing",
        progress: int = 5,
        data: Optional[dict] = None
    ) -> None:
        """图执行开始"""
        self.emit(EventType.GRAPH_START, phase, progress, None, data)

    def graph_end(
        self,
        phase: str = "complete",
        progress: int = 100,
        data: Optional[dict] = None
    ) -> None:
        """图执行结束"""
        self.emit(EventType.GRAPH_END, phase, progress, None, data)

    def node_start(
        self,
        node: str,
        data: Optional[dict] = None
    ) -> None:
        """节点开始执行"""
        phase, progress = self.PHASE_PROGRESS_MAP.get(node, ("unknown", 50))
        self.emit(EventType.NODE_START, phase, progress, node, data)

    def node_end(
        self,
        node: str,
        data: Optional[dict] = None
    ) -> None:
        """节点执行结束"""
        phase, progress = self.PHASE_PROGRESS_MAP.get(node, ("unknown", 50))
        self.emit(EventType.NODE_END, phase, progress, node, data)

    def phase_complete(
        self,
        phase: str,
        progress: int,
        data: Optional[dict] = None
    ) -> None:
        """阶段完成"""
        self.emit(EventType.PHASE_COMPLETE, phase, progress, None, data)

    def error(
        self,
        error_message: str,
        traceback: Optional[str] = None,
        phase: str = "error"
    ) -> None:
        """错误事件"""
        self.emit(EventType.ERROR, phase, 0, None, {
            "error": error_message,
            "traceback": traceback
        })

    def heartbeat(self, data: Optional[dict] = None) -> None:
        """心跳事件"""
        self.emit(EventType.HEARTBEAT, "heartbeat", get_task_id() if False else 0, None, data)


# 全局单例
emitter = EventEmitter()
