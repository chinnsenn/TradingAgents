"""
事件模型测试
"""
import pytest
from datetime import datetime
import sys
import os

# 添加 backend 目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.events.models import EventType, GraphEvent


class TestEventType:
    """EventType 枚举测试"""

    def test_event_type_enum_values(self):
        """验证 EventType 枚举值"""
        assert EventType.GRAPH_START == "graph_start"
        assert EventType.NODE_START == "node_start"
        assert EventType.NODE_END == "node_end"
        assert EventType.TOOL_START == "tool_start"
        assert EventType.TOOL_END == "tool_end"
        assert EventType.PHASE_COMPLETE == "phase_complete"
        assert EventType.GRAPH_END == "graph_end"
        assert EventType.ERROR == "error"
        assert EventType.HEARTBEAT == "heartbeat"

    def test_event_type_is_string_enum(self):
        """验证 EventType 是字符串枚举"""
        assert isinstance(EventType.GRAPH_START, str)
        assert EventType.GRAPH_START == "graph_start"


class TestGraphEvent:
    """GraphEvent 模型测试"""

    def test_create_graph_event(self):
        """测试 GraphEvent.create 工厂方法"""
        event = GraphEvent.create(
            event_type=EventType.NODE_START,
            task_id="test-task-123",
            phase="analyst_team",
            progress=10,
            node="Market Analyst",
            data={"action": "开始分析"}
        )

        assert event.type == EventType.NODE_START
        assert event.task_id == "test-task-123"
        assert event.phase == "analyst_team"
        assert event.progress == 10
        assert event.node == "Market Analyst"
        assert event.data["action"] == "开始分析"
        assert event.timestamp > 0

    def test_create_graph_event_without_node(self):
        """测试 GraphEvent.create 无节点参数"""
        event = GraphEvent.create(
            event_type=EventType.GRAPH_START,
            task_id="test-task-456",
            phase="initializing",
            progress=5
        )

        assert event.node is None
        assert event.type == EventType.GRAPH_START
        assert event.progress == 5

    def test_create_graph_event_without_data(self):
        """测试 GraphEvent.create 无数据参数"""
        event = GraphEvent.create(
            event_type=EventType.GRAPH_END,
            task_id="test-task-789",
            phase="complete",
            progress=100
        )

        assert event.data == {}

    def test_to_dict(self):
        """测试转换为字典"""
        event = GraphEvent.create(
            event_type=EventType.NODE_END,
            task_id="test-task-001",
            phase="research_team",
            progress=50,
            node="Bull Researcher"
        )

        result = event.to_dict()

        assert isinstance(result, dict)
        assert result["type"] == "node_end"
        assert result["task_id"] == "test-task-001"
        assert result["phase"] == "research_team"
        assert result["progress"] == 50
        assert result["node"] == "Bull Researcher"
        assert "timestamp" in result

    def test_to_json(self):
        """测试转换为 JSON 字符串"""
        event = GraphEvent.create(
            event_type=EventType.ERROR,
            task_id="test-task-error",
            phase="error",
            progress=0,
            data={"error": "测试错误"}
        )

        json_str = event.to_json()

        assert isinstance(json_str, str)
        assert '"type":"error"' in json_str
        assert '"task_id":"test-task-error"' in json_str

    def test_graph_event_default_values(self):
        """测试默认值"""
        event = GraphEvent(
            type=EventType.NODE_START,
            task_id="test-default",
            timestamp=1234567890,
            phase="test_phase",
            progress=50
        )

        assert event.node is None
        assert event.data == {}

    def test_graph_event_model_dump(self):
        """测试 Pydantic model_dump 方法"""
        event = GraphEvent.create(
            event_type=EventType.PHASE_COMPLETE,
            task_id="test-phase",
            phase="analyst_team",
            progress=40,
            data={"completed_nodes": 4}
        )

        result = event.model_dump()

        assert result["type"] == "phase_complete"
        assert result["data"]["completed_nodes"] == 4

    def test_graph_event_model_dump_json(self):
        """测试 Pydantic model_dump_json 方法"""
        event = GraphEvent.create(
            event_type=EventType.HEARTBEAT,
            task_id="heartbeat-test",
            phase="heartbeat",
            progress=0
        )

        json_str = event.model_dump_json()

        assert isinstance(json_str, str)
        assert "heartbeat" in json_str

    def test_all_event_types_can_be_created(self):
        """验证所有 EventType 都能创建 GraphEvent"""
        for event_type in EventType:
            event = GraphEvent.create(
                event_type=event_type,
                task_id="test-all-types",
                phase="test",
                progress=0
            )
            assert event.type == event_type
