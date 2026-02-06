import { getEndpointForPath, getAuthHeaders, getAdkAppName } from "@/lib/config";

export async function GET(): Promise<Response> {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(getEndpointForPath("/list-apps"), {
      method: "GET",
      headers: authHeaders,
    });

    if (response.ok) {
      const data = await response.json();
      return Response.json(data);
    }
    return Response.json([getAdkAppName()]);
  } catch (error) {
    console.error("Error listing apps:", error);
    return Response.json([getAdkAppName()]);
  }
}
