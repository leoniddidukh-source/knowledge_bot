#!/bin/bash
# Test the Text2SQL agent API

PORT=8000
AGENT_NAME="vertex_ai_agents"

echo "Testing Text2SQL Agent API..."
echo ""

# Test 1: List available agents
echo "1. Listing available agents:"
curl -s "http://localhost:${PORT}/agents" | python3 -m json.tool || echo "Failed to connect. Is the server running?"
echo ""
echo ""

# Test 2: Send a query to the agent
echo "2. Sending test query: 'Show me all offers'"
curl -s -X POST "http://localhost:${PORT}/agents/${AGENT_NAME}/query" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Show me all offers",
    "session_id": "test-session-123"
  }' | python3 -m json.tool || echo "Failed"
echo ""
echo ""

# Alternative endpoint format (if the above doesn't work)
echo "3. Alternative: Using /chat endpoint"
curl -s -X POST "http://localhost:${PORT}/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Show me 5 offers",
    "agent": "vertex_ai_agents"
  }' | python3 -m json.tool || echo "Failed"
echo ""
