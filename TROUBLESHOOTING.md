# Troubleshooting Guide

## Common Issues and Solutions

### 1. "Not Found" Error (404)

**Symptom:** UI shows `{"detail":"Not Found"}` when sending messages.

**Cause:** The UI is trying to call an endpoint that doesn't exist on the backend.

**Solution:**

1. **Verify backend is running:**
   ```bash
   # In one terminal, start the backend
   ./run_backend.sh

   # In another terminal, test it
   ./test_backend.sh
   ```

2. **Check the backend logs:**
   - Look at the terminal where you ran `./run_backend.sh`
   - Or check: `tail -f /tmp/text2sql-backend.log`

3. **Verify the endpoint is correct:**
   - The ADK API server exposes endpoints like:
     - `/apps` - List available apps
     - `/apps/{app_name}/users/{user_id}/sessions/{session_id}/run_sse` - Send messages
     - `/docs` - OpenAPI documentation

4. **Check OpenAPI docs:**
   - Open http://localhost:8000/docs in your browser
   - This shows all available endpoints

5. **Verify environment variables:**
   ```bash
   # Backend needs:
   export GOOGLE_CLOUD_PROJECT="hotcode-erp"
   export GCP_PROJECT_ID="hotcode-erp"

   # Frontend needs:
   export AGENT_URL="http://localhost:8000"
   ```

### 2. BigQuery Permission Errors

**Symptom:** Errors like "Access Denied" or "Permission denied"

**Solution:**

1. **Authenticate with Google Cloud:**
   ```bash
   gcloud auth application-default login
   ```

2. **Set the project:**
   ```bash
   gcloud config set project hotcode-erp
   ```

3. **Verify you have BigQuery permissions:**
   ```bash
   gcloud projects get-iam-policy hotcode-erp --flatten="bindings[].members" --filter="bindings.members:user:YOUR_EMAIL"
   ```

### 3. Backend Won't Start

**Symptom:** Error when running `./run_backend.sh`

**Solutions:**

1. **Check Python version:**
   ```bash
   python3 --version  # Should be 3.10+
   ```

2. **Install ADK:**
   ```bash
   pip install google-adk
   ```

3. **Install dependencies:**
   ```bash
   cd text2sql_agent
   pip install -r requirements.txt
   ```

4. **Check if port 8000 is already in use:**
   ```bash
   lsof -i :8000
   # If something is using it, kill it or use a different port
   ```

### 4. Frontend Can't Connect to Backend

**Symptom:** UI shows "Disconnected" status

**Solutions:**

1. **Ensure backend is running first:**
   ```bash
   ./run_backend.sh
   ```
   Wait for it to show "Application startup complete"

2. **Verify AGENT_URL is correct:**
   ```bash
   # Should be set to localhost for local development
   echo $AGENT_URL  # Should show: http://localhost:8000
   ```

3. **Check browser console:**
   - Open Developer Tools (F12)
   - Look at Console tab for errors
   - Look at Network tab to see failed requests

4. **Test backend directly:**
   ```bash
   curl http://localhost:8000/apps
   ```

### 5. "Module not found" Errors

**Symptom:** Python import errors

**Solutions:**

1. **Install missing packages:**
   ```bash
   cd text2sql_agent
   pip install google-cloud-bigquery google-adk python-dotenv
   ```

2. **Use virtual environment (recommended):**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

### 6. Streaming Issues / Timeout

**Symptom:** Messages take too long or timeout

**Solutions:**

1. **Check BigQuery query performance:**
   - Add LIMIT clauses to queries
   - Simplify complex queries

2. **Increase timeout in UI:**
   - Edit `ui/server.js` if needed
   - Default timeout is usually sufficient

3. **Check network connectivity:**
   ```bash
   ping google.com
   ```

## Debugging Tips

### Enable Verbose Logging

**Backend:**
```bash
# Add to run_backend.sh before starting server:
export LOG_LEVEL=DEBUG
```

**Frontend:**
```javascript
// In ui/server.js, add console.log statements:
console.log('Sending to:', endpoint);
console.log('Body:', JSON.stringify(body, null, 2));
```

### Check Endpoint Structure

The correct endpoint for local ADK server is:
```
POST http://localhost:8000/apps/text2sql_agent/users/local-user/sessions/{sessionId}/run_sse
```

Body:
```json
{
  "new_message": {
    "role": "user",
    "parts": [{"text": "Your query here"}]
  }
}
```

### Test with cURL

```bash
# Test the exact endpoint the UI is calling:
SESSION_ID="test_$(date +%s)"

curl -X POST "http://localhost:8000/apps/text2sql_agent/users/test-user/sessions/${SESSION_ID}/run_sse" \
  -H "Content-Type: application/json" \
  -d '{
    "new_message": {
      "role": "user",
      "parts": [{"text": "Show me 5 offers"}]
    }
  }'
```

## Still Having Issues?

1. **Check the logs:**
   - Backend: Check terminal or `/tmp/text2sql-backend.log`
   - Frontend: Check terminal or `/tmp/text2sql-frontend.log`
   - Browser: Open DevTools → Console tab

2. **Verify all prerequisites:**
   - Python 3.10+ installed
   - Node.js 16+ installed
   - Google Cloud SDK installed
   - Authenticated with `gcloud auth application-default login`
   - BigQuery tables exist in `hotcode-erp.smartsuite`

3. **Start fresh:**
   ```bash
   # Kill all running servers
   pkill -f "python.*api_server"
   pkill -f "node.*server.js"

   # Clear sessions
   rm -rf text2sql_agent/.adk/

   # Restart
   ./start_local.sh
   ```

4. **Check the OpenAPI docs:**
   - http://localhost:8000/docs
   - This shows exactly what endpoints are available

5. **Review recent changes:**
   - Check git status: `git status`
   - See what files were modified
   - Revert if needed: `git checkout -- file_name`
