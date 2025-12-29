/**
 * WebSocket React Hook
 * 提供 WebSocket 连接的 React 状态管理
 */

import { useEffect, useState, useRef, useCallback } from "react";
import {
  createWebSocketConnection,
  type WebSocketConnection,
} from "@/lib/websocket/connection";
import {
  type FrontendWebSocketMessage,
  type FrontendEventType,
} from "@/lib/websocket/adapter";

export interface UseWebSocketOptions {
  url?: string;
  autoConnect?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
  onReconnect?: () => void; // 新增：重连回调
}

export interface UseWebSocketReturn {
  isConnected: boolean;
  isConnecting: boolean;
  error: Event | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  reconnect: () => Promise<void>;
  send: (message: Record<string, unknown>) => void;
  subscribe: (
    eventType: FrontendEventType,
    callback: (message: FrontendWebSocketMessage) => void,
  ) => () => void;
  reconnectWithBackoff: () => void;
}

export function useWebSocket(
  options: UseWebSocketOptions = {},
): UseWebSocketReturn {
  const {
    url,
    autoConnect = false,
    onConnect,
    onDisconnect,
    onError,
    onReconnect,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<Event | null>(null);

  const connectionRef = useRef<WebSocketConnection | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // 使用 useRef 存储回调函数，避免闭包陷阱
  const onConnectRef = useRef(onConnect);
  const onDisconnectRef = useRef(onDisconnect);
  const onErrorRef = useRef(onError);
  const onReconnectRef = useRef(onReconnect);

  // 当回调函数变化时更新 ref
  useEffect(() => {
    onConnectRef.current = onConnect;
  }, [onConnect]);
  useEffect(() => {
    onDisconnectRef.current = onDisconnect;
  }, [onDisconnect]);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);
  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) {
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      if (!connectionRef.current && url) {
        connectionRef.current = createWebSocketConnection(url);
      }
      await connectionRef.current?.connect();
      setIsConnected(true);
      setIsConnecting(false);
      onConnectRef.current?.();
    } catch (err) {
      setError(err as Event);
      setIsConnecting(false);
      onErrorRef.current?.(err as Event);
    }
  }, [isConnected, isConnecting, url]);

  // 重新连接函数
  const reconnect = useCallback(async () => {
    if (connectionRef.current) {
      connectionRef.current.disconnect();
    }
    connectionRef.current = null;
    setIsConnected(false);
    await connect();
    // 重连后触发回调，让订阅者重新注册
    onReconnectRef.current?.();
  }, [connect]);

  // 指数退避重连策略
  const reconnectWithBackoff = useCallback(() => {
    const maxRetries = 5;
    const baseDelay = 1000;

    let retryCount = 0;

    const attemptReconnect = () => {
      if (retryCount >= maxRetries) {
        console.error("[WS] 达到最大重连次数");
        return;
      }

      const delay = Math.min(baseDelay * Math.pow(2, retryCount), 30000);
      console.log(`[WS] ${delay}ms 后尝试第 ${retryCount + 1} 次重连`);

      setTimeout(async () => {
        retryCount++;
        try {
          await reconnect();
        } catch (e) {
          console.error("[WS] 重连失败:", e);
          attemptReconnect();
        }
      }, delay);
    };

    attemptReconnect();
  }, [reconnect]);

  const disconnect = useCallback(() => {
    if (connectionRef.current) {
      connectionRef.current.disconnect();
      connectionRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
    onDisconnectRef.current?.();
  }, []);

  const send = useCallback((message: Record<string, unknown>) => {
    if (connectionRef.current) {
      connectionRef.current.send(message);
    }
  }, []);

  const subscribe = useCallback(
    (
      eventType: FrontendEventType,
      callback: (message: FrontendWebSocketMessage) => void,
    ) => {
      if (connectionRef.current) {
        return connectionRef.current.subscribe(eventType, callback);
      }
      return () => { };
    },
    [],
  );

  // 监听连接状态变化
  useEffect(() => {
    const checkConnection = () => {
      if (connectionRef.current) {
        const connected = connectionRef.current.isConnected();
        setIsConnected(connected);
      }
    };

    const interval = setInterval(checkConnection, 1000);
    return () => clearInterval(interval);
  }, []);

  // 自动连接
  useEffect(() => {
    if (!autoConnect || isConnected || isConnecting) {
      return;
    }

    const establishConnection = async () => {
      try {
        if (!connectionRef.current && url) {
          connectionRef.current = createWebSocketConnection(url);
        }
        await connectionRef.current?.connect();
        setIsConnected(true);
        onConnectRef.current?.();
      } catch (err) {
        setError(err as Event);
        onErrorRef.current?.(err as Event);
      }
    };

    establishConnection();

    // 注意：这里reconnectTimeoutRef没有被设置，所以清理函数不会清除任何内容
    // 如果需要重连逻辑，可以在这里实现
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = undefined;
      }
    };
  }, [autoConnect, isConnected, isConnecting, url]);

  // 清理函数
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    isConnecting,
    error,
    connect,
    disconnect,
    reconnect,
    send,
    subscribe,
    reconnectWithBackoff,
  };
}
