#!/bin/bash
set -e  # Exit on error

# =============================================================================
# Text2SQL Agent & UI - Unified Deployment Script
# =============================================================================
# This script deploys both the agent (Vertex AI) and UI (Cloud Run)
#
# Usage:
#   ./deploy.sh              # Deploy both agent and UI
#   ./deploy.sh --agent-only # Deploy only the agent
#   ./deploy.sh --ui-only    # Deploy only the UI
# =============================================================================

# Configuration
export PROJECT_ID="hotcode-erp"
export LOCATION_ID="us-central1"
export UI_REGION="europe-west1"
export SERVICE_NAME="text2sql-ui"
export STAGING_BUCKET="gs://erp-tasks-agent-bucket"
export AGENT_NAME="analyser_agent"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Parse command line arguments
DEPLOY_AGENT=true
DEPLOY_UI=true

if [ "$1" == "--agent-only" ]; then
    DEPLOY_UI=false
elif [ "$1" == "--ui-only" ]; then
    DEPLOY_AGENT=false
fi

# =============================================================================
# Function: Deploy Agent to Vertex AI
# =============================================================================
deploy_agent() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}📦 STEP 1: Deploying Agent to Vertex AI Agent Engine${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "Project:        $PROJECT_ID"
    echo "Region:         $LOCATION_ID"
    echo "Agent Name:     $AGENT_NAME"
    echo "Staging Bucket: $STAGING_BUCKET"
    echo ""

    # Check if staging bucket exists
    if ! /Users/leonid/Downloads/google-cloud-sdk/bin/gsutil ls "$STAGING_BUCKET" &>/dev/null; then
        echo -e "${YELLOW}⚠️  Staging bucket not found. Creating bucket...${NC}"
        /Users/leonid/Downloads/google-cloud-sdk/bin/gsutil mb -p "$PROJECT_ID" -l "$LOCATION_ID" "$STAGING_BUCKET"
        echo -e "${GREEN}✅ Bucket created successfully${NC}"
    fi

    # Deploy agent using ADK
    echo "Deploying agent..."
    python3 -m google.adk.cli deploy agent_engine . \
      --project=$PROJECT_ID \
      --region=$LOCATION_ID \
      --display_name="$AGENT_NAME" \
      --staging_bucket="$STAGING_BUCKET"

    echo ""
    echo -e "${GREEN}✅ Agent deployed successfully!${NC}"
    echo ""
}

# =============================================================================
# Function: Deploy UI to Cloud Run
# =============================================================================
deploy_ui() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}🌐 STEP 2: Deploying UI Frontend to Cloud Run${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "Project:      $PROJECT_ID"
    echo "Region:       $UI_REGION"
    echo "Service Name: $SERVICE_NAME"
    echo ""

    # Get the deployed agent URL from ADK
    echo "Retrieving agent endpoint URL..."
    # The ADK deploys the agent and creates an API endpoint
    # We'll use the ADK-generated endpoint URL
    AGENT_URL=$(python3 -m google.adk.cli get_endpoint --project=$PROJECT_ID --region=$LOCATION_ID --display_name="$AGENT_NAME" 2>/dev/null || echo "")

    # Fallback: If we can't get the exact URL, construct it based on typical ADK deployment
    if [ -z "$AGENT_URL" ]; then
        echo "Could not retrieve agent URL automatically. Using default endpoint pattern..."
        # ADK typically deploys to Cloud Run with a predictable URL format
        AGENT_URL="https://text2sql-agent-${PROJECT_ID}.${LOCATION_ID}.run.app"
    fi

    echo "Agent URL: $AGENT_URL"
    echo ""

    # Change to UI directory
    cd ui

    # Build and deploy UI to Cloud Run
    echo "Building and deploying UI..."
    gcloud run deploy $SERVICE_NAME \
      --source . \
      --platform managed \
      --region $UI_REGION \
      --allow-unauthenticated \
      --memory 512Mi \
      --cpu 1 \
      --min-instances 0 \
      --max-instances 5 \
      --set-env-vars "AGENT_URL=$AGENT_URL,GOOGLE_CLOUD_PROJECT=$PROJECT_ID"

    # Get UI URL
    UI_URL=$(gcloud run services describe $SERVICE_NAME --region=$UI_REGION --format='value(status.url)')

    echo ""
    echo -e "${GREEN}✅ UI deployed successfully!${NC}"
    echo ""

    # Return to root directory
    cd ..
}

# =============================================================================
# Main Execution
# =============================================================================

echo ""
echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     Text2SQL Agent & UI Deployment Script            ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
echo ""

# Deploy Agent
if [ "$DEPLOY_AGENT" = true ]; then
    deploy_agent
fi

# Deploy UI
if [ "$DEPLOY_UI" = true ]; then
    deploy_ui
fi

# =============================================================================
# Summary
# =============================================================================

echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}🎉 DEPLOYMENT COMPLETE${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

if [ "$DEPLOY_AGENT" = true ]; then
    echo -e "${GREEN}✅ Agent Backend:${NC}"
    echo "   Platform: Vertex AI Agent Engine"
    echo "   Project:  $PROJECT_ID"
    echo "   Region:   $LOCATION_ID"
    echo "   Name:     $AGENT_NAME"
    echo ""
fi

if [ "$DEPLOY_UI" = true ]; then
    echo -e "${GREEN}✅ UI Frontend:${NC}"
    echo "   Platform: Cloud Run"
    echo "   URL:      ${UI_URL:-Retrieving...}"
    echo "   Region:   $UI_REGION"
    echo ""
fi

echo -e "${BLUE}📝 Next Steps:${NC}"
echo "   1. Open the UI URL in your browser"
echo "   2. Test with queries like: 'Show me all offers'"
echo "   3. Monitor logs:"
echo "      - Agent: gcloud logging read --limit 50"
echo "      - UI:    gcloud run services logs read $SERVICE_NAME --region=$UI_REGION"
echo ""
echo -e "${YELLOW}💡 Tips:${NC}"
echo "   - Deploy only agent: ./deploy.sh --agent-only"
echo "   - Deploy only UI:    ./deploy.sh --ui-only"
echo "   - View README.md for detailed documentation"
echo ""
