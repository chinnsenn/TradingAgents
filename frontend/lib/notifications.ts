/**
 * 浏览器通知系统
 * 提供任务完成、错误等事件的桌面通知
 */

export interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
  requireInteraction?: boolean;
}

export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

/**
 * 检查浏览器是否支持通知
 */
export function isNotificationSupported(): boolean {
  return 'Notification' in window;
}

/**
 * 检查通知权限状态
 */
export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) {
    return 'denied';
  }
  return Notification.permission;
}

/**
 * 请求通知权限
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) {
    console.warn('浏览器不支持通知功能');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission === 'denied') {
    console.warn('通知权限已被拒绝');
    return 'denied';
  }

  const permission = await Notification.requestPermission();
  return permission;
}

/**
 * 发送通知
 */
export function showNotification(options: NotificationOptions): Notification | null {
  if (!isNotificationSupported()) {
    console.warn('浏览器不支持通知功能');
    return null;
  }

  if (Notification.permission !== 'granted') {
    console.warn('通知权限未授予');
    return null;
  }

  const notification = new Notification(options.title, {
    body: options.body,
    icon: options.icon || '/icon-192x192.png',
    tag: options.tag,
    requireInteraction: options.requireInteraction ?? false,
  });

  // 自动关闭通知（5秒后）
  setTimeout(() => {
    notification.close();
  }, 5000);

  return notification;
}

/**
 * 任务完成通知
 */
export function notifyTaskComplete(taskId: string, ticker: string): void {
  showNotification({
    title: '✅ 分析任务完成',
    body: `股票 ${ticker} 的分析已完成，点击查看结果`,
    tag: `task-complete-${taskId}`,
    requireInteraction: true,
  });
}

/**
 * 任务失败通知
 */
export function notifyTaskError(taskId: string, ticker: string, error: string): void {
  showNotification({
    title: '❌ 分析任务失败',
    body: `股票 ${ticker} 的分析失败: ${error}`,
    tag: `task-error-${taskId}`,
    requireInteraction: true,
  });
}

/**
 * 任务开始通知
 */
export function notifyTaskStart(taskId: string, ticker: string): void {
  showNotification({
    title: '🔄 分析任务开始',
    body: `正在为股票 ${ticker} 执行分析，请稍候...`,
    tag: `task-start-${taskId}`,
  });
}

/**
 * 成本警告通知
 */
export function notifyCostWarning(cost: number, budget: number): void {
  showNotification({
    title: '⚠️ 成本警告',
    body: `当前分析成本 $${cost.toFixed(2)} 已接近月度预算 $${budget.toFixed(2)}`,
    tag: 'cost-warning',
  });
}

/**
 * 系统通知
 */
export function notifySystem(message: string, type: 'info' | 'warning' | 'error' = 'info'): void {
  const icons = {
    info: 'ℹ️',
    warning: '⚠️',
    error: '❌',
  };

  showNotification({
    title: `${icons[type]} 系统通知`,
    body: message,
    tag: `system-${type}`,
  });
}

/**
 * 通知设置管理
 */
export interface NotificationSettings {
  taskComplete: boolean;
  taskError: boolean;
  taskStart: boolean;
  costWarning: boolean;
  systemMessages: boolean;
}

const STORAGE_KEY = 'tradingagents-notification-settings';

export function getNotificationSettings(): NotificationSettings {
  if (typeof window === 'undefined') {
    return {
      taskComplete: true,
      taskError: true,
      taskStart: false,
      costWarning: true,
      systemMessages: true,
    };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('读取通知设置失败:', error);
  }

  return {
    taskComplete: true,
    taskError: true,
    taskStart: false,
    costWarning: true,
    systemMessages: true,
  };
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('保存通知设置失败:', error);
  }
}

/**
 * 条件通知 - 根据设置决定是否发送
 */
export function conditionalNotify(
  type: keyof NotificationSettings,
  notificationFn: () => void
): void {
  const settings = getNotificationSettings();
  if (settings[type]) {
    notificationFn();
  }
}
