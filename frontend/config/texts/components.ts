/**
 * 组件相关文本
 * 包含各种UI组件的文本、按钮、标签等
 */

// ==================== 任务卡片 ====================

export const TASK_CARD = {
  PROGRESS: '进度',
  ANALYST: '分析师:',
  DEPTH: '深度:',
  LEVEL: '级',
  ESTIMATED_COST: '预估成本:',
  VIEW_LIVE: '查看实时',
  VIEW_HISTORY: '查看历史',
  CANCEL: '取消',
  ANALYST_MAP: {
    market: '市场',
    social: '社交',
    news: '新闻',
    fundamentals: '基本面',
  },
} as const

// ==================== 历史卡片 ====================

export const HISTORY_CARD = {
  STATUS_SUCCESS: '成功',
  STATUS_FAILED: '失败',
  ANALYSIS_SUMMARY: '分析摘要',
  ANALYST: '分析师:',
  RESEARCH_DEPTH: '研究深度:',
  LEVEL: '级',
  ANALYSIS_DATE: '分析日期:',
  VIEW_DETAIL: '查看详情',
} as const

// ==================== 分析配置 ====================

export const ANALYSIS_CONFIG = {
  TITLE: '分析配置',
  DESCRIPTION: '配置您的股票分析参数，AI将为您提供专业的投资建议',
  STOCK_CODE: '股票代码',
  STOCK_CODE_PLACEHOLDER: '输入股票代码（1-5个字符）',
  DATE: '日期',
  ANALYST_TEAM: '分析师团队',
  SELECT_ANALYSTS: '选择分析师团队',
  ANALYST_DESCRIPTIONS: {
    market: '技术分析和市场趋势',
    social: '社交媒体情绪分析',
    news: '新闻事件影响分析',
    fundamentals: '财务数据分析',
  },
  RESEARCH_DEPTH: '研究深度',
  DEPTH_LABELS: {
    shallow: '浅层分析',
    deep: '深度分析',
  },
  DEPTH_DESCRIPTION: '选择分析深度，数字越大分析越详细',
  LLM_PROVIDER: 'LLM 提供商',
  SELECT_LLM: '选择AI模型提供商',
  ESTIMATED_COST: '预估成本',
  BASED_ON_CONFIG: '基于当前配置',
  VIEW_COST_DETAIL: '查看详细成本',
  TASK_NOTIFICATION: '任务通知',
  ANALYSIS_COMPLETION_ALERT: '分析完成提醒',
  COST_WARNING: '成本警告: 单次分析成本超过 $5',
  START_ANALYSIS: '开始分析',
  CANNOT_START_ANALYSIS: '无法启动分析: 请检查您的配置',
} as const

// ==================== 队列筛选器 ====================

export const QUEUE_FILTERS = {
  FILTER_BY_STATUS: '按状态筛选',
} as const

// ==================== 历史筛选器 ====================

export const HISTORY_FILTERS = {
  FILTER_BY_STATUS: '按状态筛选',
  FILTER_BY_TIME: '按时间筛选',
  FILTER_BY_MARKET: '按市场筛选',
} as const

// ==================== 实时组件 ====================

export const LIVE_COMPONENTS = {
  TASK_OVERVIEW: {
    CURRENT_STAGE: '当前阶段',
    CURRENT_AGENT: '当前智能体',
    AGENT_STATUS: '智能体状态',
    START_TIME: '开始时间',
    ELAPSED_TIME: '已用时间',
  },
  PROGRESS_CHART: {
    TITLE: '执行进度',
  },
  LOG_VIEWER: {
    TITLE: '实时日志',
    CLEAR_LOGS: '清空日志',
    AUTO_SCROLL: '自动滚动',
  },
} as const

// ==================== 进度图表 ====================

export const PROGRESS_CHART = {
  TITLE: '执行进度',
} as const

// ==================== 通知文本 ====================

export const NOTIFICATIONS = {
  PERMISSION_DENIED: '通知权限被拒绝',
  PERMISSION_GRANTED: '通知权限已授予',
  PERMISSION_DEFAULT: '通知权限待确认',
  REQUEST_PERMISSION: '请求通知权限',
  TASK_STARTED: '分析任务已开始',
  TASK_COMPLETED: '分析任务已完成',
  TASK_FAILED: '分析任务执行失败',
} as const

// ==================== 按钮文本 ====================

export const BUTTONS = {
  SAVE: '保存',
  CANCEL: '取消',
  CONFIRM: '确认',
  DELETE: '删除',
  EDIT: '编辑',
  VIEW: '查看',
  CLOSE: '关闭',
  BACK: '返回',
  NEXT: '下一步',
  PREVIOUS: '上一步',
  REFRESH: '刷新',
  LOADING: '加载中...',
} as const

// ==================== 表单标签 ====================

export const FORM_LABELS = {
  STOCK_CODE: '股票代码',
  DATE: '日期',
  ANALYSTS: '分析师',
  RESEARCH_DEPTH: '研究深度',
  LLM_PROVIDER: 'LLM提供商',
  EMAIL: '邮箱',
  PASSWORD: '密码',
  API_KEY: 'API密钥',
  MONTHLY_BUDGET: '月度预算',
} as const

// ==================== 提示信息 ====================

export const MESSAGES = {
  SUCCESS: {
    SAVE_SUCCESS: '保存成功',
    DELETE_SUCCESS: '删除成功',
    UPDATE_SUCCESS: '更新成功',
  },
  ERROR: {
    SAVE_FAILED: '保存失败',
    DELETE_FAILED: '删除失败',
    UPDATE_FAILED: '更新失败',
    NETWORK_ERROR: '网络错误',
    UNKNOWN_ERROR: '未知错误',
    PERMISSION_DENIED: '权限不足',
  },
  WARNING: {
    COST_OVER_LIMIT: '成本超过限制',
    UNSAVED_CHANGES: '有未保存的修改',
  },
  INFO: {
    NO_DATA: '暂无数据',
    LOADING: '加载中...',
    PLEASE_WAIT: '请稍候',
  },
} as const
