"use client";

import { useState } from "react";
import { PanelLeftOpen } from "lucide-react";
import { ChatHeader } from "./ChatHeader";
import { ChatContent } from "./ChatContent";
import { ChatInput } from "./ChatInput";
import { SessionsPanel } from "./SessionsPanel";

export function ChatContainer() {
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-white">
      <div className="flex-shrink-0">
        <ChatHeader />
      </div>
      <div className="flex-1 min-h-0 flex flex-col">
        <ChatContent />
      </div>
      <div className="flex-shrink-0">
        <ChatInput />
      </div>

      {/* Sessions panel toggle button */}
      <button
        onClick={() => setIsPanelOpen(true)}
        className="fixed bottom-4 left-4 z-30 p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-lg transition-all hover:scale-105"
        title="Open sessions"
      >
        <PanelLeftOpen className="h-5 w-5" />
      </button>

      {/* Sessions panel */}
      <SessionsPanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
      />
    </div>
  );
}
