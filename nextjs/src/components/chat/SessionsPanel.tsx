"use client";

import { useState, useEffect, useCallback } from "react";
import { X, MessageSquare, Loader2, ArrowRightToLine } from "lucide-react";
import { useChatContext } from "./ChatProvider";
import { listSessions, getSession } from "@/lib/api";
import type { AdkSession } from "@/lib/types";

interface PreviewMessage {
  id: string;
  role: string;
  text: string;
}

interface SessionsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SessionsPanel({ isOpen, onClose }: SessionsPanelProps) {
  const { userId, sessionId, messages, handleSessionSwitch, clearMessages } =
    useChatContext();

  const [sessions, setSessions] = useState<AdkSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );
  const [previewMessages, setPreviewMessages] = useState<PreviewMessage[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Auto-select active session when panel opens
  useEffect(() => {
    if (isOpen && sessionId) {
      setSelectedSessionId(sessionId);
    }
  }, [isOpen, sessionId]);

  // Fetch sessions when panel opens
  useEffect(() => {
    if (isOpen && userId) {
      setIsLoadingSessions(true);
      listSessions(userId)
        .then((data) => {
          const sorted = [...data].sort((a, b) => {
            const ta = a.last_update_time
              ? new Date(a.last_update_time).getTime()
              : 0;
            const tb = b.last_update_time
              ? new Date(b.last_update_time).getTime()
              : 0;
            return tb - ta;
          });
          setSessions(sorted);
        })
        .finally(() => setIsLoadingSessions(false));
    }
  }, [isOpen, userId]);

  // Build preview messages: use context for active session, fetch for others
  useEffect(() => {
    if (!selectedSessionId) {
      setPreviewMessages([]);
      return;
    }

    // Active session: use messages from context
    if (selectedSessionId === sessionId) {
      const msgs: PreviewMessage[] = messages.map((m) => ({
        id: m.id,
        role: m.type === "human" ? "user" : "model",
        text: m.content,
      }));
      setPreviewMessages(msgs);
      return;
    }

    // Other session: fetch from backend
    setIsLoadingPreview(true);
    setPreviewMessages([]);
    getSession(selectedSessionId, userId).then((data) => {
      if (data && data.events && Array.isArray(data.events)) {
        const msgs: PreviewMessage[] = [];
        let idx = 0;
        for (const event of data.events as Array<Record<string, unknown>>) {
          const content = event.content as
            | Record<string, unknown>
            | undefined;
          if (content?.parts && Array.isArray(content.parts)) {
            for (const part of content.parts as Array<
              Record<string, unknown>
            >) {
              if (
                part.text &&
                typeof part.text === "string" &&
                !part.thought
              ) {
                msgs.push({
                  id: `preview-${idx++}`,
                  role:
                    (content.role as string) ||
                    (event.author as string) ||
                    "unknown",
                  text: part.text,
                });
              }
            }
          }
        }
        setPreviewMessages(msgs);
      }
      setIsLoadingPreview(false);
    });
  }, [selectedSessionId, sessionId, messages, userId]);

  // Handle clicking a session in the list
  const handleSelectSession = useCallback(
    (id: string) => {
      setSelectedSessionId(id === selectedSessionId ? null : id);
    },
    [selectedSessionId]
  );

  // Switch to a session
  const handleSwitch = useCallback(
    (targetSessionId: string) => {
      handleSessionSwitch(targetSessionId);
      clearMessages();
      onClose();
    },
    [handleSessionSwitch, clearMessages, onClose]
  );

  // Scroll to a message in the main chat (only works for active session)
  const handleMessageClick = useCallback(
    (msgId: string) => {
      if (selectedSessionId !== sessionId) return;
      const el = document.getElementById(`msg-${msgId}`);
      if (el) {
        onClose();
        // Small delay to let the panel close before scrolling
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          // Brief highlight effect
          el.classList.add("bg-indigo-50");
          setTimeout(() => el.classList.remove("bg-indigo-50"), 1500);
        }, 150);
      }
    },
    [selectedSessionId, sessionId, onClose]
  );

  const isActiveSelected = selectedSessionId === sessionId;

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div
        className={`fixed inset-y-0 left-0 w-80 bg-white border-r border-slate-200 shadow-xl z-50
          flex flex-col transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-slate-900">Sessions</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200 rounded transition-colors"
          >
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        {/* Upper: Session List */}
        <div className="overflow-y-auto min-h-0 max-h-[45%] border-b border-slate-200">
          {!userId ? (
            <div className="p-4 text-sm text-slate-500 text-center">
              Create a session first to see your session history.
            </div>
          ) : isLoadingSessions ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-4 text-sm text-slate-500 text-center">
              No sessions found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {sessions.map((s) => {
                const isActive = s.id === sessionId;
                const isSelected = s.id === selectedSessionId;
                return (
                  <div
                    key={s.id}
                    className={`px-4 py-3 cursor-pointer transition-colors
                      ${isSelected ? "bg-indigo-50 border-l-2 border-indigo-500" : "border-l-2 border-transparent hover:bg-slate-50"}`}
                    onClick={() => handleSelectSession(s.id)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-slate-700 truncate max-w-[180px]">
                        {s.id.length > 20
                          ? `${s.id.substring(0, 8)}...${s.id.substring(s.id.length - 8)}`
                          : s.id}
                      </span>
                      {isActive && (
                        <span className="text-[10px] font-medium text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded">
                          Active
                        </span>
                      )}
                    </div>
                    {s.last_update_time && (
                      <p className="text-[11px] text-slate-400 mt-1">
                        {new Date(
                          parseFloat(s.last_update_time) * 1000
                        ).toLocaleString()}
                      </p>
                    )}
                    {!isActive && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSwitch(s.id);
                        }}
                        className="mt-1.5 flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-500 transition-colors"
                      >
                        <ArrowRightToLine className="h-3 w-3" />
                        Switch to this session
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Lower: Messages List */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex-shrink-0">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Messages
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
            {!selectedSessionId ? (
              <p className="text-xs text-slate-400 text-center py-4">
                Select a session to see messages.
              </p>
            ) : isLoadingPreview ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              </div>
            ) : previewMessages.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No messages in this session.
              </p>
            ) : (
              previewMessages.map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => handleMessageClick(msg.id)}
                  className={`text-xs p-2 rounded-lg transition-colors ${
                    msg.role === "user"
                      ? "bg-indigo-50 text-indigo-900 ml-4"
                      : "bg-slate-100 text-slate-700 mr-4"
                  } ${isActiveSelected ? "cursor-pointer hover:ring-2 hover:ring-indigo-300" : ""}`}
                >
                  <span className="font-medium text-[10px] uppercase text-slate-400 block mb-0.5">
                    {msg.role === "user" ? "You" : "AI"}
                  </span>
                  <span className="line-clamp-3">{msg.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
