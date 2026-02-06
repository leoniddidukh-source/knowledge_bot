"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User } from "lucide-react";
import type { Message, ProcessedEvent } from "@/lib/types";

interface MessageItemProps {
  message: Message;
  messageEvents?: Map<string, ProcessedEvent[]>;
  isLoading?: boolean;
}

export function MessageItem({
  message,
  messageEvents,
  isLoading = false,
}: MessageItemProps) {
  const events = messageEvents?.get(message.id) || [];

  if (message.type === "human") {
    return (
      <div className="flex items-start justify-end gap-3 max-w-[85%] ml-auto">
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white p-4 rounded-2xl rounded-tr-sm shadow-sm">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.content}
          </ReactMarkdown>
        </div>
        <div className="flex-shrink-0 w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
          <User className="h-4 w-4 text-white" />
        </div>
      </div>
    );
  }

  // AI message
  return (
    <div className="flex items-start gap-3 max-w-[90%]">
      <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center">
        <Bot className="h-4 w-4 text-white" />
      </div>
      <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm p-4 shadow-sm">
        {/* Tool calls / events */}
        {events.length > 0 && (
          <div className="mb-3 space-y-1">
            {events.map((event, i) => (
              <div
                key={i}
                className="text-xs text-slate-500 bg-slate-100 border border-slate-200 rounded px-2 py-1"
              >
                {event.title}
              </div>
            ))}
          </div>
        )}

        {/* Message content */}
        {message.content ? (
          <div className="prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        ) : isLoading ? (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-sm text-slate-500">Thinking...</span>
          </div>
        ) : (
          <span className="text-sm text-slate-400">No content</span>
        )}

        {/* Timestamp */}
        <div className="mt-2 pt-2 border-t border-slate-200">
          <span className="text-xs text-slate-400">
            {message.timestamp instanceof Date
              ? message.timestamp.toLocaleTimeString()
              : new Date(message.timestamp).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </div>
  );
}
