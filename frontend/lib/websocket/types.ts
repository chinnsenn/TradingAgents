/**
 * WebSocket 类型导出
 * 统一导出所有 WebSocket 相关类型
 */

export {
  BackendEventType,
  type BackendEventType as BackendEventTypeEnum,
  type BackendGraphEvent,
  FrontendEventType,
  type FrontendEventType as FrontendEventTypeEnum,
  type FrontendWebSocketMessage,
  type ProgressPayload,
  type TaskUpdatePayload,
  type CompletePayload,
  type ErrorPayload,
  type LogPayload,
  isBackendGraphEvent,
  adaptBackendMessage,
} from "./adapter";
