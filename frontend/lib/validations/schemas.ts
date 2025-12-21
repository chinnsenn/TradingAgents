/**
 * Zod 验证 schemas
 * 用于表单验证和数据校验
 */

import { z } from 'zod'

// ==================== 分析配置验证 ====================

/**
 * 分析师类型枚举
 */
export const analystTypeSchema = z.enum(['market', 'social', 'news', 'fundamentals'])

/**
 * 股票代码验证
 * - 1-5个大写字母
 * - 支持常见格式
 */
export const tickerSchema = z
  .string()
  .min(1, '请输入股票代码')
  .max(5, '股票代码最多5个字符')
  .regex(/^[A-Z]{1,5}$/, '股票代码必须是1-5个大写字母')
  .transform((val) => val.toUpperCase())

/**
 * 分析日期验证
 * - 格式 YYYY-MM-DD
 * - 不能是未来日期
 */
export const analysisDateSchema = z
  .string()
  .min(1, '请选择分析日期')
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式无效')
  .refine((date) => {
    const inputDate = new Date(date)
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    return inputDate <= today
  }, '分析日期不能是未来日期')

/**
 * 研究深度验证
 * - 1-5 的整数
 */
export const researchDepthSchema = z
  .number()
  .int('研究深度必须是整数')
  .min(1, '研究深度最小为1')
  .max(5, '研究深度最大为5')

/**
 * 分析师选择验证
 * - 至少选择一个分析师
 */
export const analystsSchema = z
  .array(analystTypeSchema)
  .min(1, '请至少选择一个分析师')

/**
 * 启动分析表单验证 schema
 */
export const startAnalysisSchema = z.object({
  ticker: tickerSchema,
  date: analysisDateSchema,
  analysts: analystsSchema,
  research_depth: researchDepthSchema,
})

export type StartAnalysisFormData = z.infer<typeof startAnalysisSchema>

// ==================== 设置页面验证 ====================

/**
 * LLM 配置验证
 */
export const llmConfigSchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'google', 'minimax']),
  model: z.string().min(1, '请选择模型'),
  apiKey: z.string().optional(),
})

/**
 * 成本控制配置验证
 */
export const costControlSchema = z.object({
  maxCostPerAnalysis: z
    .number()
    .min(0.01, '单次分析成本最小为 $0.01')
    .max(100, '单次分析成本最大为 $100'),
  monthlyBudget: z
    .number()
    .min(1, '月度预算最小为 $1')
    .max(10000, '月度预算最大为 $10,000'),
  alertThreshold: z
    .number()
    .min(0, '预警阈值不能为负')
    .max(100, '预警阈值不能超过100%'),
})

/**
 * 通知设置验证
 */
export const notificationSchema = z.object({
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  analysisCompleteAlert: z.boolean(),
})

/**
 * 系统设置验证
 */
export const systemSettingsSchema = z.object({
  autoSave: z.boolean(),
  debugMode: z.boolean(),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']),
})

/**
 * 完整设置表单验证
 */
export const settingsSchema = z.object({
  llm: llmConfigSchema,
  costControl: costControlSchema,
  notifications: notificationSchema,
  system: systemSettingsSchema,
})

export type SettingsFormData = z.infer<typeof settingsSchema>

// ==================== 搜索筛选验证 ====================

/**
 * 任务筛选参数验证
 */
export const taskFilterSchema = z.object({
  ticker: z.string().optional(),
  status: z.enum(['', 'pending', 'running', 'success', 'failed', 'cancelled']).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
})

export type TaskFilterFormData = z.infer<typeof taskFilterSchema>
