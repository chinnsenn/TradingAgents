import { MainLayout } from '@/components/layout/MainLayout'
import { Metadata } from 'next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Github,
  Mail,
  Globe,
  Code,
  Heart,
  Zap,
  Shield,
  Layers,
} from 'lucide-react'

export const metadata: Metadata = {
  title: '关于 - TradingAgents',
  description: '了解 TradingAgents 项目信息和技术架构',
}

const features = [
  {
    icon: Zap,
    title: 'AI 驱动的分析',
    description: '多智能体协作，提供全方位的投资分析',
  },
  {
    icon: Shield,
    title: '风险可控',
    description: '内置风险管理模块，保护您的投资安全',
  },
  {
    icon: Layers,
    title: '模块化设计',
    description: '灵活的配置选项，满足不同投资需求',
  },
]

const techStack = [
  { name: 'Next.js', version: '16.1.0', description: 'React 全栈框架' },
  { name: 'React', version: '19.2.3', description: 'UI 库' },
  { name: 'TypeScript', version: '5.x', description: '类型系统' },
  { name: 'Tailwind CSS', version: '4.x', description: '原子化 CSS' },
  { name: 'shadcn/ui', version: 'latest', description: '组件库' },
  { name: 'Radix UI', version: 'latest', description: '无样式组件' },
]

const team = [
  {
    name: '开发团队',
    role: 'Frontend & Backend',
    description: '负责系统架构和核心功能开发',
  },
  {
    name: 'AI 研究团队',
    role: 'Machine Learning',
    description: '负责智能体算法和模型优化',
  },
  {
    name: '产品团队',
    role: 'Product Design',
    description: '负责产品设计和用户体验',
  },
]

export default function AboutPage() {
  return (
    <MainLayout>
      <div className="space-y-8 max-w-6xl mx-auto">
      {/* 页面标题 */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold gradient-text">关于 TradingAgents</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          让 AI 为您的投资决策赋能，提供专业、全面的股票分析服务
        </p>
        <div className="flex items-center justify-center space-x-2">
          <Badge variant="info" className="px-3 py-1">
            v1.0.0
          </Badge>
          <Badge variant="secondary" className="px-3 py-1">
            MIT License
          </Badge>
        </div>
      </div>

      {/* 项目介绍 */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-2xl">项目简介</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>
            TradingAgents 是一个基于人工智能的投资分析平台，旨在为投资者提供专业、全面的股票分析服务。
            通过多智能体协作，我们整合了市场分析、社交情绪分析、新闻分析和基本面分析等多个维度的信息，
            为您提供可靠的投资建议。
          </p>
          <p>
            平台采用现代化的技术架构，提供直观的用户界面和实时监控功能，让投资分析变得更加简单高效。
            无论是专业投资者还是初学者，都能通过我们的平台获得有价值的投资洞察。
          </p>
        </CardContent>
      </Card>

      {/* 核心功能 */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-center">核心功能</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="glass-card hover-card">
              <CardContent className="p-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-blue-500/10">
                  <feature.icon className="h-6 w-6 text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* 技术栈 */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center space-x-2">
            <Code className="h-6 w-6 text-blue-400" />
            <span>技术栈</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {techStack.map((tech, index) => (
              <div
                key={index}
                className="p-4 rounded-lg bg-secondary/50 border border-[var(--glass-border)] hover:bg-[var(--glass-hover)] transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-foreground">{tech.name}</h4>
                  <Badge variant="secondary" className="bg-[var(--glass-bg)] text-xs">
                    {tech.version}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{tech.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 开发团队 */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-2xl">开发团队</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {team.map((member, index) => (
              <div key={index} className="text-center space-y-2">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 mx-auto flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary-foreground">
                    {member.name.charAt(0)}
                  </span>
                </div>
                <h4 className="font-semibold text-foreground">{member.name}</h4>
                <p className="text-sm text-blue-400">{member.role}</p>
                <p className="text-sm text-muted-foreground">{member.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 联系信息 */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-2xl">联系我们</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-foreground">技术支持</h4>
              <p className="text-sm text-muted-foreground">
                如果您在使用过程中遇到问题，或有任何建议，欢迎随时联系我们。
              </p>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" className="glass-button">
                  <Mail className="h-4 w-4 mr-2" />
                  发送邮件
                </Button>
                <Button variant="outline" size="sm" className="glass-button">
                  <Github className="h-4 w-4 mr-2" />
                  GitHub
                </Button>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-semibold text-foreground">官方网站</h4>
              <p className="text-sm text-muted-foreground">
                了解更多产品信息和最新动态，请访问我们的官方网站。
              </p>
              <Button variant="outline" size="sm" className="glass-button">
                <Globe className="h-4 w-4 mr-2" />
                访问网站
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 致谢 */}
      <div className="text-center space-y-4 py-8">
        <p className="text-muted-foreground flex items-center justify-center space-x-2">
          <span>Made with</span>
          <Heart className="h-4 w-4 text-red-400" />
          <span>by TradingAgents Team</span>
        </p>
        <p className="text-sm text-muted-foreground/40">
          © 2025 TradingAgents. All rights reserved.
        </p>
      </div>
      </div>
    </MainLayout>
  )
}
