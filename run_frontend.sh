#!/bin/bash
# Run the Text2SQL UI frontend locally using npm

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
export PORT=3000
export AGENT_URL="http://localhost:8000"
export GOOGLE_CLOUD_PROJECT="hotcode-erp"

echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Text2SQL Agent - Frontend UI (Local)               ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Configuration:${NC}"
echo "  UI Port: $PORT"
echo "  Backend URL: $AGENT_URL"
echo "  Project: $GOOGLE_CLOUD_PROJECT"
echo ""
echo -e "${YELLOW}⚠️  Make sure the backend is running first!${NC}"
echo -e "${YELLOW}   Run: ./run_backend.sh in another terminal${NC}"
echo ""
echo -e "${GREEN}UI will be available at:${NC} http://localhost:$PORT"
echo ""
echo -e "${BLUE}Starting server... Press Ctrl+C to stop${NC}"
echo ""

# Change to UI directory
cd "$(dirname "$0")/ui"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing dependencies...${NC}"
    npm install
    echo ""
fi

# Start the server
npm start
