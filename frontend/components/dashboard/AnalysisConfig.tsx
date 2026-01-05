"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calendar,
  DollarSign,
  ArrowRight,
  Check,
  Loader2,
  Bell,
} from "lucide-react";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { useStartAnalysisMutation } from "@/hooks/useAnalysis";
import {
  requestNotificationPermission,
  getNotificationPermission,
  conditionalNotify,
  notifyTaskStart,
} from "@/lib/notifications";
import {
  startAnalysisSchema,
  type StartAnalysisFormData,
} from "@/lib/validations";
import type { AnalystType } from "@/types/analysis";
import {
  ANALYST_TEAMS,
  LLM_PROVIDERS,
  COST_ESTIMATES,
  DEFAULT_CONFIG,
} from "@/config/constants/analysis";
import { ANALYSIS_CONFIG } from "@/config/texts/components";

// 使用配置常量
const analystTeams = ANALYST_TEAMS;
const llmProviders = LLM_PROVIDERS;
const costEstimates = COST_ESTIMATES;

export function AnalysisConfig() {
  const router = useRouter();
  const startMutation = useStartAnalysisMutation();
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermission>("default");
  const [isRequestingNotification, setIsRequestingNotification] =
    useState(false);

  // 检查通知权限
  useEffect(() => {
    setNotificationPermission(getNotificationPermission());
  }, []);

  // 请求通知权限
  const handleRequestNotification = async () => {
    setIsRequestingNotification(true);
    try {
      const permission = await requestNotificationPermission();
      setNotificationPermission(permission);
    } finally {
      setIsRequestingNotification(false);
    }
  };

  // 表单状态
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StartAnalysisFormData>({
    resolver: zodResolver(startAnalysisSchema),
    defaultValues: {
      ticker: DEFAULT_CONFIG.ticker,
      date: formatDate(new Date()),
      analysts: [...DEFAULT_CONFIG.analysts],
      research_depth: DEFAULT_CONFIG.research_depth,
    },
  });

  const selectedAnalysts = watch("analysts");
  const researchDepth = watch("research_depth");
  const [selectedProvider, setSelectedProvider] = useState("openai");

  const toggleAnalyst = (analystId: AnalystType) => {
    const current = selectedAnalysts || [];
    if (current.includes(analystId)) {
      setValue(
        "analysts",
        current.filter((id) => id !== analystId),
      );
    } else {
      setValue("analysts", [...current, analystId]);
    }
  };

  const onSubmit = async (data: StartAnalysisFormData) => {
    try {
      const result = await startMutation.mutateAsync(data);
      // 发送任务开始通知
      conditionalNotify("taskStart", () => {
        notifyTaskStart(result.task_id, data.ticker);
      });
      // 跳转到实时执行视图
      // 这里添加一个小延迟,让用户感知到状态变化
      if ('startViewTransition' in document && typeof (document as Document & { startViewTransition?: (callback: () => void) => void }).startViewTransition === 'function') {
        (document as Document & { startViewTransition: (callback: () => void) => void }).startViewTransition(() => {
          router.push(`/live/${result.task_id}`);
        });
      } else {
        router.push(`/live/${result.task_id}`);
      }
    } catch (error) {
      console.error("启动分析失败:", error);
    }
  };

  const estimatedCost = costEstimates[researchDepth] || 2.34;

  return (
    <GlassCard className="max-w-5xl mx-auto p-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 标题 */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">
            {ANALYSIS_CONFIG.TITLE}
          </h2>
          <p className="text-muted-foreground">{ANALYSIS_CONFIG.DESCRIPTION}</p>
        </div>

        {/* 表单区域 */}
        <div className="space-y-6">
          {/* 第一行：股票代码 + 分析日期 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="ticker" className="text-foreground">
                {ANALYSIS_CONFIG.STOCK_CODE}
              </Label>
              <div className="relative">
                <Input
                  id="ticker"
                  {...register("ticker")}
                  placeholder="如 AAPL"
                  variant="glass"
                  className="text-center text-lg font-mono uppercase"
                  maxLength={5}
                  onChange={(e) =>
                    setValue("ticker", e.target.value.toUpperCase())
                  }
                />
              </div>
              {errors.ticker ? (
                <p className="text-xs text-red-400">{errors.ticker.message}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {ANALYSIS_CONFIG.STOCK_CODE_PLACEHOLDER}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="date"
                className="text-foreground flex items-center space-x-2"
              >
                <Calendar className="h-4 w-4" />
                <span>分析日期</span>
              </Label>
              <Input
                id="date"
                type="date"
                {...register("date")}
                variant="glass"
                max={formatDate(new Date())}
              />
              {errors.date && (
                <p className="text-xs text-red-400">{errors.date.message}</p>
              )}
            </div>
          </div>

          {/* 第二行：分析师团队配置 */}
          <div className="space-y-4">
            <Label className="text-foreground text-base">分析师团队</Label>
            {errors.analysts && (
              <p className="text-xs text-red-400">{errors.analysts.message}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analystTeams.map((analyst) => (
                <div
                  key={analyst.id}
                  className={`relative p-4 rounded-lg border cursor-pointer transition-all duration-200 ${selectedAnalysts?.includes(analyst.id)
                      ? "border-blue-500/50 bg-blue-500/10"
                      : "border-border bg-secondary/50 hover:bg-secondary/80"
                    }`}
                  onClick={() => toggleAnalyst(analyst.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${selectedAnalysts?.includes(analyst.id)
                          ? "border-blue-500 bg-blue-500"
                          : "border-border"
                        }`}
                    >
                      {selectedAnalysts?.includes(analyst.id) && (
                        <Check className="h-3 w-3 text-primary-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-foreground font-medium">
                        {analyst.name}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {analyst.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 第三行：研究深度 + LLM提供商 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <Label className="text-foreground">研究深度</Label>
              <div className="space-y-3">
                <Slider
                  value={[researchDepth]}
                  onValueChange={([val]) => setValue("research_depth", val)}
                  max={5}
                  min={1}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>1级 (快速)</span>
                  <span className="text-blue-400 font-medium">
                    当前深度：{researchDepth}级
                    {researchDepth === 3 && " (推荐)"}
                  </span>
                  <span>5级 (深度)</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  深度越高，分析越全面但耗时越长
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-foreground">LLM 提供商</Label>
              <Select
                value={selectedProvider}
                onValueChange={setSelectedProvider}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择提供商" />
                </SelectTrigger>
                <SelectContent>
                  {llmProviders.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{provider.name}</span>
                        {provider.id === "ollama" && (
                          <span className="text-xs text-green-400 ml-2">
                            本地
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">选择AI模型提供商</p>
            </div>
          </div>
        </div>

        {/* 成本预估和通知设置 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 成本预估 */}
          <div className="glass rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <DollarSign className="h-5 w-5 text-green-400" />
              <div>
                <p className="text-foreground font-medium">预估成本</p>
                <p className="text-sm text-muted-foreground">基于当前配置</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-green-400">
                ${estimatedCost.toFixed(2)}
              </p>
              <button
                type="button"
                className="text-sm text-blue-400 hover:underline"
              >
                查看成本详情
              </button>
            </div>
          </div>

          {/* 通知设置 */}
          <div className="glass rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bell className="h-5 w-5 text-blue-400" />
                <div>
                  <p className="text-foreground font-medium">任务通知</p>
                  <p className="text-sm text-muted-foreground">分析完成提醒</p>
                </div>
              </div>
              {notificationPermission === "granted" ? (
                <Badge
                  variant="success"
                  className="flex items-center space-x-1"
                >
                  <Check className="h-3 w-3" />
                  <span>已启用</span>
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRequestNotification}
                  disabled={isRequestingNotification}
                  className="glass-button"
                >
                  {isRequestingNotification ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "启用通知"
                  )}
                </Button>
              )}
            </div>
            {notificationPermission === "denied" && (
              <p className="text-xs text-amber-400 mt-2">
                通知已被拒绝，请在浏览器设置中手动启用
              </p>
            )}
          </div>
        </div>

        {/* 错误提示 */}
        {startMutation.isError && (
          <div className="glass rounded-lg p-4 bg-red-500/10 border border-red-500/30">
            <p className="text-red-400 text-sm">
              启动分析失败:{" "}
              {(startMutation.error as Error)?.message || "未知错误"}
            </p>
          </div>
        )}

        {/* 开始分析按钮 */}
        <div className="flex justify-center pt-4">
          <Button
            type="submit"
            variant="glass"
            size="xl"
            className="glow-blue relative overflow-hidden group min-w-[200px]"
            disabled={startMutation.isPending}
          >
            <span className="relative z-10 flex items-center space-x-2">
              {startMutation.isPending ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>正在启动...</span>
                </>
              ) : (
                <>
                  <span>开始分析</span>
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
