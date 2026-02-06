"use client";

import { useState, useCallback, useEffect } from "react";
import { createSessionAction } from "@/lib/actions/session-actions";

export function useSession() {
  const [sessionId, setSessionId] = useState<string>("");
  const [userId, setUserId] = useState<string>("");

  // Load saved userId from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("text2sql_userId");
    if (saved) {
      setUserId(saved);
    }
  }, []);

  const handleUserIdChange = useCallback((newUserId: string) => {
    setUserId(newUserId);
  }, []);

  const handleUserIdConfirm = useCallback((confirmedUserId: string) => {
    setUserId(confirmedUserId);
    localStorage.setItem("text2sql_userId", confirmedUserId);
  }, []);

  const handleSessionSwitch = useCallback(
    (newSessionId: string) => {
      if (!userId || newSessionId === sessionId) return;
      setSessionId(newSessionId);
    },
    [userId, sessionId]
  );

  const handleCreateNewSession = useCallback(
    async (sessionUserId: string) => {
      if (!sessionUserId) {
        throw new Error("User ID is required to create a session");
      }

      const result = await createSessionAction(sessionUserId);

      if (result.success && result.sessionId) {
        setSessionId(result.sessionId);
      } else {
        throw new Error(result.error || "Session creation failed");
      }
    },
    []
  );

  return {
    sessionId,
    userId,
    handleUserIdChange,
    handleUserIdConfirm,
    handleSessionSwitch,
    handleCreateNewSession,
  };
}
