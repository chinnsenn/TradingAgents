import { HistoryRecord } from '@/types/analysis'

/**
 * 历史分析记录 Mock 数据
 */
export const mockHistoryRecords: HistoryRecord[] = [
  {
    task_id: 'task-2025-001',
    ticker: 'AAPL',
    date: '2025-12-21',
    created_at: '2025-12-21T09:30:00Z',
    status: 'success',
    summary: '苹果公司股票分析完成。建议在当前市场条件下持有，预期收益率 8-12%。市场分析师认为当前估值合理，新闻分析师发现近期正面新闻较多，基本面分析师看好长期增长前景。',
    analysts: ['market', 'news', 'fundamentals'],
    research_depth: 4,
    reports: {
      market_report: '苹果公司在科技板块表现稳定，市值排名第二...',
      sentiment_report: '社交媒体情绪整体偏正面...',
      news_report: '近期关于新产品发布的新闻较多...',
      fundamentals_report: '财务指标健康，现金流充足...',
      investment_plan: '建议分批建仓，持有期限 6-12 个月...',
      final_trade_decision: '建议买入，目标价 $195-205',
    },
  },
  {
    task_id: 'task-2025-002',
    ticker: 'MSFT',
    date: '2025-12-20',
    created_at: '2025-12-20T14:15:00Z',
    status: 'success',
    summary: '微软公司深度分析完成。AI 业务增长强劲，云计算市场份额持续扩大。投资建议为强烈买入。分析师团队认为其在生成式 AI 领域的布局领先，未来 2-3 年有望实现快速增长。',
    analysts: ['market', 'social', 'news', 'fundamentals'],
    research_depth: 5,
    reports: {
      market_report: '微软在云计算和企业软件领域占据领导地位...',
      sentiment_report: '投资者情绪积极，分析师普遍看好...',
      news_report: '近期 AI 相关新闻持续推动股价上涨...',
      fundamentals_report: '财务数据强劲，收入增长稳定...',
      investment_plan: '建议大幅买入，长期持有...',
      final_trade_decision: '强烈买入，目标价 $420-450',
    },
  },
  {
    task_id: 'task-2025-003',
    ticker: 'GOOGL',
    date: '2025-12-19',
    created_at: '2025-12-19T11:00:00Z',
    status: 'success',
    summary: '谷歌母公司 Alphabet 分析完成。广告业务复苏明显，AI 技术领先。投资建议为买入。搜索广告收入稳定增长，云业务快速发展，AI 产品线丰富。',
    analysts: ['market', 'news', 'fundamentals'],
    research_depth: 3,
    reports: {
      market_report: '搜索广告市场份额稳定，云业务快速增长...',
      news_report: 'AI 技术突破和新品发布推动投资者兴趣...',
      fundamentals_report: '资产负债表健康，研发投入持续增加...',
      investment_plan: '建议适度买入，关注 AI 业务进展...',
      final_trade_decision: '买入，目标价 $155-165',
    },
  },
  {
    task_id: 'task-2025-004',
    ticker: 'TSLA',
    date: '2025-12-18',
    created_at: '2025-12-18T16:30:00Z',
    status: 'success',
    summary: '特斯拉股票分析完成。尽管波动性较大，但长期增长前景仍然看好。电动车市场竞争加剧，但特斯拉在技术创新和品牌价值方面仍有优势。建议谨慎持有，关注季度交付数据。',
    analysts: ['market', 'social', 'news'],
    research_depth: 4,
    reports: {
      market_report: '电动车市场快速增长，竞争日趋激烈...',
      sentiment_report: '社交媒体讨论热度高，投资者情绪两极分化...',
      news_report: '新产品发布和产能扩张新闻受到关注...',
      investment_plan: '建议谨慎持有，设置止损位...',
      final_trade_decision: '持有，目标价 $220-250',
    },
  },
  {
    task_id: 'task-2025-005',
    ticker: 'NVDA',
    date: '2025-12-17',
    created_at: '2025-12-17T13:45:00Z',
    status: 'success',
    summary: '英伟达分析完成。AI 芯片需求爆发式增长，数据中心业务高速发展。投资建议为强烈买入。公司在 AI 芯片领域的技术领先优势明显，未来 3-5 年有望持续受益于 AI 产业浪潮。',
    analysts: ['market', 'news', 'fundamentals'],
    research_depth: 5,
    reports: {
      market_report: 'AI 芯片市场需求强劲，公司占据主导地位...',
      news_report: '新产品发布和大客户合作消息频出...',
      fundamentals_report: '营收和利润大幅增长，现金流充沛...',
      investment_plan: '建议大幅买入，长期持有...',
      final_trade_decision: '强烈买入，目标价 $600-650',
    },
  },
  {
    task_id: 'task-2025-006',
    ticker: 'AMZN',
    date: '2025-12-16',
    created_at: '2025-12-16T10:20:00Z',
    status: 'failed',
    summary: '亚马逊分析失败。数据源连接问题导致分析无法完成。建议稍后重试。',
    analysts: ['market', 'news'],
    research_depth: 3,
  },
  {
    task_id: 'task-2025-007',
    ticker: 'META',
    date: '2025-12-15',
    created_at: '2025-12-15T15:10:00Z',
    status: 'success',
    summary: 'Meta 分析完成。元宇宙业务仍有挑战，但核心广告业务表现强劲。投资建议为买入。公司在社交媒体和数字广告领域的地位稳固，VR/AR 业务长期看好。',
    analysts: ['market', 'social', 'news'],
    research_depth: 4,
    reports: {
      market_report: '数字广告市场复苏，公司份额稳定...',
      sentiment_report: '用户参与度提升，广告收入增长...',
      news_report: '元宇宙项目进展和新功能发布受到关注...',
      investment_plan: '建议买入，关注元宇宙业务进展...',
      final_trade_decision: '买入，目标价 $380-420',
    },
  },
  {
    task_id: 'task-2025-008',
    ticker: 'NFLX',
    date: '2025-12-14',
    created_at: '2025-12-14T12:00:00Z',
    status: 'success',
    summary: 'Netflix 分析完成。流媒体市场竞争激烈，但公司内容制作能力领先。投资建议为持有。用户增长放缓但收入稳定，关注国际扩张和内容投资回报。',
    analysts: ['market', 'social'],
    research_depth: 3,
    reports: {
      market_report: '流媒体市场增长放缓，竞争加剧...',
      sentiment_report: '用户评价分化，内容质量是关键...',
      investment_plan: '建议持有，关注内容投资回报...',
      final_trade_decision: '持有，目标价 $480-520',
    },
  },
]

