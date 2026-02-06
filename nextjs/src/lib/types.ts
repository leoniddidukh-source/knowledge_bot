// ADK event types
export interface AdkEvent {
  id?: string;
  author?: string;
  content?: {
    parts: AdkPart[];
    role?: "user" | "model";
  };
  actions?: {
    stateDelta?: Record<string, unknown>;
  };
  invocationId?: string;
  timestamp?: number;
  partial?: boolean;
  turnComplete?: boolean;
  errorCode?: string;
  errorMessage?: string;
}

export interface AdkPart {
  text?: string;
  thought?: boolean;
  function_call?: {
    name: string;
    args: Record<string, unknown>;
    id: string;
  };
  function_response?: {
    name: string;
    response: Record<string, unknown>;
    id: string;
  };
}

// Chat message for UI
export interface Message {
  id: string;
  type: "human" | "ai";
  content: string;
  timestamp: Date;
}

// Processed timeline event (tool calls, thoughts, etc.)
export interface ProcessedEvent {
  title: string;
  data?: Record<string, unknown>;
}

// ADK Session
export interface AdkSession {
  id: string;
  app_name: string;
  user_id: string;
  state: Record<string, unknown> | null;
  last_update_time: string | null;
}

// SSE streaming types
export interface ParsedSSEData {
  textParts: string[];
  thoughtParts: string[];
  agent: string;
  functionCall?: {
    name: string;
    args: Record<string, unknown>;
    id: string;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
    id: string;
  };
}

export interface StreamProcessingCallbacks {
  onMessageUpdate: (message: Message) => void;
  onEventUpdate: (messageId: string, event: ProcessedEvent) => void;
}
