from typing import Any, Dict, Optional
from langgraph.graph import StateGraph

from tradingagents.graph.propagation import Propagator
from tradingagents.graph.trading_graph import TradingAgentsGraph

from app.events.emitter import emitter


class TracedStateGraph:
    """带事件追踪的 StateGraph 包装器"""

    # 节点名称到阶段/进度的映射（使用 TradingAgentsGraph 中的实际节点名称）
    PHASE_PROGRESS_MAP = {
        # Analyst Team (0-40)
        "Market Analyst": ("analyst_team", 10),
        "Social Analyst": ("analyst_team", 15),
        "News Analyst": ("analyst_team", 20),
        "Fundamentals Analyst": ("analyst_team", 25),
        # Researcher Team (40-70)
        "Bull Researcher": ("research_team", 45),
        "Bear Researcher": ("research_team", 50),
        "Research Manager": ("research_team", 55),
        # Trading Team (70-90)
        "Trader": ("trading_team", 75),
        # Risk Team (90-100)
        "Risky Analyst": ("risk_team", 92),
        "Neutral Analyst": ("risk_team", 95),
        "Safe Analyst": ("risk_team", 98),
        "Risk Judge": ("risk_team", 100),
    }

    # 所有 Agent 名称列表（用于初始化状态，必须与 TradingAgentsGraph 节点名称一致）
    ALL_AGENTS = [
        "Market Analyst", "Social Analyst", "News Analyst", "Fundamentals Analyst",
        "Bull Researcher", "Bear Researcher", "Research Manager",
        "Trader",
        "Risky Analyst", "Neutral Analyst", "Safe Analyst", "Risk Judge",
    ]

    def __init__(self, graph: StateGraph, propagator: Propagator):
        """
        初始化 TracedStateGraph

        Args:
            graph: StateGraph 实例
            propagator: Propagator 实例
        """
        self.graph = graph
        self.propagator = propagator
        # 初始化 Agent 状态追踪
        self._agent_status: Dict[str, str] = {agent: "pending" for agent in self.ALL_AGENTS}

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

    def _update_agent_status(self, node_name: str, status: str) -> Dict[str, str]:
        """更新 Agent 状态并返回当前所有状态"""
        if node_name in self._agent_status:
            self._agent_status[node_name] = status
        return self._agent_status.copy()

    def invoke(self, state: Dict[str, Any], **kwargs) -> Dict[str, Any]:
        """
        执行 Graph 并发射事件

        使用 stream_mode='debug' 逐节点追踪进度
        debug 模式返回 {step, timestamp, type, payload}，其中 payload.name 是节点名称
        """
        # 重置 Agent 状态
        self._agent_status = {agent: "pending" for agent in self.ALL_AGENTS}

        # 发射图开始事件
        emitter.graph_start("initializing", 5, {
            "input_keys": list(state.keys()),
            "agent_status": self._agent_status.copy()
        })

        # 使用 stream_mode='debug' 逐节点执行并追踪
        init_agent_state = state
        args = self.propagator.get_graph_args()
        args['stream_mode'] = ['debug']

        last_chunk = None
        for chunk in self.graph.stream(init_agent_state, **args):
            last_chunk = chunk
            # debug 模式 chunk 格式: {step, timestamp, type, payload}
            # payload 格式: {id, name, input, triggers}
            if not isinstance(chunk, dict):
                continue

            chunk_type = chunk.get('type')
            payload = chunk.get('payload', {})

            if chunk_type == 'task' and isinstance(payload, dict):
                node_name = payload.get('name')
                if not node_name:
                    continue

                # 发射节点开始事件
                phase, progress = self._get_phase_progress(node_name)
                # 更新 Agent 状态为进行中
                agent_status = self._update_agent_status(node_name, "in_progress")
                emitter.node_start(node_name, {
                    "phase": phase,
                    "progress": progress,
                    "agent_status": agent_status
                })

                # 处理完成后状态（这里没有输出，直接标记完成）
                agent_status = self._update_agent_status(node_name, "completed")
                emitter.node_end(node_name, {
                    "result_keys": [],
                    "agent_status": agent_status
                })

        if last_chunk is None:
            # 如果没有执行任何节点
            emitter.error("No nodes executed", phase="unknown")
            return state

        # 发射图结束事件
        emitter.graph_end("complete", 100, {
            "output_keys": [],
            "agent_status": self._agent_status.copy()
        })

        return state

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
