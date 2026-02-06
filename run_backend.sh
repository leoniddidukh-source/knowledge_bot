#!/bin/bash
# Run the Text2SQL agent backend server locally using ADK API server

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
export GOOGLE_CLOUD_PROJECT="hotcode-erp"
export GCP_PROJECT_ID="hotcode-erp"  # Used by BigQuery tools
export PORT=8000

echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Text2SQL Agent - Backend Server (Local)            ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Configuration:${NC}"
echo "  Project: $GOOGLE_CLOUD_PROJECT"
echo "  Port: $PORT"
echo "  Agent: text2sql_agent"
echo ""
echo -e "${GREEN}API will be available at:${NC} http://localhost:$PORT"
echo ""
echo -e "${BLUE}Starting server... Press Ctrl+C to stop${NC}"
echo ""

# Run the ADK API server from the parent directory
# The server expects a directory containing agent subdirectories
cd "$(dirname "$0")"
python3 -m google.adk.cli api_server --port $PORT .
