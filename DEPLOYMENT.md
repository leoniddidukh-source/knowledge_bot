# Deployment Guide

This guide explains how to deploy the Text2SQL Agent with AG-UI protocol to Google Cloud Run.

## Prerequisites

1. Google Cloud SDK installed and configured
2. Docker installed (for local testing)
3. Appropriate Google Cloud permissions for Cloud Run and Cloud Build

## Architecture

The deployment consists of two services:
- **Agent Backend**: Python ADK agent running on Cloud Run
- **UI Frontend**: Node.js Express server with web interface

## Quick Deployment

### Option 1: Using Cloud Build (Recommended)

Deploy both services automatically:

```bash
gcloud builds submit --config cloudbuild.yaml --project=hotcode-erp
```

### Option 2: Manual Deployment

#### Deploy Agent

```bash
# Navigate to project root
cd /Users/leonid/Desktop/Piche/vertex_ai_agents

# Run deployment script
./deploy.sh
```

Or manually:

```bash
# Build and push
gcloud builds submit --tag gcr.io/hotcode-erp/text2sql-agent

# Deploy to Cloud Run
gcloud run deploy text2sql-agent \
  --image gcr.io/hotcode-erp/text2sql-agent \
  --platform managed \
  --region europe-west1 \
  --allow-unauthenticated \
  --memory 1Gi
```

#### Deploy UI

```bash
# Build and push UI
gcloud builds submit --tag gcr.io/hotcode-erp/text2sql-ui ./ui

# Get agent URL first
AGENT_URL=$(gcloud run services describe text2sql-agent --region=europe-west1 --format='value(status.url)')

# Deploy UI with agent URL
gcloud run deploy text2sql-ui \
  --image gcr.io/hotcode-erp/text2sql-ui \
  --platform managed \
  --region europe-west1 \
  --allow-unauthenticated \
  --set-env-vars "AGENT_URL=$AGENT_URL"
```

## Testing Locally

### Test Agent Locally

```bash
# Install dependencies
pip install -r requirements.txt

# Run agent API server
python -m google.adk.cli api_server --port 8000
```

Test with curl:
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Show me all offers"}'
```

### Test UI Locally

```bash
cd ui
npm install
AGENT_URL=http://localhost:8000 npm start
```

Open http://localhost:3000

## Configuration

### Environment Variables

**Agent Service:**
- `GOOGLE_CLOUD_PROJECT`: GCP project ID (default: hotcode-erp)
- `PORT`: Server port (default: 8000)

**UI Service:**
- `AGENT_URL`: Backend agent URL (required in production)
- `PORT`: Server port (default: 3000, Cloud Run uses 8080)

### Update Agent URL

After deploying the agent, update the UI with the agent URL:

```bash
# Get agent URL
AGENT_URL=$(gcloud run services describe text2sql-agent --region=europe-west1 --format='value(status.url)')

# Update UI service
gcloud run services update text2sql-ui \
  --region=europe-west1 \
  --set-env-vars "AGENT_URL=$AGENT_URL"
```

## AG-UI Protocol

The agent uses Google's AG-UI protocol for streaming responses:
- Server-Sent Events (SSE) for real-time streaming
- Structured JSON responses with tables
- Session management for stateful conversations

## Monitoring

View logs:
```bash
# Agent logs
gcloud run services logs read text2sql-agent --region=europe-west1

# UI logs
gcloud run services logs read text2sql-ui --region=europe-west1
```

## Troubleshooting

### Import Errors

If you see `ModuleNotFoundError: No module named 'bigquery_tools'`:
- Ensure `agent.py` uses `from bigquery_tools import ...` (not `from .bigquery_tools`)
- Ensure `__init__.py` exports `root_agent`

### Connection Errors

If UI can't connect to agent:
- Verify AGENT_URL is set correctly in UI service
- Check Cloud Run service allows unauthenticated requests
- Verify both services are in the same region

### Memory Issues

If agent runs out of memory:
```bash
gcloud run services update text2sql-agent \
  --region=europe-west1 \
  --memory 2Gi
```

## Security Considerations

For production:
1. Enable authentication:
   ```bash
   gcloud run services update text2sql-agent --no-allow-unauthenticated
   ```

2. Use Cloud IAM for service-to-service auth

3. Add API keys or OAuth for UI access

4. Use VPC connector for private BigQuery access

## Costs

Estimated costs for moderate usage:
- Cloud Run: Pay per request (free tier: 2M requests/month)
- Cloud Storage (for builds): ~$0.02/GB/month
- Egress: Varies by region

Use `--min-instances 0` to minimize costs during idle periods.
