"use client";

import { useChatContext } from "./ChatProvider";
import { MessageList } from "./MessageList";

export function ChatContent() {
  const { messages, messageEvents, isLoading, scrollAreaRef } = useChatContext();

  return (
    <MessageList
      messages={messages}
      messageEvents={messageEvents}
      isLoading={isLoading}
      scrollAreaRef={scrollAreaRef}
    />
  );
}
