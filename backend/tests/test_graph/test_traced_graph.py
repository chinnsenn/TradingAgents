"""
追踪图测试
"""
import pytest
from unittest.mock import Mock, MagicMock, patch
import sys
import os

# 添加 backend 目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.graph.traced_graph import TracedStateGraph


class TestTracedStateGraphPhaseProgress:
    """TracedStateGraph 阶段进度映射测试"""

    def test_phase_progress_map_exists(self):
        """验证阶段进度映射存在"""
        assert hasattr(TracedStateGraph, "PHASE_PROGRESS_MAP")

    def test_phase_progress_map_analyst_team(self):
        """验证分析师团队映射"""
        mappings = TracedStateGraph.PHASE_PROGRESS_MAP

        assert mappings["market_analyst"] == ("analyst_team", 10)
        assert mappings["social_analyst"] == ("analyst_team", 15)
        assert mappings["news_analyst"] == ("analyst_team", 20)
        assert mappings["fundamentals_analyst"] == ("analyst_team", 25)

    def test_phase_progress_map_research_team(self):
        """验证研究团队映射"""
        mappings = TracedStateGraph.PHASE_PROGRESS_MAP

        assert mappings["bull_researcher"] == ("research_team", 45)
        assert mappings["bear_researcher"] == ("research_team", 50)
        assert mappings["research_manager"] == ("research_team", 55)

    def test_phase_progress_map_trading_team(self):
        """验证交易团队映射"""
        mappings = TracedStateGraph.PHASE_PROGRESS_MAP

        assert mappings["trader"] == ("trading_team", 75)

    def test_phase_progress_map_risk_team(self):
        """验证风控团队映射"""
        mappings = TracedStateGraph.PHASE_PROGRESS_MAP

        assert mappings["risky_analyst"] == ("risk_team", 92)
        assert mappings["neutral_analyst"] == ("risk_team", 95)
        assert mappings["safe_analyst"] == ("risk_team", 98)
        assert mappings["risk_judge"] == ("risk_team", 100)


class TestTracedStateGraphInit:
    """TracedStateGraph 初始化测试"""

    def test_init_with_graph_and_propagator(self):
        """测试使用 graph 和 propagator 初始化"""
        mock_graph = Mock()
        mock_propagator = Mock()

        traced = TracedStateGraph(mock_graph, mock_propagator)

        assert traced.graph == mock_graph
        assert traced.propagator == mock_propagator

    def test_from_trading_graph_classmethod(self):
        """测试 from_trading_graph 类方法存在"""
        assert hasattr(TracedStateGraph, "from_trading_graph")
        assert callable(TracedStateGraph.from_trading_graph)


class TestTracedStateGraphHelpers:
    """TracedStateGraph 辅助方法测试"""

    def test_get_phase_progress_known_node(self):
        """测试获取已知节点的阶段和进度"""
        mock_graph = Mock()
        mock_propagator = Mock()
        traced = TracedStateGraph(mock_graph, mock_propagator)

        phase, progress = traced._get_phase_progress("market_analyst")

        assert phase == "analyst_team"
        assert progress == 10

    def test_get_phase_progress_unknown_node(self):
        """测试获取未知节点的阶段和进度（默认值）"""
        mock_graph = Mock()
        mock_propagator = Mock()
        traced = TracedStateGraph(mock_graph, mock_propagator)

        phase, progress = traced._get_phase_progress("unknown_node")

        assert phase == "unknown"
        assert progress == 50


