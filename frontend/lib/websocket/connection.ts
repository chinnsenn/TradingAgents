/**
 * WebSocket 连接管理器
 * 集成适配器层，处理后端 GraphEvent 格式
 */

import {
  BackendEventType,
  type BackendGraphEvent,
  FrontendEventType,
  type FrontendWebSocketMessage,
  type FrontendEventType as WSEventType,
  isBackendGraphEvent,
  adaptBackendMessage,
} from "./adapter";

// ==================== 回调类型 ====================

export type EventCallback = (message: FrontendWebSocketMessage) => void;

// ==================== 连接管理器 ====================

export class WebSocketConnection {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000;
  private listeners: Map<WSEventType, EventCallback[]> = new Map();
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
          console.log("[WS] 连接已建立");
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          if (this.reconnectCallback) {
            this.reconnectCallback();
          }
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const rawData = JSON.parse(event.data);
            const message = this.parseMessage(rawData);
            if (message) {
              this.dispatchMessage(message);
            }
          } catch (error) {
            console.error("[WS] 解析消息失败:", error);
          }
        };

        this.ws.onerror = (error) => {
          console.error("[WS] 错误:", error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log("[WS] 连接已关闭");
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
      console.warn("[WS] 未连接，无法发送消息");
    }
  }

  /**
   * 订阅事件
   */
  subscribe(eventType: WSEventType, callback: EventCallback): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }

    const callbacks = this.listeners.get(eventType)!;
    callbacks.push(callback);

    return () => {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    };
  }

  /**
   * 解析原始消息（自动检测格式）
   */
  private parseMessage(rawData: unknown): FrontendWebSocketMessage | null {
    console.log(
      "[WS] 收到原始消息:",
      JSON.stringify(rawData).substring(0, 200),
    );

    // 检测是否为后端 GraphEvent 格式
    if (isBackendGraphEvent(rawData)) {
      console.log("[WS] 识别为 GraphEvent 格式");
      return adaptBackendMessage(rawData);
    }

    // 兼容旧格式（已转换的前端格式）
    if (
      typeof rawData === "object" &&
      rawData !== null &&
      "type" in rawData &&
      typeof (rawData as Record<string, unknown>).type === "string"
    ) {
      console.log("[WS] 识别为前端格式");
      return rawData as FrontendWebSocketMessage;
    }

    console.warn("[WS] 未知消息格式:", rawData);
    return null;
  }

  /**
   * 分发消息给订阅者
   */
  private dispatchMessage(message: FrontendWebSocketMessage): void {
    console.log("[WS] 分发消息:", message.type);

    // 跳过心跳消息
    if (message.type === FrontendEventType.TASK_UPDATE) {
      const payload = message.payload as { status?: string };
      if (payload.status === "heartbeat") {
        console.log("[WS] 跳过心跳消息");
        return;
      }
    }

    const callbacks = this.listeners.get(message.type);
    console.log(
      "[WS] 事件类型:",
      message.type,
      "回调数量:",
      callbacks?.length || 0,
    );

    if (callbacks) {
      callbacks.forEach((cb) => cb(message));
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
    }, 30000);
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
    const delay = Math.min(
      this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1),
      10000,
    );

    console.log(
      `[WS] 准备重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts}), 延迟 ${delay}ms`,
    );

    this.reconnectTimer = setTimeout(() => {
      this.refreshUrl();
      this.connect().catch((error) => {
        console.error("[WS] 重连失败:", error);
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
   * 刷新 URL
   */
  private refreshUrl(): void {
    // 子类可重写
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

// ==================== 工厂函数 ====================

export function createWebSocketConnection(url: string): WebSocketConnection {
  return new WebSocketConnection(url);
}

export function closeWebSocketConnection(
  connection: WebSocketConnection,
): void {
  connection.disconnect();
}
