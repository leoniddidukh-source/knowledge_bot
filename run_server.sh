#!/bin/bash
# Run the Text2SQL agent backend server locally

set -e

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

export GOOGLE_CLOUD_PROJECT="hotcode-erp"
export PORT=8000

echo "Starting Text2SQL Agent Backend Server..."
echo "Project: $GOOGLE_CLOUD_PROJECT"
echo "Port: $PORT"
echo "Agent Directory: $SCRIPT_DIR"
echo ""
echo "API will be available at: http://localhost:$PORT"
echo "Press Ctrl+C to stop the server"
echo ""

# Run the ADK API server, pointing to the current agent directory
cd "$SCRIPT_DIR/.."
python3 -m google.adk.cli api_server --port $PORT vertex_ai_agents
