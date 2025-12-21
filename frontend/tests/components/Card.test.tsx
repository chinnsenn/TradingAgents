import { render, screen } from '@/tests/utils/test-utils'
import { Card, GlassCard } from '@/components/ui/card'

describe('Card 组件', () => {
  test('应该渲染基本卡片结构', () => {
    render(
      <Card>
        <div>卡片内容</div>
      </Card>
    )
    const card = screen.getByText('卡片内容')
    expect(card).toBeInTheDocument()
  })

  test('应该渲染卡片标题', () => {
    render(
      <Card>
        <Card.Header>
          <Card.Title>卡片标题</Card.Title>
        </Card.Header>
      </Card>
    )
    const title = screen.getByText('卡片标题')
    expect(title).toBeInTheDocument()
  })

  test('应该渲染卡片描述', () => {
    render(
      <Card>
        <Card.Header>
          <Card.Title>标题</Card.Title>
          <Card.Description>这是描述</Card.Description>
        </Card.Header>
      </Card>
    )
    const description = screen.getByText('这是描述')
    expect(description).toBeInTheDocument()
  })

  test('应该渲染卡片内容', () => {
    render(
      <Card>
        <Card.Content>
          <p>卡片内容段落</p>
        </Card.Content>
      </Card>
    )
    const content = screen.getByText('卡片内容段落')
    expect(content).toBeInTheDocument()
  })

  test('应该渲染卡片底部', () => {
    render(
      <Card>
        <Card.Footer>
          <button>操作按钮</button>
        </Card.Footer>
      </Card>
    )
    const footer = screen.getByRole('button', { name: /操作按钮/i })
    expect(footer).toBeInTheDocument()
  })
})

describe('GlassCard 组件', () => {
  test('应该渲染玻璃卡片', () => {
    render(
      <GlassCard>
        <div>玻璃卡片内容</div>
      </GlassCard>
    )
    const card = screen.getByText('玻璃卡片内容')
    expect(card).toBeInTheDocument()
  })

  test('应该应用玻璃拟态样式', () => {
    render(
      <GlassCard>
        <div>内容</div>
      </GlassCard>
    )
    const card = screen.getByText('内容').closest('.glass-card')
    expect(card).toBeInTheDocument()
  })

  test('应该支持自定义 className', () => {
    render(
      <GlassCard className="custom-class">
        <div>内容</div>
      </GlassCard>
    )
    const card = screen.getByText('内容').closest('.glass-card')
    expect(card).toHaveClass('custom-class')
  })

  test('应该支持点击事件', () => {
    const handleClick = jest.fn()
    render(
      <GlassCard onClick={handleClick}>
        <div>可点击卡片</div>
      </GlassCard>
    )

    const card = screen.getByText('可点击卡片').closest('.glass-card')
    card?.click()

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  test('应该在悬停时应用效果', () => {
    render(
      <GlassCard hoverable>
        <div>悬停卡片</div>
      </GlassCard>
    )
    const card = screen.getByText('悬停卡片').closest('.glass-card')
    expect(card).toHaveClass('hover:-translate-y-1')
  })
})
