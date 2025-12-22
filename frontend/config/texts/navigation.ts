/**
 * 导航相关文本
 * 包含导航菜单、页脚、主题切换等文本
 */

export const NAVIGATION_TEXTS = {
  // 主导航菜单
  DASHBOARD: '仪表盘',
  QUEUE: '任务队列',
  HISTORY: '历史记录',
  SETTINGS: '设置',
  ABOUT: '关于',

  // 主题切换
  TOGGLE_THEME: '切换主题',

  // 页脚链接
  FOOTER: {
    COPYRIGHT: '© 2024 TradingAgents. 基于多智能体AI框架.',
    GITHUB: 'GitHub',
    DOCUMENTATION: '文档',
    SUPPORT: '支持',
  },

  // 移动端菜单
  MOBILE_MENU: {
    TOGGLE: '菜单',
  },

  // 应用名称
  APP_NAME: 'TradingAgents',

  // Logo alt文本
  LOGO_ALT: 'TradingAgents Logo',
} as const

// 导航项配置
export const NAVIGATION_ITEMS = [
  {
    name: NAVIGATION_TEXTS.DASHBOARD,
    href: '/dashboard',
  },
  {
    name: NAVIGATION_TEXTS.QUEUE,
    href: '/queue',
  },
  {
    name: NAVIGATION_TEXTS.HISTORY,
    href: '/history',
  },
  {
    name: NAVIGATION_TEXTS.SETTINGS,
    href: '/settings',
  },
  {
    name: NAVIGATION_TEXTS.ABOUT,
    href: '/about',
  },
] as const
