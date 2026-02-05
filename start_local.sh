#!/bin/bash
# Start both backend and frontend servers locally

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Text2SQL Agent - Local Development                 ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping servers...${NC}"
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    exit 0
}

trap cleanup INT TERM

# Check if required commands exist
command -v python3 >/dev/null 2>&1 || { echo -e "${RED}Error: python3 is required but not installed.${NC}" >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo -e "${RED}Error: node is required but not installed.${NC}" >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo -e "${RED}Error: npm is required but not installed.${NC}" >&2; exit 1; }

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo -e "${GREEN}1. Installing UI dependencies...${NC}"
cd "$SCRIPT_DIR/ui"
if [ ! -d "node_modules" ]; then
    npm install
else
    echo "   Dependencies already installed"
fi
echo ""

echo -e "${GREEN}2. Starting Backend Server (port 8000)...${NC}"
cd "$SCRIPT_DIR"
./run_backend.sh > /tmp/text2sql-backend.log 2>&1 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
echo "   Logs: /tmp/text2sql-backend.log"
echo ""

# Wait for backend to start
echo -e "${YELLOW}   Waiting for backend to start...${NC}"
sleep 5
echo ""

echo -e "${GREEN}3. Starting Frontend Server (port 3000)...${NC}"
cd "$SCRIPT_DIR"
./run_frontend.sh > /tmp/text2sql-frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"
echo "   Logs: /tmp/text2sql-frontend.log"
echo ""

# Wait for frontend to start
echo -e "${YELLOW}   Waiting for frontend to start...${NC}"
sleep 3
echo ""

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ Servers are running!${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${GREEN}📱 Open your browser:${NC}"
echo -e "   ${BLUE}http://localhost:3000${NC}"
echo ""
echo -e "${GREEN}📊 Backend API:${NC}"
echo -e "   ${BLUE}http://localhost:8000${NC}"
echo ""
echo -e "${YELLOW}📝 View logs:${NC}"
echo "   Backend:  tail -f /tmp/text2sql-backend.log"
echo "   Frontend: tail -f /tmp/text2sql-frontend.log"
echo ""
echo -e "${RED}Press Ctrl+C to stop all servers${NC}"
echo ""

# Wait for user interrupt
wait
