import { NextRequest } from "next/server";
import { getEndpointForPath, getAuthHeaders, getAdkAppName } from "@/lib/config";

// GET /api/sessions?userId=xxx - list all sessions for a user
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const userId = request.nextUrl.searchParams.get("userId");
    if (!userId) {
      return Response.json(
        { error: "userId query parameter is required" },
        { status: 400 }
      );
    }

    const appName = getAdkAppName();
    const endpoint = getEndpointForPath(
      `/apps/${appName}/users/${userId}/sessions`
    );

    const authHeaders = await getAuthHeaders();
    const response = await fetch(endpoint, {
      method: "GET",
      headers: authHeaders,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return Response.json(
        { error: `Backend error: ${response.status} ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return Response.json(data);
  } catch (error) {
    console.error("[sessions] Error listing sessions:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
