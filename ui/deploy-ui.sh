#!/bin/bash
set -e

PROJECT_ID="hotcode-erp"
REGION="europe-west1"
SERVICE_NAME="text2sql-ui"

echo "🌐 Deploying UI Frontend to Cloud Run..."

# Get the agent URL from Vertex AI
AGENT_URL="https://${LOCATION_ID:-us-central1}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION_ID:-us-central1}/publishers/google/models/analyser_agent"

echo "Agent URL: $AGENT_URL"

# Build and deploy UI
gcloud run deploy $SERVICE_NAME \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 5 \
  --set-env-vars "AGENT_URL=$AGENT_URL,GOOGLE_CLOUD_PROJECT=$PROJECT_ID"

echo "✅ UI deployed successfully!"
gcloud run services describe $SERVICE_NAME --region=$REGION --format='value(status.url)'
