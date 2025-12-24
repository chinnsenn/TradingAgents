"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { AnalysisConfig } from "@/components/dashboard/AnalysisConfig";
import { RecentAnalyses } from "@/components/dashboard/RecentAnalyses";

export default function DashboardPage() {
  return (
    <MainLayout>
      {/* 上下布局：配置表单在上，最近分析在下 */}
      <div className="space-y-6">
        {/* 配置表单 */}
        <AnalysisConfig />

        {/* 最近分析 */}
        <RecentAnalyses />
      </div>
    </MainLayout>
  );
}
