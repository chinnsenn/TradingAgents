/**
 * WebSocket 适配器测试
 */

import {
  BackendEventType,
  type BackendGraphEvent,
  FrontendEventType,
  isBackendGraphEvent,
  adaptBackendMessage,
} from "@/lib/websocket/adapter";

describe("WebSocket Adapter", () => {
  // ==================== isBackendGraphEvent 测试 ====================

  describe("isBackendGraphEvent", () => {
    it("应该正确识别有效的后端消息", () => {
      const validEvent: BackendGraphEvent = {
        type: BackendEventType.NODE_START,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "analyst_team",
        progress: 10,
        node: "Market Analyst",
        data: {},
      };

      expect(isBackendGraphEvent(validEvent)).toBe(true);
    });

    it("应该拒绝空对象", () => {
      expect(isBackendGraphEvent({})).toBe(false);
    });

    it("应该拒绝 null", () => {
      expect(isBackendGraphEvent(null)).toBe(false);
    });

    it("应该拒绝 undefined", () => {
      expect(isBackendGraphEvent(undefined)).toBe(false);
    });

    it("应该拒绝缺少必需字段的消息", () => {
      expect(isBackendGraphEvent({ type: "node_start" })).toBe(false);
      expect(isBackendGraphEvent({ task_id: "123" })).toBe(false);
    });

    it("应该拒绝字段类型错误的消息", () => {
      expect(
        isBackendGraphEvent({
          type: "node_start",
          task_id: 123, // 应该是 string
          timestamp: "1735312800000", // 应该是 number
          phase: "analyst_team",
          progress: 10,
          node: null,
          data: {},
        }),
      ).toBe(false);
    });
  });

  // ==================== adaptBackendMessage 测试 ====================

  describe("adaptBackendMessage - graph_start", () => {
    it("应该正确转换 graph_start 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.GRAPH_START,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "analyst_team",
        progress: 0,
        node: null,
        data: {},
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_UPDATE);
      expect(result.task_id).toBe("task-123");
      expect(result.timestamp).toBe(1735312800000);
      expect((result.payload as { status: string }).status).toBe("running");
    });
  });

  describe("adaptBackendMessage - node_start/node_end", () => {
    it("应该正确转换 node_start 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.NODE_START,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "analyst_team",
        progress: 10,
        node: "Market Analyst",
        data: {},
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_PROGRESS);
      expect(result.task_id).toBe("task-123");
      expect((result.payload as { stage: string }).stage).toBe("analyst_team");
      expect((result.payload as { progress: number }).progress).toBe(10);
      expect(
        (result.payload as { current_step: string | null }).current_step,
      ).toBe("Market Analyst");
    });

    it("应该正确转换 node_end 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.NODE_END,
        task_id: "task-123",
        timestamp: 1735312800500,
        phase: "analyst_team",
        progress: 15,
        node: "Social Analyst",
        data: { agent_status: { "Market Analyst": "completed" } },
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_PROGRESS);
      expect((result.payload as { current_step: string }).current_step).toBe(
        "Social Analyst",
      );
      expect(
        (result.payload as { agent_status: Record<string, string> })
          .agent_status,
      ).toEqual({
        "Market Analyst": "completed",
      });
    });

    it("应该正确处理 phase_complete 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.PHASE_COMPLETE,
        task_id: "task-123",
        timestamp: 1735312801000,
        phase: "analyst_team",
        progress: 40,
        node: null,
        data: {},
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_PROGRESS);
      expect((result.payload as { stage: string }).stage).toBe("analyst_team");
      expect((result.payload as { progress: number }).progress).toBe(40);
    });
  });

  describe("adaptBackendMessage - graph_end", () => {
    it("应该正确转换 graph_end 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.GRAPH_END,
        task_id: "task-123",
        timestamp: 1735312900000,
        phase: "complete",
        progress: 100,
        node: null,
        data: {
          signal: "BUY",
          summary: "推荐买入",
          recommendation: "建议买入 100 股",
          risk_level: "low",
          confidence: 0.85,
        },
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_COMPLETE);
      expect(
        (result.payload as { final_decision: string }).final_decision,
      ).toBe("BUY");
      expect((result.payload as { summary: string }).summary).toBe("推荐买入");
      expect(
        (result.payload as { recommendation: string }).recommendation,
      ).toBe("建议买入 100 股");
      expect((result.payload as { risk_level: string }).risk_level).toBe("low");
      expect(
        (result.payload as { confidence_score: number }).confidence_score,
      ).toBe(0.85);
    });

    it("应该处理缺少字段的 graph_end 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.GRAPH_END,
        task_id: "task-123",
        timestamp: 1735312900000,
        phase: "complete",
        progress: 100,
        node: null,
        data: {},
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_COMPLETE);
      expect(
        (result.payload as { final_decision: string }).final_decision,
      ).toBe("");
      expect(
        (result.payload as { confidence_score: number }).confidence_score,
      ).toBe(0);
    });
  });

  describe("adaptBackendMessage - error", () => {
    it("应该正确转换 error 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.ERROR,
        task_id: "task-123",
        timestamp: 1735312850000,
        phase: "error",
        progress: 0,
        node: null,
        data: {
          error: "Connection timeout",
          error_code: "CONN_TIMEOUT",
          recoverable: true,
        },
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_ERROR);
      expect((result.payload as { code: string }).code).toBe("CONN_TIMEOUT");
      expect((result.payload as { message: string }).message).toBe(
        "Connection timeout",
      );
      expect((result.payload as { recoverable: boolean }).recoverable).toBe(
        true,
      );
    });

    it("应该处理缺少字段的 error 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.ERROR,
        task_id: "task-123",
        timestamp: 1735312850000,
        phase: "error",
        progress: 0,
        node: null,
        data: {},
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_ERROR);
      expect((result.payload as { code: string }).code).toBe("UNKNOWN");
      expect((result.payload as { message: string }).message).toBe(
        "Unknown error",
      );
      expect((result.payload as { recoverable: boolean }).recoverable).toBe(
        false,
      );
    });
  });

  describe("adaptBackendMessage - heartbeat", () => {
    it("应该正确处理 heartbeat 事件", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.HEARTBEAT,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "heartbeat",
        progress: 0,
        node: null,
        data: { status: "alive" },
      };

      const result = adaptBackendMessage(event);

      // 心跳事件转换为 TASK_UPDATE 但 status 为 heartbeat
      expect(result.type).toBe(FrontendEventType.TASK_UPDATE);
      expect((result.payload as { status: string }).status).toBe("heartbeat");
    });
  });

  describe("adaptBackendMessage - unknown event type", () => {
    it("应该处理未知事件类型", () => {
      const event = {
        type: "unknown_type" as const,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "test",
        progress: 50,
        node: null,
        data: {},
      };

      const result = adaptBackendMessage(event);

      expect(result.type).toBe(FrontendEventType.TASK_UPDATE);
      expect((result.payload as { status: string }).status).toBe("unknown");
    });
  });

  // ==================== Agent Status 提取测试 ====================

  describe("agent_status extraction", () => {
    it("应该正确提取 agent_status", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.NODE_END,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "analyst_team",
        progress: 20,
        node: "News Analyst",
        data: {
          agent_status: {
            "Market Analyst": "completed",
            "Social Analyst": "in_progress",
            "News Analyst": "pending",
          },
        },
      };

      const result = adaptBackendMessage(event);
      const payload = result.payload as {
        agent_status: Record<string, string>;
      };

      expect(payload.agent_status).toEqual({
        "Market Analyst": "completed",
        "Social Analyst": "in_progress",
        "News Analyst": "pending",
      });
    });

    it("应该处理 agent_status 为空的情况", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.NODE_END,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "analyst_team",
        progress: 20,
        node: "News Analyst",
        data: { agent_status: {} },
      };

      const result = adaptBackendMessage(event);
      const payload = result.payload as {
        agent_status: Record<string, string>;
      };

      expect(payload.agent_status).toEqual({});
    });

    it("应该验证 agent_status 值的有效性", () => {
      const event: BackendGraphEvent = {
        type: BackendEventType.NODE_END,
        task_id: "task-123",
        timestamp: 1735312800000,
        phase: "analyst_team",
        progress: 20,
        node: "News Analyst",
        data: {
          agent_status: {
            "Market Analyst": "completed",
            "Social Analyst": "in_progress",
            "Invalid Status": "invalid_value", // 无效值会被忽略
          },
        },
      };

      const result = adaptBackendMessage(event);
      const payload = result.payload as {
        agent_status: Record<string, string>;
      };

      expect(payload.agent_status).toEqual({
        "Market Analyst": "completed",
        "Social Analyst": "in_progress",
      });
      expect(payload.agent_status).not.toHaveProperty("Invalid Status");
    });
  });
});
