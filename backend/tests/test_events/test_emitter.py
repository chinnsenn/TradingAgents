"""
事件发射器测试
"""
import pytest
from unittest.mock import Mock, patch, MagicMock
import sys
import os

# 添加 backend 目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.events.emitter import EventEmitter, get_task_id, get_task_context, _task_context
from app.events.models import EventType


class TestEventEmitterContext:
    """事件发射器上下文测试"""

    def test_set_context(self):
        """测试设置任务上下文"""
        emitter = EventEmitter()
        emitter.set_context({"task_id": "test-123", "symbol": "AAPL"})

        context = get_task_context()
        assert context["task_id"] == "test-123"
        assert context["symbol"] == "AAPL"

        # 清理
        emitter.clear_context()

    def test_clear_context(self):
        """测试清除任务上下文"""
        emitter = EventEmitter()
        emitter.set_context({"task_id": "test-456"})

        emitter.clear_context()

        context = get_task_context()
        assert context is None

    def test_get_task_id_with_context(self):
        """测试获取任务 ID（有上下文）"""
        emitter = EventEmitter()
        emitter.set_context({"task_id": "task-id-789"})

        task_id = get_task_id()
        assert task_id == "task-id-789"

        emitter.clear_context()

    def test_get_task_id_without_context(self):
        """测试获取任务 ID（无上下文）"""
        # 确保没有设置上下文
        _task_context.set(None)

        task_id = get_task_id()
        assert task_id == "unknown"


class TestEventEmitterPhaseProgress:
    """事件发射器阶段进度映射测试"""

    def test_phase_progress_map_exists(self):
        """验证阶段进度映射存在"""
        emitter = EventEmitter()
        assert hasattr(emitter, "PHASE_PROGRESS_MAP")

    def test_analyst_team_mappings(self):
        """验证分析师团队映射"""
        emitter = EventEmitter()
        mappings = emitter.PHASE_PROGRESS_MAP

        assert mappings["Market Analyst"] == ("analyst_team", 10)
        assert mappings["Social Analyst"] == ("analyst_team", 15)
        assert mappings["News Analyst"] == ("analyst_team", 20)
        assert mappings["Fundamentals"] == ("analyst_team", 25)

    def test_research_team_mappings(self):
        """验证研究团队映射"""
        emitter = EventEmitter()
        mappings = emitter.PHASE_PROGRESS_MAP

        assert mappings["Bull Researcher"] == ("research_team", 45)
        assert mappings["Bear Researcher"] == ("research_team", 50)
        assert mappings["Research Manager"] == ("research_team", 55)

    def test_trading_team_mappings(self):
        """验证交易团队映射"""
        emitter = EventEmitter()
        mappings = emitter.PHASE_PROGRESS_MAP

        assert mappings["Trader"] == ("trading_team", 75)

    def test_risk_team_mappings(self):
        """验证风控团队映射"""
        emitter = EventEmitter()
        mappings = emitter.PHASE_PROGRESS_MAP

        assert mappings["Risky Analyst"] == ("risk_team", 92)
        assert mappings["Neutral Analyst"] == ("risk_team", 95)
        assert mappings["Safe Analyst"] == ("risk_team", 98)
        assert mappings["Risk Judge"] == ("risk_team", 100)

    def test_unknown_node_defaults(self):
        """验证未知节点使用默认值"""
        emitter = EventEmitter()

        phase, progress = emitter._get_phase_progress("UnknownNode")
        assert phase == "unknown"
        assert progress == 50


class TestEventEmitterMethods:
    """事件发射器方法测试"""

    @pytest.fixture
    def emitter(self):
        """创建发射器实例"""
        return EventEmitter()

    @pytest.fixture
    def mock_publisher(self):
        """创建模拟发布器"""
        mock = Mock()
        mock.publish = Mock(return_value=1)
        mock.publish_to_task = Mock(return_value=1)
        return mock

    def test_emit_creates_event(self, emitter, mock_publisher):
        """测试 emit 创建并发布事件"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "emit-test"})

            emitter.emit(
                EventType.NODE_START,
                phase="analyst_team",
                progress=10,
                node="Market Analyst",
                data={"action": "test"}
            )

            # 验证发布器被调用
            assert mock_publisher.publish.called or mock_publisher.publish_to_task.called

            emitter.clear_context()

    def test_graph_start(self, emitter, mock_publisher):
        """测试 graph_start 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "graph-start-test"})

            emitter.graph_start("initializing", 5, {"input_keys": ["test"]})

            emitter.clear_context()

    def test_graph_end(self, emitter, mock_publisher):
        """测试 graph_end 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "graph-end-test"})

            emitter.graph_end("complete", 100, {"output_keys": ["result"]})

            emitter.clear_context()

    def test_node_start(self, emitter, mock_publisher):
        """测试 node_start 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "node-start-test"})

            emitter.node_start("Market Analyst", {"action": "开始"})

            emitter.clear_context()

    def test_node_end(self, emitter, mock_publisher):
        """测试 node_end 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "node-end-test"})

            emitter.node_end("Social Analyst", {"result": "完成"})

            emitter.clear_context()

    def test_phase_complete(self, emitter, mock_publisher):
        """测试 phase_complete 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "phase-test"})

            emitter.phase_complete("analyst_team", 40, {"completed": 4})

            emitter.clear_context()

    def test_error(self, emitter, mock_publisher):
        """测试 error 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "error-test"})

            emitter.error("错误信息", "traceback here", "error")

            emitter.clear_context()

    def test_heartbeat(self, emitter, mock_publisher):
        """测试 heartbeat 方法"""
        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "heartbeat-test"})

            emitter.heartbeat({"status": "alive"})

            emitter.clear_context()


class TestEventEmitterIntegration:
    """事件发射器集成测试"""

    @pytest.fixture
    def emitter(self):
        """创建发射器实例"""
        return EventEmitter()

    def test_full_event_flow(self, emitter):
        """测试完整事件流"""
        mock_publisher = Mock()
        mock_publisher.publish = Mock(return_value=1)
        mock_publisher.publish_to_task = Mock(return_value=1)

        with patch('app.events.emitter.event_publisher', mock_publisher):
            emitter.set_context({"task_id": "integration-test", "symbol": "AAPL"})

            # 模拟完整的事件流
            emitter.graph_start("initializing", 5)
            emitter.node_start("Market Analyst")
            emitter.node_end("Market Analyst")
            emitter.node_start("Social Analyst")
            emitter.node_end("Social Analyst")
            emitter.phase_complete("analyst_team", 40)
            emitter.graph_end("complete", 100)

            # 验证发布次数（每次事件调用 2 次：publish + publish_to_task）
            assert mock_publisher.publish.call_count >= 6
            assert mock_publisher.publish_to_task.call_count >= 6

            emitter.clear_context()
