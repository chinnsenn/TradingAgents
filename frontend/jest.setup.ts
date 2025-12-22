/**
 * Jest 测试环境配置文件
 * 用于设置测试所需的全局配置和工具
 */

import '@testing-library/jest-dom';

// 定义 BinaryType 类型
type BinaryType = 'blob' | 'arraybuffer';

// 忽略 Next.js 相关的静态资源
jest.mock('next/router', () => ({
  useRouter() {
    return {
      route: '/',
      pathname: '/',
      query: {},
      asPath: '',
      push: jest.fn(),
      pop: jest.fn(),
      reload: jest.fn(),
      back: jest.fn(),
      prefetch: jest.fn(),
      beforePopState: jest.fn(),
      events: {
        on: jest.fn(),
        off: jest.fn(),
        emit: jest.fn(),
      },
      isFallback: false,
    };
  },
}));

// 模拟 WebSocket
global.WebSocket = class MockWebSocket {
  static CONNECTING: 0 = 0;
  static OPEN: 1 = 1;
  static CLOSING: 2 = 2;
  static CLOSED: 3 = 3;

  CONNECTING: 0 = 0;
  OPEN: 1 = 1;
  CLOSING: 2 = 2;
  CLOSED: 3 = 3;

  constructor(url: string | URL, protocols?: string | string[] | undefined) {
    // 构造函数逻辑
  }

  send = jest.fn();
  close = jest.fn();
  addEventListener = jest.fn();
  removeEventListener = jest.fn();

  // 添加缺失的属性
  binaryType: BinaryType = 'blob';
  bufferedAmount: number = 0;
  extensions: string = '';
  protocol: string = '';
  readyState: number = MockWebSocket.CLOSED;
  url: string = '';

  // 事件处理器
  onclose: ((this: WebSocket, ev: CloseEvent) => any) | null = null;
  onerror: ((this: WebSocket, ev: Event) => any) | null = null;
  onmessage: ((this: WebSocket, ev: MessageEvent) => any) | null = null;
  onopen: ((this: WebSocket, ev: Event) => any) | null = null;

  // 事件处理方法
  dispatchEvent = jest.fn();
};

// 模拟 IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// 模拟 matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// 清理所有 mock
afterEach(() => {
  jest.clearAllMocks();
});
