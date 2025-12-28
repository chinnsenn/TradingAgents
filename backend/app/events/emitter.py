import contextvars
from typing import Optional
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

    # 节点到阶段和进度的映射 (与 traced_graph.py 保持一致)
    PHASE_PROGRESS_MAP = {
        # Analyst Team (0-40)
        "market_analyst": ("analyst_team", 10),
        "social_analyst": ("analyst_team", 15),
        "news_analyst": ("analyst_team", 20),
        "fundamentals_analyst": ("analyst_team", 25),
        # Researcher Team (40-70)
        "bull_researcher": ("research_team", 45),
        "bear_researcher": ("research_team", 50),
        "research_manager": ("research_team", 55),
        # Trading Team (70-90)
        "trader": ("trading_team", 75),
        # Risk Team (90-100)
        "risky_analyst": ("risk_team", 92),
        "neutral_analyst": ("risk_team", 95),
        "safe_analyst": ("risk_team", 98),
        "risk_judge": ("risk_team", 100),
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
        """发射事件到 Redis（只发布到全局频道）"""
        event = self._create_event(event_type, phase, progress, node, data)
        # 只发布到全局频道，由后端服务根据 task_id 分发
        event_publisher.publish(event.to_dict())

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
        # 同时发送 task_progress 事件
        self.emit(EventType.TASK_PROGRESS, phase, progress, node, {
            "stage": phase,
            "progress": progress,
            "agent_status": data.get("agent_status", {}) if data else {},
            "current_step": node
        })

    def node_end(
        self,
        node: str,
        data: Optional[dict] = None
    ) -> None:
        """节点执行结束"""
        phase, progress = self.PHASE_PROGRESS_MAP.get(node, ("unknown", 50))
        self.emit(EventType.NODE_END, phase, progress, node, data)
        # 同时发送 task_progress 事件
        self.emit(EventType.TASK_PROGRESS, phase, progress, node, {
            "stage": phase,
            "progress": progress,
            "agent_status": data.get("agent_status", {}) if data else {},
            "current_step": node
        })

    def log(
        self,
        level: str,
        agent: str,
        content: str,
        data: Optional[dict] = None
    ) -> None:
        """发布日志事件"""
        from datetime import datetime
        self.emit(EventType.LOG_UPDATE, "log", 0, agent, {
            "timestamp": datetime.now().isoformat(),
            "level": level,
            "agent": agent,
            "content": content,
            **(data or {})
        })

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
        self.emit(EventType.HEARTBEAT, "heartbeat", 0, None, data)


# 全局单例
emitter = EventEmitter()
