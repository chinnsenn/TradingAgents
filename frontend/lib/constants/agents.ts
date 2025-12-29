
/**
 * Agent 阶段和进度配置
 * 对应后端 backend/app/graph/traced_graph.py 中的 PHASE_PROGRESS_MAP
 */
export const AGENT_PHASE_CONFIG = {
    // Analyst Team (0-40)
    "Market Analyst": { phase: "analyst_team", progress: 10 },
    "Social Analyst": { phase: "analyst_team", progress: 15 },
    "News Analyst": { phase: "analyst_team", progress: 20 },
    "Fundamentals Analyst": { phase: "analyst_team", progress: 25 },
    // Researcher Team (40-70)
    "Bull Researcher": { phase: "research_team", progress: 45 },
    "Bear Researcher": { phase: "research_team", progress: 50 },
    "Research Manager": { phase: "research_team", progress: 55 },
    // Trading Team (70-90)
    "Trader": { phase: "trading_team", progress: 75 },
    // Risk Team (90-100)
    "Risky Analyst": { phase: "risk_team", progress: 92 },
    "Neutral Analyst": { phase: "risk_team", progress: 95 },
    "Safe Analyst": { phase: "risk_team", progress: 98 },
    "Risk Judge": { phase: "risk_team", progress: 100 },
} as const;

/**
 * 所有 Agent 名称列表（按执行顺序）
 */
export const ALL_AGENTS = Object.keys(AGENT_PHASE_CONFIG) as Array<keyof typeof AGENT_PHASE_CONFIG>;

/**
 * Agent 总数
 */
export const TOTAL_AGENTS_COUNT = ALL_AGENTS.length;
