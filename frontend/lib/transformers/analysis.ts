import type {
  AnalysisProgress,
  AnalysisStage,
} from "@/types/analysis";
import type { ProgressPayload } from "@/lib/websocket/adapter";
import { TOTAL_AGENTS_COUNT } from "@/lib/constants/agents";

export function buildAnalysisProgress(
  taskId: string,
  payload: ProgressPayload,
): AnalysisProgress {
  let currentAgent = "准备中";
  if (payload.current_step) {
    currentAgent = payload.current_step;
  } else if (payload.agent_status) {
    for (const [agent, status] of Object.entries(payload.agent_status)) {
      if (status === "in_progress") {
        currentAgent = agent;
        break;
      }
    }
  }

  const completedCount = Object.entries(payload.agent_status).filter(
    ([, s]) => s === "completed",
  ).length;
  const agentStatus = `${completedCount}/${TOTAL_AGENTS_COUNT} 完成`;

  return {
    taskId,
    stage: payload.stage,
    progress: payload.progress,
    currentAgent,
    agentStatus,
  };
}

export function parseHistoryToItems(
  history: string,
): Array<{ speaker: string; content: string }> {
  if (!history) return [];
  const items: Array<{ speaker: string; content: string }> = [];
  const lines = history.split("\n").filter((line) => line.trim());

  const speakerPatterns = [
    "Bull Analyst:",
    "Bear Analyst:",
    "Risky Analyst:",
    "Safe Analyst:",
    "Neutral Analyst:",
    "Risk Judge:",
    "Unknown:",
  ];

  for (const line of lines) {
    let matchedSpeaker = null;
    let content = line;

    for (const pattern of speakerPatterns) {
      if (line.startsWith(pattern)) {
        matchedSpeaker = pattern.replace(":", "").trim();
        content = line.slice(pattern.length).trim();
        break;
      }
    }

    if (matchedSpeaker) {
      items.push({ speaker: matchedSpeaker, content });
    } else if (line.includes(":")) {
      const colonIndex = line.indexOf(":");
      items.push({
        speaker: line.slice(0, colonIndex).trim(),
        content: line.slice(colonIndex + 1).trim(),
      });
    } else {
      items.push({ speaker: "Unknown", content: line.trim() });
    }
  }
  return items;
}
