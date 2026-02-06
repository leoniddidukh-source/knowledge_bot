"use client";

import { useState, useCallback, useRef } from "react";
import type { Message, ProcessedEvent } from "@/lib/types";
import { sendChatMessage } from "@/lib/api";
import { processSseEventData } from "@/lib/streaming/stream-processor";

export function useStreaming() {
  const [isLoading, setIsLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState("");
  const accumulatedTextRef = useRef("");
  const currentAgentRef = useRef("");

  const startStream = useCallback(
    async (
      payload: { message: string; userId: string; sessionId: string },
      onMessageUpdate: (message: Message) => void,
      onEventUpdate: (messageId: string, event: ProcessedEvent) => void,
      aiMessageId: string
    ) => {
      setIsLoading(true);
      accumulatedTextRef.current = "";
      currentAgentRef.current = "";

      try {
        const response = await sendChatMessage(payload);

        if (!response.body) {
          throw new Error("No response body");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data:")) continue;

            const jsonStr = line.substring(5).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;

            processSseEventData(
              jsonStr,
              aiMessageId,
              { onMessageUpdate, onEventUpdate },
              accumulatedTextRef,
              currentAgentRef,
              setCurrentAgent
            );
          }
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return { isLoading, currentAgent, startStream };
}
