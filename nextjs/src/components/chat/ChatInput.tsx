"use client";

import { useState, useCallback, useRef } from "react";
import { Send, Loader2 } from "lucide-react";
import { useChatContext } from "./ChatProvider";

export function ChatInput() {
  const { handleSubmit, isLoading, userId, sessionId } = useChatContext();
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const onSubmit = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    if (!userId || !sessionId) {
      alert("Please create a session first (click New Session).");
      return;
    }

    const message = input.trim();
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      await handleSubmit(message);
    } catch (error) {
      console.error("Submit error:", error);
    }
  }, [input, isLoading, userId, sessionId, handleSubmit]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  const autoResize = (textarea: HTMLTextAreaElement) => {
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + "px";
  };

  return (
    <div className="border-t border-slate-200 bg-white/95 backdrop-blur-md p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-end gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              autoResize(e.target);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              !userId || !sessionId
                ? "Create a session first..."
                : "Ask a question about your data..."
            }
            disabled={isLoading || !userId || !sessionId}
            rows={1}
            className="flex-1 bg-transparent text-slate-900 placeholder-slate-400 outline-none resize-none text-sm leading-relaxed min-h-[24px] max-h-[200px] disabled:opacity-50"
          />
          <button
            onClick={onSubmit}
            disabled={isLoading || !input.trim() || !userId || !sessionId}
            className="flex items-center justify-center w-9 h-9 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 disabled:opacity-50 text-white rounded-lg transition-colors flex-shrink-0"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
