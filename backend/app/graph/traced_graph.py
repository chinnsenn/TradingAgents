from typing import Any, Dict, Optional
from langgraph.graph import StateGraph

from tradingagents.graph.propagation import Propagator
from tradingagents.graph.trading_graph import TradingAgentsGraph

from app.events.emitter import emitter


class TracedStateGraph:
    """带事件追踪的 StateGraph 包装器"""

    # 节点名称到阶段/进度的映射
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

    def __init__(self, graph: StateGraph, propagator: Propagator):
        """
        初始化 TracedStateGraph

        Args:
            graph: StateGraph 实例
            propagator: Propagator 实例
        """
        self.graph = graph
        self.propagator = propagator

    @classmethod
    def from_trading_graph(cls, trading_graph: TradingAgentsGraph) -> "TracedStateGraph":
        """
        从 TradingAgentsGraph 创建 TracedStateGraph

        Args:
            trading_graph: TradingAgentsGraph 实例

        Returns:
            TracedStateGraph 实例
        """
        return cls(trading_graph.graph, trading_graph.propagator)

    def _get_phase_progress(self, node_name: str) -> tuple:
        """获取节点的阶段和进度"""
        return self.PHASE_PROGRESS_MAP.get(node_name, ("unknown", 50))

    def invoke(self, state: Dict[str, Any], **kwargs) -> Dict[str, Any]:
        """
        执行 Graph 并发射事件

        使用 stream 模式逐节点追踪进度
        """
        # 发射图开始事件
        emitter.graph_start("initializing", 5, {"input_keys": list(state.keys())})

        # 使用 stream 模式逐节点执行并追踪
        init_agent_state = state
        args = self.propagator.get_graph_args()

        last_chunk = None
        for chunk in self.graph.stream(init_agent_state, **args):
            last_chunk = chunk
            # 遍历 chunk 中的所有节点
            for node_name, output in chunk.items():
                if output is None:
                    continue
                # 发射节点开始事件
                phase, progress = self._get_phase_progress(node_name)
                emitter.node_start(node_name, {"phase": phase, "progress": progress})
                # 处理 output 可能是 dict 或 list 的情况
                if isinstance(output, dict):
                    result_keys = list(output.keys())
                elif isinstance(output, list):
                    result_keys = {"length": len(output), "type": "list"}
                else:
                    result_keys = {"type": type(output).__name__}
                emitter.node_end(node_name, {"result_keys": result_keys})

        if last_chunk is None:
            # 如果没有执行任何节点
            emitter.error("No nodes executed", phase="unknown")
            return state

        final_state = last_chunk

        # 发射图结束事件
        emitter.graph_end("complete", 100, {"output_keys": list(final_state.keys())})

        return final_state

    def execute(self, company_name: str, trade_date: str) -> tuple:
        """
        便捷方法：创建状态并执行

        Args:
            company_name: 股票代码
            trade_date: 交易日期

        Returns:
            (final_state, signal) 元组
        """
        # 创建初始状态
        init_agent_state = self.propagator.create_initial_state(company_name, trade_date)

        # 执行图
        final_state = self.invoke(init_agent_state)

        # 处理信号 - 从 final_trade_decision 中获取信号
        signal = final_state.get("final_trade_decision")

        return final_state, signal
