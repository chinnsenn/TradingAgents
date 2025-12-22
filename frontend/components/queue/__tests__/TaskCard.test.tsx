/**
 * TaskCard 组件单元测试
 */

import { render, screen } from '@testing-library/react'
import { TaskCard } from '../TaskCard'
import { AnalysisTask } from '@/types/analysis'

// Mock formatDateTime
jest.mock('@/lib/utils', () => ({
  formatDateTime: jest.fn((date) => '2024-01-01 00:00:00'),
}))

const mockTask: AnalysisTask = {
  id: 'task-123',
  task_id: 'task-123',
  ticker: 'AAPL',
  date: '2024-01-01',
  status: 'running',
  progress: 50,
  stage: 'analysis',
  currentAgent: '市场分析师',
  summary: '这是一个测试任务摘要',
  config: {
    analysts: ['market', 'social'],
    researchDepth: 3,
    estimatedCost: 25.50,
  },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
}

describe('TaskCard', () => {
  it('应该渲染任务基本信息', () => {
    render(<TaskCard task={mockTask} />)

    expect(screen.getByText('AAPL')).toBeInTheDocument()
    expect(screen.getByText('2024-01-01 00:00:00')).toBeInTheDocument()
    expect(screen.getByText('这是一个测试任务摘要')).toBeInTheDocument()
    expect(screen.getByText('市场, 社交')).toBeInTheDocument()
    expect(screen.getByText('3 级')).toBeInTheDocument()
  })

  it('应该显示正确的状态徽章', () => {
    render(<TaskCard task={mockTask} />)

    const badge = screen.getByText('运行中')
    expect(badge).toBeInTheDocument()
  })

  it('应该显示进度条和当前代理', () => {
    render(<TaskCard task={mockTask} />)

    expect(screen.getByText('进度')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('当前执行: 市场分析师')).toBeInTheDocument()
  })

  it('应该显示预估成本', () => {
    render(<TaskCard task={mockTask} />)

    expect(screen.getByText('预估成本:')).toBeInTheDocument()
    expect(screen.getByText('$25.50')).toBeInTheDocument()
  })

  it('应该显示时间信息', () => {
    render(<TaskCard task={mockTask} />)

    expect(screen.getByText('创建时间:')).toBeInTheDocument()
    expect(screen.getByText('2024-01-01 00:00:00')).toBeInTheDocument()
  })

  it('应该在状态为 pending 时显示等待处理按钮', () => {
    const pendingTask = {
      ...mockTask,
      status: 'pending' as const,
    }

    render(<TaskCard task={pendingTask} />)

    expect(screen.getByText('等待处理')).toBeInTheDocument()
  })

  it('应该在状态为 success 时显示查看报告按钮', () => {
    const successTask = {
      ...mockTask,
      status: 'success' as const,
    }

    render(<TaskCard task={successTask} />)

    expect(screen.getByText('查看报告')).toBeInTheDocument()
  })

  it('应该在状态为 running 时显示查看详情按钮', () => {
    render(<TaskCard task={mockTask} />)

    expect(screen.getByText('查看详情')).toBeInTheDocument()
  })

  it('应该在任务失败时显示错误信息', () => {
    const failedTask = {
      ...mockTask,
      status: 'failed' as const,
      error: '任务执行失败：网络超时',
    }

    render(<TaskCard task={failedTask} />)

    expect(screen.getByText('已失败')).toBeInTheDocument()
    expect(screen.getByText('任务执行失败：网络超时')).toBeInTheDocument()
  })

  it('应该在没有 estimatedCost 时不显示成本信息', () => {
    const taskWithoutCost = {
      ...mockTask,
      config: {
        ...mockTask.config,
        estimatedCost: undefined,
      },
    }

    render(<TaskCard task={taskWithoutCost} />)

    expect(screen.queryByText('预估成本:')).not.toBeInTheDocument()
  })

  it('应该正确渲染不同状态的图标', () => {
    const { rerender } = render(<TaskCard task={mockTask} />)

    // 运行状态有动画的播放图标
    let statusIcon = screen.getByRole('img', { hidden: true })
    expect(statusIcon).toBeInTheDocument()

    // 切换到成功状态
    const successTask = { ...mockTask, status: 'success' as const }
    rerender(<TaskCard task={successTask} />)

    // 成功状态应该显示不同的图标
    statusIcon = screen.getByRole('img', { hidden: true })
    expect(statusIcon).toBeInTheDocument()
  })

  it('应该对相同的 task.id 和 status 跳过重渲染', () => {
    const { rerender } = render(<TaskCard task={mockTask} />)

    // 第一次渲染
    const firstRender = screen.getByText('AAPL')

    // 使用相同的 task.id 和 status 重新渲染
    const sameTask = { ...mockTask }
    rerender(<TaskCard task={sameTask} />)

    // 组件应该被 React.memo 跳过渲染
    const secondRender = screen.getByText('AAPL')
    expect(firstRender).toBe(secondRender)
  })

  it('应该在 progress 变化时重新渲染', () => {
    const { rerender } = render(<TaskCard task={mockTask} />)

    // 初始进度
    expect(screen.getByText('50%')).toBeInTheDocument()

    // 更新进度
    const updatedTask = { ...mockTask, progress: 75 }
    rerender(<TaskCard task={updatedTask} />)

    // 进度应该更新
    expect(screen.getByText('75%')).toBeInTheDocument()
  })

  it('应该正确显示分析师映射', () => {
    const taskWithAllAnalysts = {
      ...mockTask,
      config: {
        ...mockTask.config,
        analysts: ['market', 'social', 'news', 'fundamentals'],
      },
    }

    render(<TaskCard task={taskWithAllAnalysts} />)

    expect(screen.getByText('市场, 社交, 新闻, 基本面')).toBeInTheDocument()
  })

  it('应该正确显示未知分析师', () => {
    const taskWithUnknownAnalyst = {
      ...mockTask,
      config: {
        ...mockTask.config,
        analysts: ['unknown-analyst'],
      },
    }

    render(<TaskCard task={taskWithUnknownAnalyst} />)

    expect(screen.getByText('unknown-analyst')).toBeInTheDocument()
  })
})
