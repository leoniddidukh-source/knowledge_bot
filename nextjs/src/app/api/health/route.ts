import { getEndpointForPath, getAuthHeaders } from "@/lib/config";

export async function GET(): Promise<Response> {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(getEndpointForPath("/list-apps"), {
      method: "GET",
      headers: authHeaders,
      signal: AbortSignal.timeout(10000),
    });

    if (response.ok) {
      const apps = await response.json();
      return Response.json({ status: "healthy", apps });
    }
    return Response.json(
      { status: "unhealthy", error: "Agent not responding" },
      { status: 503 }
    );
  } catch (error) {
    return Response.json(
      {
        status: "unhealthy",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 503 }
    );
  }
}
