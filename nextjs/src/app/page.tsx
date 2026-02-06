import { Suspense } from "react";
import { ChatProvider } from "@/components/chat/ChatProvider";
import { ChatContainer } from "@/components/chat/ChatContainer";

export default function HomePage() {
  return (
    <div className="flex flex-col h-screen">
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-screen text-slate-500">
            Loading chat...
          </div>
        }
      >
        <ChatProvider>
          <ChatContainer />
        </ChatProvider>
      </Suspense>
    </div>
  );
}
