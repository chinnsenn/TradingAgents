import { AnalysisTask, AnalysisStatus } from '@/types/analysis'

/**
 * 生成模拟队列任务数据
 */
export const mockQueueTasks: AnalysisTask[] = [
  {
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
      analysts: ['market', 'news'],
      researchDepth: 3,
      llmProvider: 'OpenAI',
      estimatedCost: 15.50,
    },
    summary: '正在进行苹果公司股票分析...',
  },
  {
    id: 'task-002',
    ticker: 'MSFT',
    date: '2025-12-21',
    status: 'running',
    stage: 'trading_team',
    progress: 45,
    currentAgent: '交易团队',
    createdAt: '2025-12-21T09:30:00Z',
    startedAt: '2025-12-21T09:35:00Z',
    config: {
      ticker: 'MSFT',
      date: '2025-12-21',
      analysts: ['market', 'social', 'fundamentals'],
      researchDepth: 4,
      llmProvider: 'Anthropic',
      estimatedCost: 22.30,
    },
    summary: '正在生成交易策略...',
  },
  {
    id: 'task-003',
    ticker: 'GOOGL',
    date: '2025-12-20',
    status: 'pending',
    progress: 0,
    createdAt: '2025-12-21T11:00:00Z',
    config: {
      ticker: 'GOOGL',
      date: '2025-12-20',
      analysts: ['market', 'news', 'fundamentals'],
      researchDepth: 3,
      llmProvider: 'OpenAI',
      estimatedCost: 18.75,
    },
    summary: '等待处理中...',
  },
  {
    id: 'task-004',
    ticker: 'TSLA',
    date: '2025-12-21',
    status: 'pending',
    progress: 0,
    createdAt: '2025-12-21T11:15:00Z',
    config: {
      ticker: 'TSLA',
      date: '2025-12-21',
      analysts: ['market', 'social', 'news'],
      researchDepth: 5,
      llmProvider: 'Anthropic',
      estimatedCost: 28.90,
    },
    summary: '等待处理中...',
  },
  {
    id: 'task-005',
    ticker: 'NVDA',
    date: '2025-12-20',
    status: 'success',
    stage: 'portfolio_management',
    progress: 100,
    createdAt: '2025-12-20T14:00:00Z',
    startedAt: '2025-12-20T14:05:00Z',
    completedAt: '2025-12-20T15:30:00Z',
    config: {
      ticker: 'NVDA',
      date: '2025-12-20',
      analysts: ['market', 'social', 'news', 'fundamentals'],
      researchDepth: 4,
      llmProvider: 'OpenAI',
      estimatedCost: 25.60,
    },
    summary: '分析完成，投资建议已生成',
  },
  {
    id: 'task-006',
    ticker: 'AMZN',
    date: '2025-12-19',
    status: 'failed',
    stage: 'research_team',
    progress: 25,
    currentAgent: '新闻分析师',
    createdAt: '2025-12-19T10:00:00Z',
    startedAt: '2025-12-19T10:05:00Z',
    config: {
      ticker: 'AMZN',
      date: '2025-12-19',
      analysts: ['market', 'news'],
      researchDepth: 3,
      llmProvider: 'OpenAI',
      estimatedCost: 16.80,
    },
    summary: '分析失败：数据源连接超时',
    error: '无法连接到新闻数据源，请检查网络连接',
  },
]

/**
 * 获取队列任务统计信息
 */
export const getQueueStats = () => {
  const stats = {
    total: mockQueueTasks.length,
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
  }

  mockQueueTasks.forEach((task) => {
    switch (task.status) {
      case 'pending':
        stats.pending++
        break
      case 'running':
        stats.running++
        break
      case 'success':
        stats.completed++
        break
      case 'failed':
        stats.failed++
        break
      default:
        break
    }
  })

  return stats
}

/**
 * 根据状态筛选任务
 */
export const getTasksByStatus = (status: AnalysisStatus) => {
  return mockQueueTasks.filter((task) => task.status === status)
}

/**
 * 获取任务历史记录
 */
export const getTaskHistory = () => {
  return mockQueueTasks
    .filter((task) => task.status === 'success' || task.status === 'failed')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}
