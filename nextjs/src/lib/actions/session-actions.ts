"use server";

import {
  createSessionOnBackend,
  SessionCreationResult,
} from "@/lib/services/session-service";

export async function createSessionAction(
  userId: string
): Promise<SessionCreationResult> {
  try {
    console.log(`[session-action] Creating session for userId: ${userId}`);
    const result = await createSessionOnBackend(userId);
    console.log(`[session-action] Result:`, result);
    return result;
  } catch (error) {
    console.error("[session-action] Error:", error);
    return {
      success: false,
      sessionId: "",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
