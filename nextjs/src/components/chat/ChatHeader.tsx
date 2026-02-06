"use client";

import { useChatContext } from "./ChatProvider";
import { Bot, Plus, Trash2 } from "lucide-react";

export function ChatHeader() {
  const {
    userId,
    sessionId,
    isHealthy,
    currentAgent,
    handleUserIdConfirm,
    handleCreateNewSession,
    clearMessages,
  } = useChatContext();

  const handleNewSession = async () => {
    if (!userId) {
      const id = prompt("Enter your user ID:", "u_123");
      if (!id) return;
      handleUserIdConfirm(id);
      try {
        await handleCreateNewSession(id);
      } catch (e) {
        alert(`Failed: ${e instanceof Error ? e.message : e}`);
      }
      return;
    }
    try {
      await handleCreateNewSession(userId);
      clearMessages();
    } catch (e) {
      alert(`Failed: ${e instanceof Error ? e.message : e}`);
    }
  };

  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
          <Bot className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Text2SQL Agent</h1>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <span
                className={`w-2 h-2 rounded-full ${
                  isHealthy ? "bg-green-500" : "bg-red-500"
                }`}
              />
              {isHealthy ? "Connected" : "Disconnected"}
            </span>
            {currentAgent && <span>Agent: {currentAgent}</span>}
            {userId && <span>User: {userId}</span>}
            {sessionId && (
              <span className="font-mono">
                Session: {sessionId.substring(0, 12)}...
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleNewSession}
          className="flex items-center gap-1.5 px-3 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Session
        </button>
        <button
          onClick={clearMessages}
          className="flex items-center gap-1.5 px-3 py-2 text-sm bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          Clear
        </button>
      </div>
    </header>
  );
}
