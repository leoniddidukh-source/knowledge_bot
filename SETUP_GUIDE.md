# Setup Guide - Fixing the "Not Found" Error

## What Was Wrong

The ADK `api_server` command expects to be run from a **parent directory** containing agent subdirectories, not from inside the agent directory itself.

### Before (Wrong):
```bash
cd text2sql_agent
python3 -m google.adk.cli api_server --port 8000 .
```
This treats `text2sql_agent` as the agents directory and looks for agents inside it.

### After (Correct):
```bash
cd vertex_ai_agents
python3 -m google.adk.cli api_server --port 8000 .
```
This treats `vertex_ai_agents` as the agents directory and finds `text2sql_agent` as an agent.

## What I Fixed

### 1. Updated `__init__.py` to Export the Agent
**File:** `text2sql_agent/__init__.py`

Added:
```python
from .agent import root_agent

__all__ = ['root_agent']
```

This ensures the ADK server can import the agent.

### 2. Fixed Backend Startup Script
**File:** `run_backend.sh`

Changed the working directory from `text2sql_agent/` to the parent directory `vertex_ai_agents/`.

### 3. Added Environment Variables
**File:** `run_backend.sh`

Added `GCP_PROJECT_ID` which BigQuery tools require.

## How to Fix Your Setup

### Step 1: Stop the Backend
If the backend is running, stop it with `Ctrl+C`.

### Step 2: Restart the Backend
```bash
./run_backend.sh
```

You should see output like:
```
╔═══════════════════════════════════════════════════════╗
║   Text2SQL Agent - Backend Server (Local)            ║
╚═══════════════════════════════════════════════════════╝

Configuration:
  Project: hotcode-erp
  Port: 8000
  Agent: text2sql_agent

API will be available at: http://localhost:8000

Starting server... Press Ctrl+C to stop

INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```

### Step 3: Test the Backend
In a new terminal:
```bash
./test_backend.sh
```

This will test:
1. ✅ Connection to backend
2. ✅ List available apps
3. ✅ Send a test message

### Step 4: Check Available Endpoints
Open in your browser:
```
http://localhost:8000/docs
```

You should see the FastAPI Swagger UI showing all available endpoints.

### Step 5: Start the Frontend
In another terminal:
```bash
./run_frontend.sh
```

### Step 6: Open the UI
Open in your browser:
```
http://localhost:3000
```

## Expected Endpoint Structure

With the ADK server, the correct endpoints are:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/docs` | GET | OpenAPI documentation |
| `/apps` | GET | List available apps |
| `/apps/{app_name}/users/{user_id}/sessions/{session_id}/run_sse` | POST | Send message to agent |

Example:
```bash
POST http://localhost:8000/apps/text2sql_agent/users/test-user/sessions/my-session/run_sse
```

Body:
```json
{
  "new_message": {
    "role": "user",
    "parts": [{"text": "Show me 5 offers"}]
  }
}
```

## Understanding the 404 Errors

The 404 errors you saw on `GET /` are **NORMAL**:

```
INFO:     127.0.0.1:53437 - "GET / HTTP/1.1" 404 Not Found
```

This happens because:
- The ADK server doesn't have a root `/` endpoint
- The health check in the UI tries to access `/apps`
- If the agent wasn't properly registered, `/apps` also returned 404

**After the fix:**
- `/apps` should now return `["text2sql_agent"]`
- The UI can connect properly
- Messages will be sent to the agent

## Verifying Everything Works

### Test 1: Backend Health
```bash
curl http://localhost:8000/apps
```

Expected response:
```json
["text2sql_agent"]
```

### Test 2: Send a Message
```bash
SESSION_ID="test-$(date +%s)"

curl -X POST "http://localhost:8000/apps/text2sql_agent/users/test-user/sessions/${SESSION_ID}/run_sse" \
  -H "Content-Type: application/json" \
  -d '{
    "new_message": {
      "role": "user",
      "parts": [{"text": "How many offers are there?"}]
    }
  }'
```

Expected response:
Streaming response with agent's answer about offers.

### Test 3: UI Connection
1. Open http://localhost:3000
2. The status indicator should show "Connected" (green)
3. Send a message like "Show me 5 offers"
4. You should see the agent respond with results

## Environment Variables

Make sure these are set (automatically by `run_backend.sh`):

```bash
export GOOGLE_CLOUD_PROJECT="hotcode-erp"
export GCP_PROJECT_ID="hotcode-erp"
export PORT=8000
```

For the frontend (`run_frontend.sh`):
```bash
export AGENT_URL="http://localhost:8000"
export PORT=3000
```

## Troubleshooting

### "Agent not found" or "/apps returns empty"

**Check:** Is the agent being loaded?
```bash
cd /Users/leonid/Desktop/Piche/vertex_ai_agents
python3 -c "from text2sql_agent import root_agent; print('Agent:', root_agent.name)"
```

Expected: `Agent: Text2SQL_Agent`

### "BigQuery permission denied"

**Fix:** Authenticate with Google Cloud
```bash
gcloud auth application-default login
gcloud config set project hotcode-erp
```

### Frontend shows "Disconnected"

**Check:**
1. Is backend running? `curl http://localhost:8000/apps`
2. Is AGENT_URL correct? `echo $AGENT_URL` (should be `http://localhost:8000`)
3. Check browser console for errors (F12 → Console tab)

### Backend crashes on startup

**Check:**
1. Python version: `python3 --version` (should be 3.10+, though 3.9 works with warnings)
2. Dependencies installed: `cd text2sql_agent && pip install -r requirements.txt`
3. ADK installed: `pip install google-adk`

## Quick Reference

### Start Everything
```bash
# Option 1: All-in-one script
./start_local.sh

# Option 2: Separate terminals
./run_backend.sh    # Terminal 1
./run_frontend.sh   # Terminal 2
```

### Test Backend
```bash
./test_backend.sh
```

### View Logs
- Backend: Check the terminal where you ran `./run_backend.sh`
- Frontend: Check the terminal where you ran `./run_frontend.sh`
- Browser: F12 → Console tab

### Stop Everything
- Press `Ctrl+C` in each terminal
- Or: `pkill -f "python.*api_server" && pkill -f "node.*server.js"`

## Next Steps

Once everything is working:

1. **Try example queries:**
   - "Show me 5 offers"
   - "How many materials are there?"
   - "List all procurements"

2. **Deploy to cloud:**
   ```bash
   ./deploy.sh
   ```

3. **Customize the agent:**
   - Edit `text2sql_agent/agent.py` for instructions
   - Edit `text2sql_agent/bigquery_tools.py` for new tools
   - Edit `ui/public/index.html` for UI changes
