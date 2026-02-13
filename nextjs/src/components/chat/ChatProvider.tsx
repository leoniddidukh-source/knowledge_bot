"use client";

import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/hooks/useSession";
import { useMessages } from "@/hooks/useMessages";
import { useStreaming } from "@/hooks/useStreaming";
import type { Message, ProcessedEvent } from "@/lib/types";
import { checkBackendHealth } from "@/lib/api";

export interface ChatContextValue {
  userId: string;
  sessionId: string;
  messages: Message[];
  messageEvents: Map<string, ProcessedEvent[]>;
  isLoading: boolean;
  isHealthy: boolean;
  currentAgent: string;
  handleUserIdChange: (id: string) => void;
  handleUserIdConfirm: (id: string) => void;
  handleCreateNewSession: (userId: string) => Promise<void>;
  handleSessionSwitch: (sessionId: string) => void;
  handleSubmit: (query: string) => Promise<void>;
  clearMessages: () => void;
  scrollAreaRef: React.RefObject<HTMLDivElement | null>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const [isHealthy, setIsHealthy] = useState(false);

  const {
    userId,
    sessionId,
    handleUserIdChange,
    handleUserIdConfirm,
    handleSessionSwitch,
    handleCreateNewSession,
  } = useSession();

  const {
    messages,
    messageEvents,
    addMessage,
    setMessages,
    clearMessages,
    setMessageEvents,
  } = useMessages();

  const { isLoading, currentAgent, startStream } = useStreaming();

  // Health check on mount
  useEffect(() => {
    checkBackendHealth().then(setIsHealthy);
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = useCallback(
    async (query: string) => {
      if (!query.trim() || !userId || !sessionId) return;

      const userMessage: Message = {
        type: "human",
        content: query,
        id: `user-${Date.now()}`,
        timestamp: new Date(),
      };
      addMessage(userMessage);

      const aiMessageId = `ai-${Date.now()}`;

      await startStream(
        { message: query.trim(), userId, sessionId },
        (message: Message) => {
          setMessages((prev) => {
            const existing = prev.find((m) => m.id === message.id);
            if (existing) {
              return prev.map((m) => (m.id === message.id ? { ...existing, ...message } : m));
            }
            return [...prev, { ...message, timestamp: message.timestamp || new Date() }];
          });
        },
        (messageId: string, event: ProcessedEvent) => {
          setMessageEvents((prev) => {
            const newMap = new Map(prev);
            const existing = newMap.get(messageId) || [];
            newMap.set(messageId, [...existing, event]);
            return newMap;
          });
        },
        aiMessageId
      );
    },
    [userId, sessionId, addMessage, startStream, setMessages, setMessageEvents]
  );

  return (
    <ChatContext.Provider
      value={{
        userId,
        sessionId,
        messages,
        messageEvents,
        isLoading,
        isHealthy,
        currentAgent,
        handleUserIdChange,
        handleUserIdConfirm,
        handleCreateNewSession,
        handleSessionSwitch,
        handleSubmit,
        clearMessages,
        scrollAreaRef,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
}