class TestTracedStateGraphInvoke:
    """TracedStateGraph invoke 测试"""

    @pytest.fixture
    def mock_graph(self):
        """创建模拟 graph"""
        graph = Mock()
        # 模拟 stream 返回的 chunk
        graph.stream.return_value = iter([
            {"market_analyst": {"output": "market_result"}},
            {"social_analyst": {"output": "social_result"}},
        ])
        return graph

    @pytest.fixture
    def mock_propagator(self):
        """创建模拟 propagator"""
        propagator = Mock()
        propagator.get_graph_args.return_value = {}
        propagator.create_initial_state.return_value = {"input": "test"}
        return propagator

    @pytest.fixture
    def traced_graph(self, mock_graph, mock_propagator):
        """创建 TracedStateGraph 实例"""
        return TracedStateGraph(mock_graph, mock_propagator)

    def test_invoke_returns_final_state(self, traced_graph, mock_graph):
        """测试 invoke 返回最终状态"""
        initial_state = {"input": "test"}
        result = traced_graph.invoke(initial_state)

        # 应该返回最后一个 chunk
        assert "social_analyst" in result
        assert result["social_analyst"]["output"] == "social_result"

    def test_invoke_calls_graph_stream(self, traced_graph, mock_graph):
        """测试 invoke 调用 graph.stream"""
        initial_state = {"input": "test"}
        traced_graph.invoke(initial_state)

        mock_graph.stream.assert_called_once()

    def test_invoke_with_empty_stream(self):
        """测试空 stream 处理"""
        mock_graph = Mock()
        mock_graph.stream.return_value = iter([])  # 空迭代器

        mock_propagator = Mock()
        mock_propagator.get_graph_args.return_value = {}

        traced = TracedStateGraph(mock_graph, mock_propagator)
        initial_state = {"input": "test"}

        # 应该处理空 stream 并返回空字典
        result = traced.invoke(initial_state)
        assert result == {}


class TestTracedStateGraphExecute:
    """TracedStateGraph execute 测试"""

    @pytest.fixture
    def mock_graph(self):
        """创建模拟 graph"""
        graph = Mock()
        graph.stream.return_value = iter([
            {"market_analyst": {"output": "result"}},
        ])
        return graph

    @pytest.fixture
    def mock_propagator(self):
        """创建模拟 propagator"""
        propagator = Mock()
        propagator.get_graph_args.return_value = {}
        propagator.create_initial_state.return_value = {"input": "test"}
        return propagator

    def test_execute_creates_initial_state(self, mock_graph, mock_propagator):
        """测试 execute 创建初始状态"""
        traced = TracedStateGraph(mock_graph, mock_propagator)

        traced.execute("AAPL", "2024-01-01")

        mock_propagator.create_initial_state.assert_called_once_with("AAPL", "2024-01-01")

    def test_execute_returns_tuple(self, mock_graph, mock_propagator):
        """测试 execute 返回元组 (state, signal)"""
        traced = TracedStateGraph(mock_graph, mock_propagator)

        state, signal = traced.execute("AAPL", "2024-01-01")

        assert isinstance(state, dict)
        # signal 可能是 None（因为 signal_processor 需要 LLM）


class TestTracedStateGraphFromTradingGraph:
    """TracedStateGraph from_trading_graph 测试"""

    def test_from_trading_graph_extracts_components(self):
        """测试 from_trading_graph 提取组件"""
        mock_trading_graph = Mock()
        mock_trading_graph.graph = Mock()
        mock_trading_graph.propagator = Mock()

        traced = TracedStateGraph.from_trading_graph(mock_trading_graph)

        assert traced.graph == mock_trading_graph.graph
        assert traced.propagator == mock_trading_graph.propagator


class TestTracedStateGraphIntegration:
    """TracedStateGraph 集成测试"""

    def test_complete_workflow_simulation(self):
        """测试完整工作流模拟"""
        # 模拟 graph
        mock_graph = Mock()
        mock_graph.stream.return_value = iter([
            {"market_analyst": {"market_report": " bullish "}},
            {"social_analyst": {"sentiment_report": " positive "}},
            {"news_analyst": {"news_report": " neutral "}},
            {"fundamentals_analyst": {"fundamentals_report": " strong "}},
            {"bull_researcher": {"bull_report": " buy "}},
            {"bear_researcher": {"bear_report": " hold "}},
            {"research_manager": {"research_summary": " moderate "}},
            {"trader": {"trader_investment_plan": " 100 shares "}},
            {"risk_judge": {"judge_decision": " approved "}},
        ])

        # 模拟 propagator
        mock_propagator = Mock()
        mock_propagator.get_graph_args.return_value = {}
        mock_propagator.create_initial_state.return_value = {
            "company_name": "AAPL",
            "trade_date": "2024-01-01"
        }

        traced = TracedStateGraph(mock_graph, mock_propagator)

        # 执行
        state, signal = traced.execute("AAPL", "2024-01-01")

        # 验证所有节点都被执行
        assert mock_graph.stream.call_count == 1

        # 验证 propagator 被正确使用
        mock_propagator.create_initial_state.assert_called_once_with("AAPL", "2024-01-01")
