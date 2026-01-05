import pytest
from unittest.mock import Mock, patch
from tradingagents.graph.trading_graph import TradingAgentsGraph
from tradingagents.default_config import DEFAULT_CONFIG


class TestTradingGraphBasic:
    def test_graph_initialization(self):
        config = DEFAULT_CONFIG.copy()
        config["deep_think_llm"] = "gpt-4o-mini"
        config["quick_think_llm"] = "gpt-4o-mini"

        graph = TradingAgentsGraph(debug=True, config=config)

        assert graph is not None
        assert graph.config == config

    def test_config_validation(self):
        config = DEFAULT_CONFIG.copy()

        required_keys = [
            "deep_think_llm",
            "quick_think_llm",
            "data_vendors",
            "max_debate_rounds",
        ]

        for key in required_keys:
            assert key in config, f"Missing required config key: {key}"


@pytest.mark.skipif(
    True, reason="Integration test - requires API keys and external services"
)
class TestTradingGraphIntegration:
    @pytest.mark.slow
    def test_propagate_basic_flow(self):
        config = DEFAULT_CONFIG.copy()
        config["deep_think_llm"] = "gpt-4o-mini"
        config["quick_think_llm"] = "gpt-4o-mini"

        graph = TradingAgentsGraph(debug=True, config=config)
        state, decision = graph.propagate("AAPL", "2024-01-01")

        assert decision is not None
        assert "action" in decision
        assert decision["action"] in ["BUY", "SELL", "HOLD"]
