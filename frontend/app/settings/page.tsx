'use client'

import { MainLayout } from '@/components/layout/MainLayout'
import { useState } from 'react'
import { Metadata } from 'next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Settings as SettingsIcon,
  Save,
  Key,
  DollarSign,
  Bell,
  Shield,
  Database,
} from 'lucide-react'


export default function SettingsPage() {
  const [settings, setSettings] = useState({
    // LLM 配置
    defaultLLMProvider: 'openai',
    defaultModel: 'gpt-4',
    apiKey: 'sk-***************************',

    // 成本控制
    maxCostPerAnalysis: 50,
    monthlyBudgetLimit: 1000,
    enableCostAlerts: true,

    // 通知设置
    emailNotifications: true,
    pushNotifications: false,
    analysisCompletionAlerts: true,

    // 数据源
    dataSourcePriority: 'realtime',
    enableBackup: true,

    // 系统设置
    autoSave: true,
    debugMode: false,
    logLevel: 'info',
  })

  const handleSave = () => {
    // 这里应该调用 API 保存设置
    console.log('保存设置:', settings)
    alert('设置已保存！')
  }

  const handleChange = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <MainLayout>
      <div className="space-y-8 max-w-4xl">
      {/* 页面标题 */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold gradient-text">系统设置</h1>
        <p className="text-white/70">
          配置系统参数和首选项以优化您的使用体验
        </p>
      </div>

      {/* LLM 配置 */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Key className="h-5 w-5 text-blue-400" />
            <CardTitle>LLM 提供商配置</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="llm-provider">默认 LLM 提供商</Label>
            <Select
              value={settings.defaultLLMProvider}
              onValueChange={(value) => handleChange('defaultLLMProvider', value)}
            >
              <SelectTrigger className="glass-input">
                <SelectValue placeholder="选择提供商" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai">OpenAI (GPT-4)</SelectItem>
                <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                <SelectItem value="cohere">Cohere</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="llm-model">默认模型</Label>
            <Select
              value={settings.defaultModel}
              onValueChange={(value) => handleChange('defaultModel', value)}
            >
              <SelectTrigger className="glass-input">
                <SelectValue placeholder="选择模型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gpt-4">GPT-4</SelectItem>
                <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                <SelectItem value="claude-3">Claude 3</SelectItem>
                <SelectItem value="claude-3-opus">Claude 3 Opus</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-key">API 密钥</Label>
            <div className="flex space-x-2">
              <Input
                id="api-key"
                type="password"
                value={settings.apiKey}
                onChange={(e) => handleChange('apiKey', e.target.value)}
                className="glass-input font-mono"
              />
              <Button variant="outline" className="glass-button">
                测试连接
              </Button>
            </div>
            <p className="text-xs text-white/60">
              您的 API 密钥经过加密存储，仅用于调用 LLM 服务
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 成本控制 */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5 text-green-400" />
            <CardTitle>成本控制</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label>单次分析最大成本 ($)</Label>
            <div className="px-3">
              <Slider
                value={[settings.maxCostPerAnalysis]}
                onValueChange={([value]) => handleChange('maxCostPerAnalysis', value)}
                max={200}
                step={5}
                className="w-full"
              />
            </div>
            <div className="flex justify-between text-sm text-white/60">
              <span>$5</span>
              <Badge variant="secondary" className="bg-white/10">
                ${settings.maxCostPerAnalysis}
              </Badge>
              <span>$200</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="monthly-budget">月度预算限制 ($)</Label>
            <Input
              id="monthly-budget"
              type="number"
              value={settings.monthlyBudgetLimit}
              onChange={(e) => handleChange('monthlyBudgetLimit', parseInt(e.target.value))}
              className="glass-input"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>启用成本预警</Label>
              <p className="text-xs text-white/60">
                当接近预算限制时发送通知
              </p>
            </div>
            <Switch
              checked={settings.enableCostAlerts}
              onCheckedChange={(checked) => handleChange('enableCostAlerts', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* 通知设置 */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Bell className="h-5 w-5 text-yellow-400" />
            <CardTitle>通知设置</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>邮件通知</Label>
              <p className="text-xs text-white/60">
                接收分析完成和系统状态邮件
              </p>
            </div>
            <Switch
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => handleChange('emailNotifications', checked)}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>推送通知</Label>
              <p className="text-xs text-white/60">
                在浏览器中接收推送通知
              </p>
            </div>
            <Switch
              checked={settings.pushNotifications}
              onCheckedChange={(checked) => handleChange('pushNotifications', checked)}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>分析完成提醒</Label>
              <p className="text-xs text-white/60">
                任务完成后立即通知
              </p>
            </div>
            <Switch
              checked={settings.analysisCompletionAlerts}
              onCheckedChange={(checked) =>
                handleChange('analysisCompletionAlerts', checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* 数据源设置 */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Database className="h-5 w-5 text-purple-400" />
            <CardTitle>数据源设置</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="data-source">数据源优先级</Label>
            <Select
              value={settings.dataSourcePriority}
              onValueChange={(value) => handleChange('dataSourcePriority', value)}
            >
              <SelectTrigger className="glass-input">
                <SelectValue placeholder="选择数据源" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="realtime">实时数据</SelectItem>
                <SelectItem value="delayed">延迟数据（15分钟）</SelectItem>
                <SelectItem value="historical">历史数据</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>启用数据备份</Label>
              <p className="text-xs text-white/60">
                自动备份重要数据到云存储
              </p>
            </div>
            <Switch
              checked={settings.enableBackup}
              onCheckedChange={(checked) => handleChange('enableBackup', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* 系统设置 */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5 text-red-400" />
            <CardTitle>系统设置</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>自动保存</Label>
              <p className="text-xs text-white/60">
                自动保存分析进度和结果
              </p>
            </div>
            <Switch
              checked={settings.autoSave}
              onCheckedChange={(checked) => handleChange('autoSave', checked)}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>调试模式</Label>
              <p className="text-xs text-white/60">
                启用详细日志记录（仅开发环境）
              </p>
            </div>
            <Switch
              checked={settings.debugMode}
              onCheckedChange={(checked) => handleChange('debugMode', checked)}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="space-y-2">
            <Label htmlFor="log-level">日志级别</Label>
            <Select
              value={settings.logLevel}
              onValueChange={(value) => handleChange('logLevel', value)}
            >
              <SelectTrigger className="glass-input">
                <SelectValue placeholder="选择日志级别" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="debug">Debug</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* 保存按钮 */}
      <div className="flex justify-end space-x-4">
        <Button variant="outline" className="glass-button">
          取消
        </Button>
        <Button onClick={handleSave} className="glass-button">
          <Save className="h-4 w-4 mr-2" />
          保存设置
        </Button>
      </div>
      </div>
    </MainLayout>
  )
}
