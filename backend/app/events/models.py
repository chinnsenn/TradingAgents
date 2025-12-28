from enum import Enum
from pydantic import BaseModel
from datetime import datetime
from typing import Any, Dict, Optional


class EventType(str, Enum):
    """事件类型枚举"""
    GRAPH_START = "graph_start"
    NODE_START = "node_start"
    NODE_END = "node_end"
    TOOL_START = "tool_start"
    TOOL_END = "tool_end"
    TASK_PROGRESS = "task_progress"
    TASK_UPDATE = "task_update"
    LOG_UPDATE = "log_update"
    PHASE_COMPLETE = "phase_complete"
    GRAPH_END = "graph_end"
    ERROR = "error"
    HEARTBEAT = "heartbeat"


class GraphEvent(BaseModel):
    """图执行事件数据模型"""
    type: EventType
    task_id: str
    timestamp: int  # milliseconds
    phase: str      # analyst_team / research_team / trading_team / risk_team
    progress: int   # 0-100
    node: Optional[str] = None
    data: Dict[str, Any] = {}

    @classmethod
    def create(
        cls,
        event_type: EventType,
        task_id: str,
        phase: str,
        progress: int,
        node: Optional[str] = None,
        data: Optional[Dict[str, Any]] = None
    ) -> "GraphEvent":
        """便捷构造函数"""
        return cls(
            type=event_type,
            task_id=task_id,
            timestamp=int(datetime.now().timestamp() * 1000),
            phase=phase,
            progress=progress,
            node=node,
            data=data or {}
        )

    def to_json(self) -> str:
        """转换为 JSON 字符串"""
        return self.model_dump_json()

    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return self.model_dump()
