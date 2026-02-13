// Client-side API functions

import type { AdkSession } from "@/lib/types";

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) return false;
    const data = await response.json();
    return data.status === "healthy";
  } catch {
    return false;
  }
}

export async function listApps(): Promise<string[]> {
  try {
    const response = await fetch("/api/apps");
    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
}

export async function createSession(userId: string): Promise<{
  success: boolean;
  sessionId?: string;
  error?: string;
}> {
  try {
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    return await response.json();
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function sendChatMessage(request: {
  message: string;
  userId: string;
  sessionId: string;
}): Promise<Response> {
  const response = await fetch("/api/run_sse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to send message: ${response.status} ${response.statusText}`);
  }

  return response;
}

export async function listSessions(userId: string): Promise<AdkSession[]> {
  try {
    const response = await fetch(`/api/sessions?userId=${encodeURIComponent(userId)}`);
    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
}

export async function getSession(
  sessionId: string,
  userId: string
): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}?userId=${encodeURIComponent(userId)}`
    );
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}
