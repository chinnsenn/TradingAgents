'use client'

import { MainLayout } from '@/components/layout/MainLayout'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Save } from 'lucide-react'
import { LLMSection } from './sections/LLMSection'
import { CostSection } from './sections/CostSection'
import { NotificationSection } from './sections/NotificationSection'
import { DataSourceSection } from './sections/DataSourceSection'
import { SystemSection } from './sections/SystemSection'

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

  const handleChange = (key: string, value: unknown) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <MainLayout>
      <div className="space-y-8 max-w-4xl mx-auto">
        {/* 页面标题 */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold gradient-text">系统设置</h1>
          <p className="text-muted-foreground">
            配置系统参数和首选项以优化您的使用体验
          </p>
        </div>

        {/* LLM 配置区块 */}
        <LLMSection
          defaultLLMProvider={settings.defaultLLMProvider}
          defaultModel={settings.defaultModel}
          apiKey={settings.apiKey}
          onChange={handleChange}
        />

        {/* 成本控制区块 */}
        <CostSection
          maxCostPerAnalysis={settings.maxCostPerAnalysis}
          monthlyBudgetLimit={settings.monthlyBudgetLimit}
          enableCostAlerts={settings.enableCostAlerts}
          onChange={handleChange}
        />

        {/* 通知设置区块 */}
        <NotificationSection
          emailNotifications={settings.emailNotifications}
          pushNotifications={settings.pushNotifications}
          analysisCompletionAlerts={settings.analysisCompletionAlerts}
          onChange={handleChange}
        />

        {/* 数据源设置区块 */}
        <DataSourceSection
          dataSourcePriority={settings.dataSourcePriority}
          enableBackup={settings.enableBackup}
          onChange={handleChange}
        />

        {/* 系统设置区块 */}
        <SystemSection
          autoSave={settings.autoSave}
          debugMode={settings.debugMode}
          logLevel={settings.logLevel}
          onChange={handleChange}
        />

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
