'use client'

import { useState } from 'react'
import { Calendar, DollarSign, ArrowRight, Check } from 'lucide-react'
import { GlassCard } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { formatDate } from '@/lib/utils'

// 模拟分析师团队数据
const analystTeams = [
  { id: 'market', name: '市场分析师', description: '技术分析和市场趋势' },
  { id: 'social', name: '社交情绪分析师', description: '社交媒体情绪分析' },
  { id: 'news', name: '新闻分析师', description: '新闻事件影响分析' },
  { id: 'fundamentals', name: '基本面分析师', description: '财务数据分析' },
]

// 模拟 LLM 提供商数据
const llmProviders = [
  { id: 'openai', name: 'OpenAI', models: ['GPT-4o', 'GPT-4o-mini'] },
  { id: 'anthropic', name: 'Anthropic', models: ['Claude-3.5-Sonnet', 'Claude-3-Haiku'] },
  { id: 'google', name: 'Google', models: ['Gemini-2.0-Pro', 'Gemini-2.0-Flash'] },
  { id: 'openrouter', name: 'OpenRouter', models: ['Llama-4-Scout', 'DeepSeek-V3'] },
  { id: 'ollama', name: 'Ollama (本地)', models: ['Llama-3.1', 'Qwen-3'] },
]

export function AnalysisConfig() {
  const [ticker, setTicker] = useState('SPY')
  const [date, setDate] = useState(formatDate(new Date()))
  const [selectedAnalysts, setSelectedAnalysts] = useState<string[]>(['market', 'social', 'news', 'fundamentals'])
  const [researchDepth, setResearchDepth] = useState([3])
  const [selectedProvider, setSelectedProvider] = useState('openai')

  const toggleAnalyst = (analystId: string) => {
    setSelectedAnalysts(prev =>
      prev.includes(analystId)
        ? prev.filter(id => id !== analystId)
        : [...prev, analystId]
    )
  }

  const handleStartAnalysis = () => {
    console.log('开始分析:', {
      ticker,
      date,
      selectedAnalysts,
      researchDepth: researchDepth[0],
      selectedProvider
    })
    // TODO: 实现开始分析逻辑
  }

  return (
    <GlassCard className="max-w-5xl mx-auto p-8">
      <div className="space-y-8">
        {/* 标题 */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-2">分析配置</h2>
          <p className="text-white/60">配置您的股票分析参数，AI将为您提供专业的投资建议</p>
        </div>

        {/* 表单区域 */}
        <div className="space-y-6">
          {/* 第一行：股票代码 + 分析日期 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="ticker" className="text-white">股票代码</Label>
              <div className="relative">
                <Input
                  id="ticker"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  placeholder="如 AAPL"
                  variant="glass"
                  className="text-center text-lg font-mono"
                  maxLength={5}
                />
              </div>
              <p className="text-xs text-white/50">输入股票代码（1-5个字符）</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date" className="text-white flex items-center space-x-2">
                <Calendar className="h-4 w-4" />
                <span>分析日期</span>
              </Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                variant="glass"
                max={formatDate(new Date())}
              />
            </div>
          </div>

          {/* 第二行：分析师团队配置 */}
          <div className="space-y-4">
            <Label className="text-white text-base">分析师团队</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analystTeams.map((analyst) => (
                <div
                  key={analyst.id}
                  className={`relative p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                    selectedAnalysts.includes(analyst.id)
                      ? 'border-blue-500/50 bg-blue-500/10'
                      : 'border-white/20 bg-white/5 hover:bg-white/10'
                  }`}
                  onClick={() => toggleAnalyst(analyst.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      selectedAnalysts.includes(analyst.id)
                        ? 'border-blue-500 bg-blue-500'
                        : 'border-white/30'
                    }`}>
                      {selectedAnalysts.includes(analyst.id) && (
                        <Check className="h-3 w-3 text-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-white font-medium">{analyst.name}</h4>
                      <p className="text-sm text-white/60">{analyst.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 第三行：研究深度 + LLM提供商 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <Label className="text-white">研究深度</Label>
              <div className="space-y-3">
                <Slider
                  value={researchDepth}
                  onValueChange={setResearchDepth}
                  max={5}
                  min={1}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-white/60">
                  <span>1级 (快速)</span>
                  <span className="text-blue-400 font-medium">
                    当前深度：{researchDepth[0]}级
                    {researchDepth[0] === 3 && ' (推荐)'}
                  </span>
                  <span>5级 (深度)</span>
                </div>
                <p className="text-xs text-white/50">
                  深度越高，分析越全面但耗时越长
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-white">LLM 提供商</Label>
              <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择提供商" />
                </SelectTrigger>
                <SelectContent>
                  {llmProviders.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{provider.name}</span>
                        {provider.id === 'ollama' && (
                          <span className="text-xs text-green-400 ml-2">本地</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-white/50">
                选择AI模型提供商
              </p>
            </div>
          </div>
        </div>

        {/* 成本预估 */}
        <div className="glass rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <DollarSign className="h-5 w-5 text-green-400" />
            <div>
              <p className="text-white font-medium">预估成本</p>
              <p className="text-sm text-white/60">基于当前配置</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-green-400">$2.34</p>
            <button className="text-sm text-blue-400 hover:underline">
              查看成本详情
            </button>
          </div>
        </div>

        {/* 开始分析按钮 */}
        <div className="flex justify-center pt-4">
          <Button
            onClick={handleStartAnalysis}
            variant="glass"
            size="xl"
            className="glow-blue relative overflow-hidden group min-w-[200px]"
          >
            <span className="relative z-10 flex items-center space-x-2">
              <span>开始分析</span>
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          </Button>
        </div>
      </div>
    </GlassCard>
  )
}
