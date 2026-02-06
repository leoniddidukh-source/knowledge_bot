// Server-side configuration for ADK backend
const AGENT_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const ADK_APP_NAME = process.env.ADK_APP_NAME || "text2sql_agent";

export function getBackendUrl(): string {
  return AGENT_URL;
}

export function getAdkAppName(): string {
  return ADK_APP_NAME;
}

export function getEndpointForPath(path: string): string {
  return `${AGENT_URL}${path}`;
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.GOOGLE_GENAI_USE_VERTEXAI
  ) {
    try {
      const { GoogleAuth } = await import("google-auth-library");
      const auth = new GoogleAuth();
      const client = await auth.getIdTokenClient(AGENT_URL);
      const token = await client.idTokenProvider.fetchIdToken(AGENT_URL);
      headers["Authorization"] = `Bearer ${token}`;
    } catch {
      console.log("Running without authentication");
    }
  }

  return headers;
}
