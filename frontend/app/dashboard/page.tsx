'use client'

import { MainLayout } from '@/components/layout/MainLayout'
import { PageTitle } from '@/components/dashboard/PageTitle'
import { AnalysisConfig } from '@/components/dashboard/AnalysisConfig'
import { RecentAnalyses } from '@/components/dashboard/RecentAnalyses'

export default function DashboardPage() {
  return (
    <MainLayout>
      <div className="space-y-8">
        {/* 页面标题区域 */}
        <PageTitle />

        {/* 分析配置区域 */}
        <AnalysisConfig />

        {/* 最近分析记录区域 */}
        <RecentAnalyses />
      </div>
    </MainLayout>
  )
}
