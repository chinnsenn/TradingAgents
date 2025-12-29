import { FrontendWebSocketMessage, FrontendEventType } from "./types";

interface PriorityMessage {
    message: FrontendWebSocketMessage;
    priority: number;
}

export class MessagePriorityQueue {
    private queue: PriorityMessage[] = [];

    enqueue(message: FrontendWebSocketMessage) {
        const priority = this.getPriority(message.type);
        this.queue.push({ message, priority });
        this.queue.sort((a, b) => b.priority - a.priority);
    }

    dequeue(): FrontendWebSocketMessage | undefined {
        return this.queue.shift()?.message;
    }

    isEmpty(): boolean {
        return this.queue.length === 0;
    }

    get length(): number {
        return this.queue.length;
    }


    private getPriority(type: FrontendEventType): number {
        const priorityMap: Record<string, number> = {
            [FrontendEventType.TASK_ERROR]: 100,
            [FrontendEventType.TASK_COMPLETE]: 90,
            [FrontendEventType.TASK_UPDATE]: 80,
            [FrontendEventType.TASK_PROGRESS]: 70,
            [FrontendEventType.LOG_UPDATE]: 50,
        };
        return priorityMap[type] || 0;
    }
}
