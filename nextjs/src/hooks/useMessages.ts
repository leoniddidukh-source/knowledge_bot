"use client";

import { useState, useCallback } from "react";
import type { Message, ProcessedEvent } from "@/lib/types";

export function useMessages() {
  const [messages, setMessagesState] = useState<Message[]>([]);
  const [messageEvents, setMessageEventsState] = useState<
    Map<string, ProcessedEvent[]>
  >(new Map());

  const addMessage = useCallback((message: Message) => {
    setMessagesState((prev) => [...prev, message]);
  }, []);

  const setMessages = useCallback(
    (messagesOrUpdater: Message[] | ((prev: Message[]) => Message[])) => {
      setMessagesState(messagesOrUpdater);
    },
    []
  );

  const clearMessages = useCallback(() => {
    setMessagesState([]);
    setMessageEventsState(new Map());
  }, []);

  const setMessageEvents = useCallback(
    (
      updater:
        | Map<string, ProcessedEvent[]>
        | ((prev: Map<string, ProcessedEvent[]>) => Map<string, ProcessedEvent[]>)
    ) => {
      setMessageEventsState(updater);
    },
    []
  );

  return {
    messages,
    messageEvents,
    addMessage,
    setMessages,
    clearMessages,
    setMessageEvents,
  };
}
