from langchain_core.tools import tool
from typing import Annotated
from tradingagents.dataflows.interface import route_to_vendor

# 指标名称映射（LLM 可能使用不存在的名称）
INDICATOR_NAME_MAP = {
    "macd_signal": "macds",
    "macd_signal_line": "macds",
    "macd_histogram": "macdh",
}

@tool
def get_indicators(
    symbol: Annotated[str, "ticker symbol of the company"],
    indicator: Annotated[str, "technical indicator to get the analysis and report of"],
    curr_date: Annotated[str, "The current trading date you are trading on, YYYY-mm-dd"],
    look_back_days: Annotated[int, "how many days to look back"] = 30,
) -> str:
    """
    Retrieve technical indicators for a given ticker symbol.
    Uses the configured technical_indicators vendor.
    Args:
        symbol (str): Ticker symbol of the company, e.g. AAPL, TSM
        indicator (str): Technical indicator to get the analysis and report of
        curr_date (str): The current trading date you are trading on, YYYY-mm-dd
        look_back_days (int): How many days to look back, default is 30
    Returns:
        str: A formatted dataframe containing the technical indicators for the specified ticker symbol and indicator.
    """
    # 映射不存在的指标名称
    mapped_indicator = INDICATOR_NAME_MAP.get(indicator, indicator)
    return route_to_vendor("get_indicators", symbol, mapped_indicator, curr_date, look_back_days)
