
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
 * Agent 名称映射表
 * 将后端 snake_case 名称映射到前端显示名称
 */
export const AGENT_NAME_MAP: Record<string, string> = {
  market_analyst: "Market Analyst",
  social_analyst: "Social Analyst",
  news_analyst: "News Analyst",
  fundamentals_analyst: "Fundamentals Analyst",
  bull_researcher: "Bull Researcher",
  bear_researcher: "Bear Researcher",
  research_manager: "Research Manager",
  trader: "Trader",
  risky_analyst: "Risky Analyst",
  neutral_analyst: "Neutral Analyst",
  safe_analyst: "Safe Analyst",
  risk_judge: "Risk Judge",
} as const;

/**
 * 标准化 Agent 名称
 * 将后端各种格式的名称统一转换为前端显示名称
 */
export function normalizeAgentName(name: string): string {
  // 1. 精确匹配
  if (AGENT_NAME_MAP[name]) {
    return AGENT_NAME_MAP[name];
  }

  // 2. 大小写不敏感匹配
  const lowerName = name.toLowerCase();
  for (const [key, value] of Object.entries(AGENT_NAME_MAP)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }

  // 3. 下划线转空格匹配
  const spacedName = name.replace(/_/g, " ");
  if (AGENT_NAME_MAP[spacedName]) {
    return AGENT_NAME_MAP[spacedName];
  }

  // 4. 尝试反向查找 (Value -> Value)
  const existingValue = Object.values(AGENT_NAME_MAP).find(v => v === name);
  if (existingValue) return existingValue;

  // 5. 降级：返回原始名称
  return name;
}

/**
 * 所有 Agent 名称列表（按执行顺序）
 */
export const ALL_AGENTS = Object.keys(AGENT_PHASE_CONFIG) as Array<keyof typeof AGENT_PHASE_CONFIG>;

/**
 * Agent 总数
 */
export const TOTAL_AGENTS_COUNT = ALL_AGENTS.length;
