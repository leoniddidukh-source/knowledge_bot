#!/bin/bash
# Test script to verify the ADK backend API is working

set -e

PORT=${1:-8000}
BACKEND_URL="http://localhost:${PORT}"

echo "Testing ADK Backend API at ${BACKEND_URL}"
echo ""

# Test 1: Check if server is running
echo "1. Testing root endpoint..."
curl -s "${BACKEND_URL}/" -o /dev/null -w "Status: %{http_code}\n" || echo "Server not responding"
echo ""

# Test 2: List available apps
echo "2. Listing available apps..."
curl -s "${BACKEND_URL}/apps" | python3 -m json.tool || echo "Failed to list apps"
echo ""

# Test 3: Check OpenAPI docs
echo "3. OpenAPI documentation available at:"
echo "   ${BACKEND_URL}/docs"
echo ""

# Test 4: Try to send a test message
echo "4. Sending test message..."
SESSION_ID="test_session_$(date +%s)"
curl -X POST "${BACKEND_URL}/apps/text2sql_agent/users/test-user/sessions/${SESSION_ID}/run_sse" \
  -H "Content-Type: application/json" \
  -d '{
    "new_message": {
      "role": "user",
      "parts": [{"text": "How many offers are there?"}]
    }
  }' 2>&1 | head -20

echo ""
echo ""
echo "Test complete!"
echo ""
echo "If you see errors, make sure:"
echo "  1. The backend is running: ./run_backend.sh"
echo "  2. The agent is properly configured in text2sql_agent/"
echo "  3. Google Cloud credentials are set up"
