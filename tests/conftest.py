import pytest
import os
from tradingagents.default_config import DEFAULT_CONFIG


@pytest.fixture
def test_config():
    return DEFAULT_CONFIG.copy()


@pytest.fixture
def test_symbol():
    return "AAPL"


@pytest.fixture
def test_date():
    return "2024-01-01"
