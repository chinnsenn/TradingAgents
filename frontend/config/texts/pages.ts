/**
 * 页面相关文本
 * 包含各个页面的标题、描述、状态信息等
 */

// ==================== 队列页面 ====================

export const QUEUE_PAGE = {
  TITLE: '任务队列',
  DESCRIPTION: '实时监控和管理所有分析任务的执行状态',
  TASK_LIST: '任务列表',
  REFRESH: '刷新',
  LOADING: '加载中...',
  LOAD_FAILED: '加载失败',
  UNKNOWN_ERROR: '未知错误',
  RETRY: '重试',
  NO_TASKS: '暂无任务',
  NO_TASKS_DESCRIPTION: '当前没有符合筛选条件的任务',
} as const

// ==================== 历史记录页面 ====================

export const HISTORY_PAGE = {
  TITLE: '历史记录',
  DESCRIPTION: '查看所有历史分析记录和报告',
  LOADING: '加载中...',
  LOAD_FAILED: '加载失败',
  UNKNOWN_ERROR: '未知错误',
  RETRY: '重试',
  NO_RECORDS: '暂无记录',
  NO_RECORDS_DESCRIPTION: '没有找到任何历史分析记录',
} as const

// ==================== 仪表板页面 ====================

export const DASHBOARD_PAGE = {
  TITLE: '仪表板',
  DESCRIPTION: '欢迎使用TradingAgents股票分析系统',
  RECENT_ANALYSES: '最近分析',
  CREATE_ANALYSIS: '创建分析任务',
} as const

// ==================== 实时任务页面 ====================

export const LIVE_TASK_PAGE = {
  TASK_OVERVIEW: '任务概览',
  PROGRESS_CHART: '执行进度',
  LOG_VIEWER: '实时日志',
  NOTIFICATION_HINT: '提示: 启用浏览器通知以获得任务完成提醒',
} as const

// ==================== 设置页面 ====================

export const SETTINGS_PAGE = {
  TITLE: '设置',
  DESCRIPTION: '配置您的分析偏好和系统参数',
  SECTIONS: {
    LLM: 'LLM 配置',
    COST: '成本控制',
    DATA_SOURCE: '数据源',
    NOTIFICATION: '通知设置',
    SYSTEM: '系统设置',
  },
} as const

// ==================== 关于页面 ====================

export const ABOUT_PAGE = {
  TITLE: '关于',
  DESCRIPTION: '了解TradingAgents系统和团队',
  VERSION: '版本',
  TECHNOLOGY_STACK: '技术栈',
} as const

// ==================== 筛选器文本 ====================

export const FILTER_TEXTS = {
  ALL: '全部',
  PENDING: '等待中',
  RUNNING: '运行中',
  COMPLETED: '已完成',
  FAILED: '已失败',
  SUCCESS: '成功',
} as const

// ==================== 通用状态文本 ====================

export const STATUS_TEXTS = {
  PENDING: '等待中',
  RUNNING: '运行中',
  SUCCESS: '成功',
  FAILED: '失败',
  CANCELLED: '已取消',
  COMPLETED: '已完成',
} as const
