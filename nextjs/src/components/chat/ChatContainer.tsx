"use client";

import { ChatHeader } from "./ChatHeader";
import { ChatContent } from "./ChatContent";
import { ChatInput } from "./ChatInput";

export function ChatContainer() {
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
    </div>
  );
}
