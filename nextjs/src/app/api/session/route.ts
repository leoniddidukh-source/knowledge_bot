import { NextRequest } from "next/server";
import { getEndpointForPath, getAuthHeaders, getAdkAppName } from "@/lib/config";

// POST /api/session - create a session via ADK backend
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = await request.json();
    const userId = body.userId || "u_123";
    const appName = getAdkAppName();

    const sessionEndpoint = getEndpointForPath(
      `/apps/${appName}/users/${userId}/sessions`
    );

    const authHeaders = await getAuthHeaders();

    console.log(`[session] Creating session for user: ${userId}`);

    const response = await fetch(sessionEndpoint, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify(body.state || {}),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return Response.json(
        { success: false, error: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    const sessionId = data.id;

    console.log(`[session] Created: ${sessionId}`);

    return Response.json({
      success: true,
      sessionId,
      userId,
      appName,
    });
  } catch (error) {
    console.error("[session] Error:", error);
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
