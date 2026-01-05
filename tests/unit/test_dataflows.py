import pytest
from unittest.mock import Mock, patch
from tradingagents.dataflows.config import get_config, set_config, initialize_config


class TestDataflowsConfig:
    def test_get_config_returns_dict(self):
        config = get_config()

        assert isinstance(config, dict)
        assert "data_vendors" in config

    def test_set_config_updates_values(self):
        initialize_config()
        original = get_config()

        test_config = {"test_key": "test_value"}
        set_config(test_config)

        updated = get_config()
        assert "test_key" in updated
        assert updated["test_key"] == "test_value"

    def test_config_has_required_keys(self):
        config = get_config()

        required_keys = [
            "data_vendors",
            "deep_think_llm",
            "quick_think_llm",
            "max_debate_rounds",
        ]

        for key in required_keys:
            assert key in config, f"Missing required key: {key}"


@pytest.mark.skipif(True, reason="Integration test - requires API keys and network")
class TestDataflowsIntegration:
    @pytest.mark.slow
    def test_yfinance_data_fetch(self):
        from tradingagents.dataflows.y_finance import get_YFin_data_online

        result = get_YFin_data_online("AAPL", "2024-01-01", "2024-01-31")

        assert result is not None
