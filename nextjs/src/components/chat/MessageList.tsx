"use client";

import { MessageItem } from "./MessageItem";
import { Bot, Loader2 } from "lucide-react";
import type { Message, ProcessedEvent } from "@/lib/types";

interface MessageListProps {
  messages: Message[];
  messageEvents?: Map<string, ProcessedEvent[]>;
  isLoading?: boolean;
  scrollAreaRef?: React.RefObject<HTMLDivElement | null>;
}

export function MessageList({
  messages,
  messageEvents,
  isLoading = false,
  scrollAreaRef,
}: MessageListProps) {
  if (messages.length === 0) {
    return (
      <div
        ref={scrollAreaRef}
        className="flex-1 overflow-y-auto px-4 py-6 flex items-center justify-center"
      >
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl flex items-center justify-center">
            <Bot className="h-8 w-8 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 mb-2">
              Welcome to Text2SQL Agent
            </h2>
            <p className="text-slate-500 text-sm max-w-md">
              Ask questions about your data in natural language. I&apos;ll convert
              them to SQL queries and show you the results.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {["Show me 5 offers", "How many materials are there?", "List all procurements", "Show transport records"].map(
              (example) => (
                <span
                  key={example}
                  className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-full text-slate-600 cursor-default"
                >
                  {example}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={scrollAreaRef} className="flex-1 overflow-y-auto px-4 py-6">
      <div className="space-y-6 max-w-4xl mx-auto w-full">
        {messages.map((message, index) => (
          <MessageItem
            key={message.id}
            message={message}
            messageEvents={messageEvents}
            isLoading={isLoading && index === messages.length - 1}
          />
        ))}

        {isLoading &&
          messages.length > 0 &&
          messages[messages.length - 1].type === "human" && (
            <div className="flex items-start gap-3 max-w-[90%]">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                  <span className="text-sm text-slate-500">Thinking...</span>
                </div>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
