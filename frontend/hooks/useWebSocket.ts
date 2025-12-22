/**
 * WebSocket React Hook
 * 提供 WebSocket 连接的 React 状态管理
 */

import { useEffect, useState, useRef, useCallback } from 'react';
import { getWebSocketConnection, WebSocketMessage, WebSocketEventType, WebSocketConnection } from '@/lib/websocket/connection';

export interface UseWebSocketOptions {
  url?: string;
  autoConnect?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
}

export interface UseWebSocketReturn {
  isConnected: boolean;
  isConnecting: boolean;
  error: Event | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  send: (message: Record<string, unknown>) => void;
  subscribe: (eventType: WebSocketEventType, callback: (message: WebSocketMessage) => void) => () => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}): UseWebSocketReturn {
  const {
    url,
    autoConnect = false,
    onConnect,
    onDisconnect,
    onError,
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

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) {
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      if (!connectionRef.current) {
        connectionRef.current = getWebSocketConnection(url);
      }
      await connectionRef.current.connect();
      setIsConnected(true);
      setIsConnecting(false);
      onConnectRef.current?.();
    } catch (err) {
      setError(err as Event);
      setIsConnecting(false);
      onErrorRef.current?.(err as Event);
    }
  }, [isConnected, isConnecting, url]);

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

  const subscribe = useCallback((
    eventType: WebSocketEventType,
    callback: (message: WebSocketMessage) => void
  ) => {
    if (connectionRef.current) {
      return connectionRef.current.subscribe(eventType, callback);
    }
    return () => {};
  }, []);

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
        if (!connectionRef.current) {
          connectionRef.current = getWebSocketConnection(url);
        }
        await connectionRef.current.connect();
        setIsConnected(true);
        onConnectRef.current?.();
      } catch (err) {
        setError(err as Event);
        onErrorRef.current?.(err as Event);
      }
    };

    establishConnection();

    return () => {
      if (reconnectTimeoutRef.current) {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        clearTimeout(reconnectTimeoutRef.current);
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
    send,
    subscribe,
  };
}
