import type { ParsedSSEData } from "@/lib/types";

export function extractDataFromSSE(data: string): ParsedSSEData {
  try {
    const parsed = JSON.parse(data);

    const textParts: string[] = [];
    const thoughtParts: string[] = [];
    let agent = "";
    let functionCall = undefined;
    let functionResponse = undefined;

    if (parsed.content?.parts) {
      for (const part of parsed.content.parts) {
        if (part.text && !part.thought) {
          textParts.push(part.text);
        }
        if (part.text && part.thought) {
          thoughtParts.push(part.text);
        }
        if (part.function_call) {
          functionCall = part.function_call;
        }
        if (part.function_response) {
          functionResponse = part.function_response;
        }
      }
    }

    if (parsed.author) {
      agent = parsed.author;
    }

    return { textParts, thoughtParts, agent, functionCall, functionResponse };
  } catch {
    return { textParts: [], thoughtParts: [], agent: "" };
  }
}
