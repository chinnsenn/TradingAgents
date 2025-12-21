'use client'

import { useState, useMemo } from 'react'
import { Metadata } from 'next'
import { HistoryFilters } from '@/components/history/HistoryFilters'
import { HistoryCard } from '@/components/history/HistoryCard'
import { mockHistoryRecords, getHistoryStats } from '@/lib/mock/history'


export default function HistoryPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failed'>('all')

  // 获取统计信息
  const stats = getHistoryStats()

  // 筛选和搜索记录
  const filteredRecords = useMemo(() => {
    let records = mockHistoryRecords

    // 按状态筛选
    if (statusFilter !== 'all') {
      records = records.filter(record => record.status === statusFilter)
    }

    // 按搜索关键词筛选
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      records = records.filter(record => {
        return (
          record.ticker.toLowerCase().includes(query) ||
          record.summary.toLowerCase().includes(query) ||
          record.analysts.some(a => a.toLowerCase().includes(query)) ||
          record.task_id.toLowerCase().includes(query)
        )
      })
    }

    // 按创建时间排序（最新的在前）
    return records.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  }, [searchQuery, statusFilter])

  const handleSearch = (query: string) => {
    setSearchQuery(query)
  }

  const handleStatusFilter = (status: 'all' | 'success' | 'failed') => {
    setStatusFilter(status)
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* 页面标题 */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold gradient-text">历史记录</h1>
        <p className="text-white/70">
          查看所有分析任务的历史记录、结果和详细报告
        </p>
      </div>

      {/* 筛选器 */}
      <HistoryFilters
        onSearch={handleSearch}
        onStatusFilter={handleStatusFilter}
        currentStatus={statusFilter}
        stats={stats}
      />

      {/* 记录列表 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">
            记录列表
            <span className="ml-2 text-sm text-white/60">
              ({filteredRecords.length} 条记录)
            </span>
          </h2>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="text-white/40 text-lg mb-2">暂无记录</div>
            <p className="text-white/60">
              {searchQuery
                ? '没有找到符合搜索条件的记录'
                : '当前没有符合筛选条件的记录'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredRecords.map((record) => (
              <HistoryCard key={record.task_id} record={record} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
