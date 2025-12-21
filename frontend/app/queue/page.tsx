'use client'

import { useState } from 'react'
import { Metadata } from 'next'
import { QueueStats } from '@/components/queue/QueueStats'
import { TaskCard } from '@/components/queue/TaskCard'
import { QueueFilters } from '@/components/queue/QueueFilters'
import { mockQueueTasks, getQueueStats } from '@/lib/mock/queue-tasks'
import { AnalysisStatus } from '@/types/analysis'


export default function QueuePage() {
  // 获取统计信息
  const stats = getQueueStats()

  // 筛选器状态
  const [selectedStatus, setSelectedStatus] = useState<AnalysisStatus | 'all'>('all')

  // 根据状态筛选任务
  const filteredTasks = selectedStatus === 'all'
    ? mockQueueTasks
    : mockQueueTasks.filter(task => task.status === selectedStatus)

  // 按创建时间排序（最新的在前）
  const sortedTasks = [...filteredTasks].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* 页面标题 */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold gradient-text">任务队列</h1>
        <p className="text-white/70">
          实时监控和管理所有分析任务的执行状态
        </p>
      </div>

      {/* 统计卡片 */}
      <QueueStats stats={stats} />

      {/* 筛选器 */}
      <QueueFilters
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        stats={stats}
      />

      {/* 任务列表 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">
            任务列表
            <span className="ml-2 text-sm text-white/60">
              ({sortedTasks.length} 个任务)
            </span>
          </h2>
        </div>

        {sortedTasks.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="text-white/40 text-lg mb-2">暂无任务</div>
            <p className="text-white/60">当前没有符合筛选条件的任务</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sortedTasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
