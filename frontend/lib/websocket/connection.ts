/**
 * WebSocket 连接管理器
 * 负责管理 WebSocket 连接、重连、错误处理和消息分发
 */

import type {
  TaskProgress,
  AnalysisLog,
  AnalysisTask,
  AgentStatusMap,
  AnalysisStage,
} from "@/types/analysis";

// ==================== 事件类型 ====================

export type WebSocketEventType =
  | "task_update"
  | "task_progress"
  | "task_complete"
  | "task_error"
  | "log_update";

// ==================== 消息载荷类型 ====================

/**
 * 任务更新载荷
 */
export interface TaskUpdatePayload {
  task_id: string;
  status: string;
  progress?: number;
  current_agent?: string;
}

/**
 * 进度更新载荷
 */
export interface ProgressPayload {
  stage: AnalysisStage;
  progress: number;
  current_step?: string;
  agent_status: AgentStatusMap;
}

/**
 * 日志载荷
 */
export interface LogPayload {
  timestamp: string;
  level: "info" | "warning" | "error" | "debug";
  agent: string;
  content: string;
  tool_call?: {
    name: string;
    args: Record<string, unknown>;
  };
}

/**
 * 任务完成载荷
 */
export interface CompletePayload {
  final_decision: string;
  summary: string;
  recommendation: string;
  risk_level: string;
  confidence_score: number;
}

/**
 * 任务错误载荷
 */
export interface ErrorPayload {
  code: string;
  message: string;
  recoverable: boolean;
  details?: Record<string, unknown>;
}

// ==================== WebSocket 消息类型 ====================

/**
 * WebSocket 消息接口
 */
export interface WebSocketMessage {
  type: WebSocketEventType;
  taskId: string;
  timestamp: number;
  payload:
    | TaskUpdatePayload
    | ProgressPayload
    | LogPayload
    | CompletePayload
    | ErrorPayload;
}

// ==================== 回调类型 ====================

export type EventCallback = (message: WebSocketMessage) => void;

// ==================== 连接管理器 ====================

export class WebSocketConnection {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10; // 增加重连次数
  private reconnectDelay = 1000; // 基础重连延迟 1 秒
  private listeners: Map<WebSocketEventType, EventCallback[]> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private isManualClose = false;
  private reconnectCallback: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
  }

  /**
   * 设置重连回调
   */
  setReconnectCallback(callback: () => void): void {
    this.reconnectCallback = callback;
  }

  /**
   * 建立 WebSocket 连接
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.isManualClose = false;
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log("🔌 WebSocket 连接已建立");
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          // 重连成功时触发回调
          if (this.reconnectCallback) {
            this.reconnectCallback();
          }
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error("解析 WebSocket 消息失败:", error);
          }
        };

        this.ws.onerror = (error) => {
          console.error("❌ WebSocket 错误:", error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log("🔌 WebSocket 连接已关闭");
          this.stopHeartbeat();

          if (
            !this.isManualClose &&
            this.reconnectAttempts < this.maxReconnectAttempts
          ) {
            this.scheduleReconnect();
          }
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 关闭 WebSocket 连接
   */
  disconnect(): void {
    this.isManualClose = true;
    this.clearReconnectTimer();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.stopHeartbeat();
    this.listeners.clear();
  }

  /**
   * 发送消息
   */
  send(message: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn("WebSocket 未连接，无法发送消息");
    }
  }

  /**
   * 订阅事件
   */
  subscribe(
    eventType: WebSocketEventType,
    callback: EventCallback,
  ): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }

    const callbacks = this.listeners.get(eventType)!;
    callbacks.push(callback);

    // 返回取消订阅函数
    return () => {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    };
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(message: WebSocketMessage): void {
    const callbacks = this.listeners.get(message.type);
    if (callbacks) {
      callbacks.forEach((callback) => callback(message));
    }
  }

  /**
   * 启动心跳检测
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.send({ type: "ping" });
      }
    }, 30000); // 30秒心跳
  }

  /**
   * 停止心跳检测
   */
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * 安排重连
   */
  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    // 指数退避，但最大延迟不超过 10 秒
    const delay = Math.min(
      this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1),
      10000,
    );

    console.log(
      `🔄 准备重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts}), 延迟 ${delay}ms`,
    );

    this.reconnectTimer = setTimeout(() => {
      // 重连前刷新 URL（可能 token 已更新）
      this.refreshUrl();
      this.connect().catch((error) => {
        console.error("重连失败:", error);
        // 如果连接失败但不是手动关闭，继续尝试重连
        if (
          !this.isManualClose &&
          this.reconnectAttempts < this.maxReconnectAttempts
        ) {
          this.scheduleReconnect();
        }
      });
    }, delay);
  }

  /**
   * 刷新 URL（用于重连时获取新 token）
   */
  private refreshUrl(): void {
    // 子类可以重写此方法以实现 URL 刷新
  }

  /**
   * 清除重连定时器
   */
  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /**
   * 获取连接状态
   */
  get readyState(): number {
    return this.ws?.readyState ?? WebSocket.CLOSED;
  }

  /**
   * 检查是否已连接
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

// ==================== 连接工厂 ====================

/**
 * 创建独立的 WebSocket 连接实例
 * 每个任务使用自己的连接，避免全局单例导致的连接冲突
 */
export function createWebSocketConnection(url: string): WebSocketConnection {
  return new WebSocketConnection(url);
}

/**
 * 关闭连接（保留用于向后兼容）
 */
export function closeWebSocketConnection(
  connection: WebSocketConnection,
): void {
  connection.disconnect();
}