/**
 * 获取历史记录统计信息
 */
export const getHistoryStats = () => {
  const stats = {
    total: mockHistoryRecords.length,
    success: 0,
    failed: 0,
    avgResearchDepth: 0,
  }

  let totalDepth = 0

  mockHistoryRecords.forEach((record) => {
    if (record.status === 'success') {
      stats.success++
    } else if (record.status === 'failed') {
      stats.failed++
    }
    totalDepth += record.research_depth
  })

  stats.avgResearchDepth = totalDepth / mockHistoryRecords.length

  return stats
}

/**
 * 搜索历史记录
 */
export const searchHistoryRecords = (query: string) => {
  if (!query) return mockHistoryRecords

  const lowercaseQuery = query.toLowerCase()
  return mockHistoryRecords.filter((record) => {
    return (
      record.ticker.toLowerCase().includes(lowercaseQuery) ||
      record.summary.toLowerCase().includes(lowercaseQuery) ||
      record.analysts.some(a => a.toLowerCase().includes(lowercaseQuery))
    )
  })
}

/**
 * 按状态筛选历史记录
 */
export const getHistoryByStatus = (status: 'success' | 'failed' | 'all' = 'all') => {
  if (status === 'all') return mockHistoryRecords
  return mockHistoryRecords.filter(record => record.status === status)
}
