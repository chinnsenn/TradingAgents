"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { useState, useMemo } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { HistoryFilters } from "@/components/history/HistoryFilters";
import { HistoryCard } from "@/components/history/HistoryCard";
import { Button } from "@/components/ui/button";
import { useHistoryQuery } from "@/hooks/useAnalysis";

export default function HistoryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "success" | "failed"
  >("all");

  // 获取历史记录
  const { data, isLoading, isError, error, refetch, isFetching } =
    useHistoryQuery({
      status: statusFilter === "all" ? undefined : statusFilter,
      limit: 50,
    });

  // 计算统计信息
  const stats = useMemo(() => {
    const records = data?.items || [];
    const totalRecords = records.length;
    const successRecords = records.filter((r) => r.status === "success");
    const avgDepth =
      successRecords.length > 0
        ? successRecords.reduce((sum, r) => sum + r.research_depth, 0) /
          successRecords.length
        : 3;

    return {
      total: data?.pagination?.total || totalRecords,
      success: successRecords.length,
      failed: records.filter((r) => r.status === "failed").length,
      avgResearchDepth: avgDepth,
    };
  }, [data]);

  // 筛选和搜索记录
  const filteredRecords = useMemo(() => {
    let records = data?.items || [];

    // 按搜索关键词筛选
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      records = records.filter((record) => {
        return (
          record.ticker.toLowerCase().includes(query) ||
          record.summary.toLowerCase().includes(query) ||
          record.analysts.some((a) => a.toLowerCase().includes(query)) ||
          record.task_id.toLowerCase().includes(query)
        );
      });
    }

    // 按创建时间排序（最新的在前）
    return records.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [data, searchQuery]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleStatusFilter = (status: "all" | "success" | "failed") => {
    setStatusFilter(status);
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold gradient-text">历史记录</h1>
            <p className="text-muted-foreground">
              查看所有分析任务的历史记录、结果和详细报告
            </p>
          </div>
          <Button
            variant="glass"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span className="ml-2">刷新</span>
          </Button>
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
            <h2 className="text-xl font-semibold text-foreground">
              记录列表
              <span className="ml-2 text-sm text-muted-foreground">
                ({filteredRecords.length} 条记录)
              </span>
            </h2>
          </div>

          {/* 加载状态 */}
          {isLoading ? (
            <div className="glass-card p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-400 mb-4" />
              <p className="text-muted-foreground">加载中...</p>
            </div>
          ) : isError ? (
            <div className="glass-card p-12 text-center bg-red-500/10 border border-red-500/30">
              <div className="text-red-400 text-lg mb-2">加载失败</div>
              <p className="text-muted-foreground mb-4">
                {(error as Error)?.message || "未知错误"}
              </p>
              <Button variant="glass" size="sm" onClick={() => refetch()}>
                重试
              </Button>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <div className="text-muted-foreground/40 text-lg mb-2">
                暂无记录
              </div>
              <p className="text-muted-foreground">
                {searchQuery
                  ? "没有找到符合搜索条件的记录"
                  : "当前没有符合筛选条件的记录"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {filteredRecords.map((record) => (
                <HistoryCard key={record.task_id} record={record} />
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
