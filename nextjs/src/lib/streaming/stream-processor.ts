import type { Message, ProcessedEvent } from "@/lib/types";
import { extractDataFromSSE } from "./sse-parser";

interface ProcessCallbacks {
  onMessageUpdate: (message: Message) => void;
  onEventUpdate: (messageId: string, event: ProcessedEvent) => void;
}

export function processSseEventData(
  jsonData: string,
  aiMessageId: string,
  callbacks: ProcessCallbacks,
  accumulatedTextRef: { current: string },
  currentAgentRef: { current: string },
  setCurrentAgent: (agent: string) => void
): void {
  const { textParts, thoughtParts, agent, functionCall, functionResponse } =
    extractDataFromSSE(jsonData);

  if (agent && agent !== currentAgentRef.current) {
    currentAgentRef.current = agent;
    setCurrentAgent(agent);
  }

  if (functionCall) {
    callbacks.onEventUpdate(aiMessageId, {
      title: `Function Call: ${functionCall.name}`,
      data: { type: "functionCall", ...functionCall },
    });
  }

  if (functionResponse) {
    callbacks.onEventUpdate(aiMessageId, {
      title: `Function Response: ${functionResponse.name}`,
      data: { type: "functionResponse", ...functionResponse },
    });
  }

  if (thoughtParts.length > 0) {
    for (const thought of thoughtParts) {
      callbacks.onEventUpdate(aiMessageId, {
        title: `${agent || "Agent"} is thinking...`,
        data: { type: "thinking", content: thought },
      });
    }
  }

  if (textParts.length > 0) {
    for (const text of textParts) {
      // ADK termination signal: if chunk equals accumulated text, it's the final message
      if (text === accumulatedTextRef.current && accumulatedTextRef.current.length > 0) {
        callbacks.onMessageUpdate({
          type: "ai",
          content: accumulatedTextRef.current.trim(),
          id: aiMessageId,
          timestamp: new Date(),
        });
        return;
      }

      accumulatedTextRef.current += text;

      callbacks.onMessageUpdate({
        type: "ai",
        content: accumulatedTextRef.current.trim(),
        id: aiMessageId,
        timestamp: new Date(),
      });
    }
  }
}
