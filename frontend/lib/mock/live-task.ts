import { AnalysisTask, AnalysisProgress, AnalysisLog } from '@/types/analysis'

/**
 * 模拟实时任务数据
 */
export const mockLiveTask: AnalysisTask = {
  id: 'task-001',
  ticker: 'AAPL',
  date: '2025-12-21',
  status: 'running',
  stage: 'research_team',
  progress: 65,
  currentAgent: '市场分析师',
  createdAt: '2025-12-21T10:00:00Z',
  startedAt: '2025-12-21T10:05:00Z',
  config: {
    ticker: 'AAPL',
    date: '2025-12-21',
    analysts: ['market', 'news', 'fundamentals'],
    researchDepth: 4,
    llmProvider: 'OpenAI',
    estimatedCost: 18.50,
  },
  summary: '正在进行苹果公司股票分析，当前正在分析市场趋势...',
}

/**
 * 模拟进度更新数据
 */
export const mockProgressUpdates: AnalysisProgress[] = [
  {
    taskId: 'task-001',
    stage: 'analyst_team',
    progress: 10,
    currentAgent: '分析师团队',
    agentStatus: '正在初始化分析任务...',
  },
  {
    taskId: 'task-001',
    stage: 'research_team',
    progress: 25,
    currentAgent: '市场分析师',
    agentStatus: '正在获取股票数据...',
  },
  {
    taskId: 'task-001',
    stage: 'research_team',
    progress: 45,
    currentAgent: '新闻分析师',
    agentStatus: '正在分析相关新闻...',
  },
  {
    taskId: 'task-001',
    stage: 'research_team',
    progress: 65,
    currentAgent: '基本面分析师',
    agentStatus: '正在分析财务报表...',
  },
]

/**
 * 模拟实时日志数据
 */
export const mockLiveLogs: AnalysisLog[] = [
  {
    timestamp: '2025-12-21T10:05:15Z',
    level: 'info',
    agent: '系统',
    content: '开始分析任务: AAPL-2025-12-21',
  },
  {
    timestamp: '2025-12-21T10:05:30Z',
    level: 'info',
    agent: '市场分析师',
    content: '正在获取 AAPL 历史价格数据...',
    tool_call: 'get_stock_data',
  },
  {
    timestamp: '2025-12-21T10:05:45Z',
    level: 'info',
    agent: '市场分析师',
    content: '数据获取完成，开始计算技术指标...',
  },
  {
    timestamp: '2025-12-21T10:06:00Z',
    level: 'info',
    agent: '市场分析师',
    content: '技术指标计算完成，RSI: 58.2, MACD: 1.45',
  },
  {
    timestamp: '2025-12-21T10:06:15Z',
    level: 'info',
    agent: '新闻分析师',
    content: '正在搜索相关新闻...',
    tool_call: 'search_news',
  },
  {
    timestamp: '2025-12-21T10:06:30Z',
    level: 'info',
    agent: '新闻分析师',
    content: '找到 23 篇相关新闻，开始情感分析...',
  },
  {
    timestamp: '2025-12-21T10:06:45Z',
    level: 'info',
    agent: '新闻分析师',
    content: '情感分析完成，整体情绪: 积极 (72%)',
  },
  {
    timestamp: '2025-12-21T10:07:00Z',
    level: 'info',
    agent: '基本面分析师',
    content: '正在获取财务报表数据...',
    tool_call: 'get_financial_data',
  },
  {
    timestamp: '2025-12-21T10:07:15Z',
    level: 'info',
    agent: '基本面分析师',
    content: '财务数据分析完成，ROE: 25.3%, 负债率: 32.1%',
  },
  {
    timestamp: '2025-12-21T10:07:30Z',
    level: 'info',
    agent: '系统',
    content: '研究阶段完成，开始生成投资建议...',
  },
  {
    timestamp: '2025-12-21T10:07:45Z',
    level: 'info',
    agent: '交易团队',
    content: '正在生成交易策略...',
  },
  {
    timestamp: '2025-12-21T10:08:00Z',
    level: 'debug',
    agent: '交易团队',
    content: '计算仓位建议: 5-8%',
  },
  {
    timestamp: '2025-12-21T10:08:15Z',
    level: 'info',
    agent: '风险管理',
    content: '正在评估投资风险...',
  },
  {
    timestamp: '2025-12-21T10:08:30Z',
    level: 'info',
    agent: '投资组合管理',
    content: '正在生成最终投资建议...',
  },
]

/**
 * 获取当前阶段信息
 */
export const getCurrentStageInfo = (stage: string) => {
  const stageMap: Record<string, { name: string; description: string }> = {
    analyst_team: {
      name: '分析师团队',
      description: '初始化分析任务和分配分析师',
    },
    research_team: {
      name: '研究团队',
      description: '收集和分析数据',
    },
    trading_team: {
      name: '交易团队',
      description: '生成交易策略和决策',
    },
    risk_management: {
      name: '风险管理',
      description: '评估和管理投资风险',
    },
    portfolio_management: {
      name: '投资组合管理',
      description: '生成最终投资建议',
    },
  }

  return stageMap[stage] || { name: stage, description: '' }
}

/**
 * 格式化日志级别
 */
export const getLogLevelInfo = (level: string) => {
  const levelMap = {
    info: { label: 'INFO', color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
    warning: { label: 'WARN', color: 'text-yellow-400', bgColor: 'bg-yellow-500/10' },
    error: { label: 'ERROR', color: 'text-red-400', bgColor: 'bg-red-500/10' },
    debug: { label: 'DEBUG', color: 'text-gray-400', bgColor: 'bg-gray-500/10' },
  }

  return levelMap[level as keyof typeof levelMap] || levelMap.info
}
