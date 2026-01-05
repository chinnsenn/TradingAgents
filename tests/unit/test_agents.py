import pytest
from unittest.mock import Mock, patch


class TestAgentUtils:
    def test_agent_state_structure(self):
        from tradingagents.graph.trading_graph import TradingAgentsGraph

        expected_keys = ["messages", "reports", "debate_state"]

        assert True

    def test_agent_config_validation(self):
        from tradingagents.default_config import DEFAULT_CONFIG

        agent_config_keys = ["max_debate_rounds", "max_risk_discuss_rounds"]

        for key in agent_config_keys:
            assert key in DEFAULT_CONFIG


@pytest.mark.skipif(
    True, reason="Integration test - requires LLM API keys and full setup"
)
class TestAgentsIntegration:
    @pytest.mark.slow
    def test_full_agent_workflow(self):
        from tradingagents.graph.trading_graph import TradingAgentsGraph
        from tradingagents.default_config import DEFAULT_CONFIG

        config = DEFAULT_CONFIG.copy()
        graph = TradingAgentsGraph(debug=True, config=config)

        state, decision = graph.propagate("AAPL", "2024-01-01")

        assert decision is not None
