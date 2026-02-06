import { getEndpointForPath, getAuthHeaders } from "@/lib/config";

function getAdkAppName(): string {
  return process.env.ADK_APP_NAME || "text2sql_agent";
}

export interface SessionCreationResult {
  success: boolean;
  sessionId?: string;
  error?: string;
}

export async function createSessionOnBackend(
  userId: string
): Promise<SessionCreationResult> {
  const appName = getAdkAppName();
  const endpoint = getEndpointForPath(
    `/apps/${appName}/users/${userId}/sessions`
  );

  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        error: `Backend error: ${response.status} ${errorText}`,
      };
    }

    const data = await response.json();
    if (!data.id) {
      return { success: false, error: "Backend did not return a session ID" };
    }

    return { success: true, sessionId: data.id };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
