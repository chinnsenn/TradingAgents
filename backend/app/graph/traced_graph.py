from typing import Any, Dict, Optional
import time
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

    # Agent 执行超时配置 (秒)
    AGENT_TIMEOUT_MAP = {
        "Market Analyst": 180,  # 3分钟
        "Social Analyst": 180,
        "News Analyst": 180,
        "Fundamentals Analyst": 180,
        "Bull Researcher": 240,  # 4分钟
        "Bear Researcher": 240,
        "Research Manager": 300,  # 5分钟
        "Trader": 240,
        "Risky Analyst": 120,  # 2分钟
        "Neutral Analyst": 120,
        "Safe Analyst": 120,
        "Risk Judge": 180,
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

        使用 stream_mode=['updates', 'debug'] 逐节点追踪进度
        updates 模式返回 {node_name: output} 格式
        debug 模式返回 {step, timestamp, type, payload} 格式
        """
        # 重置 Agent 状态
        self._agent_status = {agent: "pending" for agent in self.ALL_AGENTS}

        # 发射图开始事件
        emitter.graph_start("initializing", 5, {
            "input_keys": list(state.keys()),
            "agent_status": self._agent_status.copy()
        })

        # 使用多模式 stream
        init_agent_state = state
        args = self.propagator.get_graph_args()
        # 同时使用 updates 和 debug 模式
        args['stream_mode'] = ['updates', 'debug']

        # 用于收集最终的 state 更新
        final_state: Dict[str, Any] = state.copy()
        # 记录已完成的节点，防止重复处理
        completed_nodes: set = set()
        # 记录节点开始时间，用于超时检测
        node_start_times: Dict[str, float] = {}


        stream_iter = self.graph.stream(init_agent_state, **args)

        for mode, chunk in stream_iter:
            if mode == 'updates' and isinstance(chunk, dict):
                # updates 模式: {node_name: output}
                for node_name, output in chunk.items():
                    # 将输出合并到 state
                    if isinstance(output, dict):
                        final_state.update(output)
                    elif output is not None:
                        final_state[node_name] = output

                    # 如果节点在监控列表中且未标记完成，发射结束事件
                    if node_name in self.ALL_AGENTS and node_name not in completed_nodes:
                        phase, progress = self._get_phase_progress(node_name)
                        agent_status = self._update_agent_status(node_name, "completed")
                        
                        emitter.node_end(node_name, {
                            "result_keys": list(output.keys()) if isinstance(output, dict) else [],
                            "agent_status": agent_status
                        })
                        emitter.log("info", node_name, f"{node_name} 完成", {
                            "phase": phase,
                            "progress": progress
                        })

                        
                        # 超时检测
                        start_time = node_start_times.get(node_name)
                        if start_time:
                            duration = time.time() - start_time
                            timeout = self.AGENT_TIMEOUT_MAP.get(node_name, 300)
                            if duration > timeout:
                                emitter.log("warning", node_name, f"{node_name} 执行超时: {duration:.1f}s (阈值: {timeout}s)")
                        
                        completed_nodes.add(node_name)


            elif mode == 'debug' and isinstance(chunk, dict):
                # debug 模式: {step, timestamp, type, payload}
                chunk_type = chunk.get('type')
                payload = chunk.get('payload', {})

                if chunk_type == 'task' and isinstance(payload, dict):
                    node_name = payload.get('name')
                    # 发射节点开始事件 (只针对监控列表中的节点)
                    if node_name and node_name in self.ALL_AGENTS:
                        # 检查状态，避免重复发射开始事件(如果需要)
                        if self._agent_status.get(node_name) == "pending":
                            phase, progress = self._get_phase_progress(node_name)
                            agent_status = self._update_agent_status(node_name, "in_progress")
                            
                            emitter.node_start(node_name, {
                                "phase": phase,
                                "progress": progress,
                                "agent_status": agent_status
                            })
                            emitter.log("info", node_name, f"开始执行 {node_name}", {
                                "phase": phase,
                                "progress": progress
                            })

                            
                            # 记录开始时间
                            node_start_times[node_name] = time.time()


        # 如果没有执行任何节点 (可能是缓存命中或空图)
        if not completed_nodes:
             # 注意：这里可能会误报，如果只是没监控到。但在 trace graph 中通常意味着没跑业务逻辑。
             # 可以保持原逻辑或忽略
             pass

        # 发射图结束事件
        emitter.graph_end("complete", 100, {
            "output_keys": list(final_state.keys()),
            "agent_status": self._agent_status.copy()
        })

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
