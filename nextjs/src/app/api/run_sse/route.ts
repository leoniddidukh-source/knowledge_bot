import { NextRequest } from "next/server";
import { getEndpointForPath, getAuthHeaders, getAdkAppName } from "@/lib/config";

export const maxDuration = 300;

const SSE_HEADERS = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache",
  Connection: "keep-alive",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
} as const;

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = await request.json();
    const { message, userId, sessionId } = body as {
      message?: string;
      userId?: string;
      sessionId?: string;
    };

    if (!message?.trim() || !userId?.trim() || !sessionId?.trim()) {
      return Response.json(
        { error: "message, userId, and sessionId are required" },
        { status: 400 }
      );
    }

    const payload = {
      appName: getAdkAppName(),
      userId,
      sessionId,
      newMessage: {
        parts: [{ text: message }],
        role: "user" as const,
      },
      streaming: true,
    };

    const backendUrl = getEndpointForPath("/run_sse");
    const authHeaders = await getAuthHeaders();

    console.log(
      `[run_sse] Session: ${sessionId}, User: ${userId}, Message: ${message.substring(0, 50)}...`
    );
    console.log(`[run_sse] Forwarding to: ${backendUrl}`);

    const response = await fetch(backendUrl, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[run_sse] Backend error: ${response.status} ${errorText}`);
      return Response.json(
        { error: `Backend error: ${response.status} ${response.statusText}` },
        { status: response.status }
      );
    }

    if (!response.body) {
      return Response.json(
        { error: "No response body for streaming" },
        { status: 500 }
      );
    }

    console.log(`[run_sse] Streaming response, status: ${response.status}`);

    return new Response(response.body, {
      status: 200,
      headers: SSE_HEADERS,
    });
  } catch (error) {
    console.error("[run_sse] Error:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
