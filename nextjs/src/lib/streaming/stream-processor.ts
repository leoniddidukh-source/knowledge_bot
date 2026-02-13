import type { Message, ProcessedEvent } from "@/lib/types";
import { extractDataFromSSE } from "./sse-parser";

interface ProcessCallbacks {
  onMessageUpdate: (message: Message) => void;
  onEventUpdate: (messageId: string, event: ProcessedEvent) => void;
}

/**
 * Append new text to accumulated, deduplicating any overlap.
 * Handles three ADK patterns:
 *  - Suffix duplicate: new text is already at the end of accumulated (skip)
 *  - Cumulative text: new text starts with accumulated (replace)
 *  - Partial overlap: end of accumulated matches start of new text (merge)
 */
function deduplicateAndAppend(accumulated: string, newText: string): string {
  // Suffix duplicate — accumulated already ends with this text
  if (accumulated.endsWith(newText)) return accumulated;

  // Cumulative text — new text is a superset starting with what we have
  if (newText.length > accumulated.length && newText.startsWith(accumulated)) {
    return newText;
  }

  // Partial overlap — find longest suffix of accumulated that equals a prefix of newText
  const maxOverlap = Math.min(accumulated.length, newText.length);
  for (let i = maxOverlap; i >= 10; i--) {
    if (accumulated.slice(-i) === newText.slice(0, i)) {
      return accumulated + newText.slice(i);
    }
  }

  // No overlap, normal append
  return accumulated + newText;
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
      if (!text) continue;

      // Exact duplicate — skip entirely
      if (text === accumulatedTextRef.current) continue;

      const merged = deduplicateAndAppend(accumulatedTextRef.current, text);

      // If nothing changed after dedup, this was a pure duplicate — skip
      if (merged === accumulatedTextRef.current) continue;

      accumulatedTextRef.current = merged;

      callbacks.onMessageUpdate({
        type: "ai",
        content: accumulatedTextRef.current.trim(),
        id: aiMessageId,
        timestamp: new Date(),
      });
    }
  }
}
