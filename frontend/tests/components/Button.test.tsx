import { render, screen } from '@/tests/utils/test-utils'
import { Button } from '@/components/ui/button'
import { LucideIcon } from 'lucide-react'

// Mock 图标组件
const MockIcon: LucideIcon = ({ className, ...props }) => (
  <svg className={className} {...props}>
    <circle cx="12" cy="12" r="10" />
  </svg>
)

describe('Button 组件', () => {
  test('应该渲染默认按钮', () => {
    render(<Button>点击我</Button>)
    const button = screen.getByRole('button', { name: /点击我/i })
    expect(button).toBeInTheDocument()
  })

  test('应该应用正确的变体样式', () => {
    const { rerender } = render(<Button variant="default">默认</Button>)
    let button = screen.getByRole('button')
    expect(button).toHaveClass('bg-primary')

    rerender(<Button variant="outline">轮廓</Button>)
    button = screen.getByRole('button')
    expect(button).toHaveClass('border')
  })

  test('应该应用正确的大小样式', () => {
    const { rerender } = render(<Button size="sm">小号</Button>)
    let button = screen.getByRole('button')
    expect(button).toHaveClass('h-9')

    rerender(<Button size="lg">大号</Button>)
    button = screen.getByRole('button')
    expect(button).toHaveClass('h-11')
  })

  test('应该渲染左侧图标', () => {
    render(
      <Button>
        <MockIcon className="mr-2 h-4 w-4" />
        带图标按钮
      </Button>
    )
    const icon = screen.getByRole('img')
    expect(icon).toBeInTheDocument()
  })

  test('应该在加载状态下显示加载图标', () => {
    render(<Button loading>加载中</Button>)
    const loadingIcon = screen.getByTestId('loading-icon')
    expect(loadingIcon).toBeInTheDocument()
  })

  test('应该支持 disabled 状态', () => {
    render(<Button disabled>禁用按钮</Button>)
    const button = screen.getByRole('button', { name: /禁用按钮/i })
    expect(button).toBeDisabled()
  })

  test('应该支持点击事件', () => {
    const handleClick = jest.fn()
    render(<Button onClick={handleClick}>可点击</Button>)

    const button = screen.getByRole('button')
    button.click()

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  test('应该支持玻璃拟态变体', () => {
    render(<Button variant="glass">玻璃按钮</Button>)
    const button = screen.getByRole('button')
    expect(button).toHaveClass('glass-button')
  })

  test('应该支持 glow 效果', () => {
    render(<Button className="glow-blue">发光按钮</Button>)
    const button = screen.getByRole('button')
    expect(button).toHaveClass('glow-blue')
  })
})
