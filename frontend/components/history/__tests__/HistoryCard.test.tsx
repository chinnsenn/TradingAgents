/**
 * HistoryCard 组件单元测试
 */

import { render, screen, fireEvent } from '@testing-library/react'
import { HistoryCard } from '../HistoryCard'
import { HistoryRecord } from '@/types/analysis'

// Mock formatDateTime
jest.mock('@/lib/utils', () => ({
  formatDateTime: jest.fn((date) => '2024-01-01 00:00:00'),
}))

const mockRecord: HistoryRecord = {
  id: 'history-123',
  task_id: 'task-123',
  ticker: 'AAPL',
  date: '2024-01-01',
  status: 'success',
  summary: '这是一个很长的分析报告摘要，它包含了大量的详细信息和分析结果。由于摘要内容较长，超过了100个字符的限制，因此在默认情况下只会显示前两行。用户可以点击展开按钮来查看完整的摘要内容。',
  analysts: ['market', 'social'],
  research_depth: 3,
  created_at: '2024-01-01T00:00:00Z',
  reports: {
    pdf: '/reports/report.pdf',
    html: '/reports/report.html',
  },
}

describe('HistoryCard', () => {
  it('应该渲染历史记录基本信息', () => {
    render(<HistoryCard record={mockRecord} />)

    expect(screen.getByText('AAPL')).toBeInTheDocument()
    expect(screen.getByText('2024-01-01 00:00:00')).toBeInTheDocument()
    expect(screen.getByText('task-123')).toBeInTheDocument()
    expect(screen.getByText('市场, 社交')).toBeInTheDocument()
    expect(screen.getByText('3 级')).toBeInTheDocument()
  })

  it('应该显示成功的状态徽章', () => {
    render(<HistoryCard record={mockRecord} />)

    expect(screen.getByText('成功')).toBeInTheDocument()
  })

  it('应该显示失败的状态徽章', () => {
    const failedRecord = {
      ...mockRecord,
      status: 'failed' as const,
    }

    render(<HistoryCard record={failedRecord} />)

    expect(screen.getByText('失败')).toBeInTheDocument()
  })

  it('应该默认折叠长摘要', () => {
    render(<HistoryCard record={mockRecord} />)

    // 摘要应该存在但被限制行数
    const summaryElement = screen.getByText(/这是一个很长的分析报告摘要/)
    expect(summaryElement).toHaveClass('line-clamp-2')
  })

  it('应该显示展开按钮当摘要超过100字符时', () => {
    render(<HistoryCard record={mockRecord} />)

    expect(screen.getByText('展开')).toBeInTheDocument()
  })

  it('应该在点击展开按钮后显示完整摘要', () => {
    render(<HistoryCard record={mockRecord} />)

    const expandButton = screen.getByText('展开')
    fireEvent.click(expandButton)

    // 点击后应该显示收起按钮
    expect(screen.getByText('收起')).toBeInTheDocument()
    expect(screen.queryByText('展开')).not.toBeInTheDocument()

    // 摘要不再有 line-clamp-2 限制
    const summaryElement = screen.getByText(/这是一个很长的分析报告摘要/)
    expect(summaryElement).not.toHaveClass('line-clamp-2')
  })

  it('应该在点击收起按钮后折叠摘要', () => {
    render(<HistoryCard record={mockRecord} />)

    // 先展开
    const expandButton = screen.getByText('展开')
    fireEvent.click(expandButton)

    // 再收起
    const collapseButton = screen.getByText('收起')
    fireEvent.click(collapseButton)

    // 应该重新显示展开按钮
    expect(screen.getByText('展开')).toBeInTheDocument()
  })

  it('应该在没有报告时不显示报告部分', () => {
    const recordWithoutReports = {
      ...mockRecord,
      reports: undefined,
    }

    render(<HistoryCard record={recordWithoutReports} />)

    expect(screen.queryByText('已生成分析报告')).not.toBeInTheDocument()
    expect(screen.queryByText('查看')).not.toBeInTheDocument()
  })

  it('应该在有报告时显示报告部分', () => {
    render(<HistoryCard record={mockRecord} />)

    expect(screen.getByText('已生成分析报告')).toBeInTheDocument()
    expect(screen.getByText('查看')).toBeInTheDocument()
  })

  it('应该正确显示分析师映射', () => {
    const recordWithAllAnalysts = {
      ...mockRecord,
      analysts: ['market', 'social', 'news', 'fundamentals'],
    }

    render(<HistoryCard record={recordWithAllAnalysts} />)

    expect(screen.getByText('市场, 社交, 新闻, 基本面')).toBeInTheDocument()
  })

  it('应该正确显示未知分析师', () => {
    const recordWithUnknownAnalyst = {
      ...mockRecord,
      analysts: ['unknown-analyst'],
    }

    render(<HistoryCard record={recordWithUnknownAnalyst} />)

    expect(screen.getByText('unknown-analyst')).toBeInTheDocument()
  })

  it('应该对相同的 record.id 和 status 跳过重渲染', () => {
    const { rerender } = render(<HistoryCard record={mockRecord} />)

    // 第一次渲染
    const firstRender = screen.getByText('AAPL')

    // 使用相同的 record.id 和 status 重新渲染
    const sameRecord = { ...mockRecord }
    rerender(<HistoryCard record={sameRecord} />)

    // 组件应该被 React.memo 跳过渲染
    const secondRender = screen.getByText('AAPL')
    expect(firstRender).toBe(secondRender)
  })

  it('应该在 status 变化时重新渲染', () => {
    const { rerender } = render(<HistoryCard record={mockRecord} />)

    // 初始状态为成功
    expect(screen.getByText('成功')).toBeInTheDocument()

    // 更新状态为失败
    const updatedRecord = { ...mockRecord, status: 'failed' as const }
    rerender(<HistoryCard record={updatedRecord} />)

    // 状态应该更新
    expect(screen.getByText('失败')).toBeInTheDocument()
  })

  it('应该在 summary 变化时重新渲染', () => {
    const { rerender } = render(<HistoryCard record={mockRecord} />)

    // 初始摘要
    const initialSummary = screen.getByText(/这是一个很长的分析报告摘要/)

    // 更新摘要
    const updatedRecord = {
      ...mockRecord,
      summary: '这是新的摘要内容',
    }
    rerender(<HistoryCard record={updatedRecord} />)

    // 摘要应该更新
    expect(screen.getByText('这是新的摘要内容')).toBeInTheDocument()
  })

  it('应该在空 reports 对象时不显示报告', () => {
    const recordWithEmptyReports = {
      ...mockRecord,
      reports: {},
    }

    render(<HistoryCard record={recordWithEmptyReports} />)

    expect(screen.queryByText('已生成分析报告')).not.toBeInTheDocument()
  })

  it('应该正确显示分析日期', () => {
    render(<HistoryCard record={mockRecord} />)

    expect(screen.getByText('分析日期:')).toBeInTheDocument()
    expect(screen.getByText('2024-01-01 00:00:00')).toBeInTheDocument()
  })

  it('应该为短摘要不显示展开按钮', () => {
    const shortRecord = {
      ...mockRecord,
      summary: '短摘要', // 少于100字符
    }

    render(<HistoryCard record={shortRecord} />)

    expect(screen.queryByText('展开')).not.toBeInTheDocument()
    expect(screen.queryByText('收起')).not.toBeInTheDocument()
  })
})
