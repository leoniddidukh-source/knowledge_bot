#!/bin/bash
set -e  # Exit on error

# =============================================================================
# Text2SQL Agent & Next.js UI - Cloud Run Deployment Script
# =============================================================================
# Deploys the ADK agent backend and Next.js frontend to Google Cloud Run.
#
# Usage:
#   ./deploy.sh              # Deploy both agent and UI
#   ./deploy.sh --agent-only # Deploy only the agent backend
#   ./deploy.sh --ui-only    # Deploy only the UI (agent must be deployed first)
# =============================================================================

# Configuration
export PROJECT_ID="${GOOGLE_CLOUD_PROJECT:-hotcode-erp}"
export REGION="${DEPLOY_REGION:-europe-west1}"
export AGENT_SERVICE="${AGENT_SERVICE_NAME:-text2sql-agent}"
export UI_SERVICE="${UI_SERVICE_NAME:-text2sql-ui}"
export ADK_APP_NAME="${ADK_APP_NAME:-text2sql_agent}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Detect gcloud command
if command -v gcloud &> /dev/null; then
    GCLOUD_CMD="gcloud"
elif [ -f "/Users/leonid/Downloads/google-cloud-sdk/bin/gcloud" ]; then
    GCLOUD_CMD="/Users/leonid/Downloads/google-cloud-sdk/bin/gcloud"
else
    echo -e "${RED}Error: gcloud command not found${NC}"
    echo "Please install Google Cloud SDK or set PATH correctly"
    exit 1
fi

# Parse command line arguments
DEPLOY_AGENT=true
DEPLOY_UI=true

if [ "$1" == "--agent-only" ]; then
    DEPLOY_UI=false
elif [ "$1" == "--ui-only" ]; then
    DEPLOY_AGENT=false
fi

# =============================================================================
# Function: Check prerequisites
# =============================================================================
check_prerequisites() {
    echo -e "${BLUE}Checking prerequisites...${NC}"

    # Check gcloud authentication
    if ! $GCLOUD_CMD auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
        echo -e "${RED}Error: No active gcloud authentication found${NC}"
        echo "Run: gcloud auth login"
        exit 1
    fi

    # Ensure project is set
    $GCLOUD_CMD config set project "$PROJECT_ID" 2>/dev/null

    # Enable required APIs
    echo "Enabling required APIs..."
    $GCLOUD_CMD services enable \
        run.googleapis.com \
        cloudbuild.googleapis.com \
        artifactregistry.googleapis.com \
        aiplatform.googleapis.com \
        bigquery.googleapis.com \
        --project="$PROJECT_ID" 2>/dev/null || true

    echo -e "${GREEN}Prerequisites OK${NC}"
    echo ""
}

# =============================================================================
# Function: Deploy Agent Backend to Cloud Run
# =============================================================================
deploy_agent() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}  STEP 1: Deploying Agent Backend to Cloud Run${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "  Project:  $PROJECT_ID"
    echo "  Region:   $REGION"
    echo "  Service:  $AGENT_SERVICE"
    echo ""

    # Verify Dockerfile exists
    if [ ! -f "Dockerfile" ]; then
        echo -e "${RED}Error: Dockerfile not found in project root${NC}"
        exit 1
    fi

    # Verify agent directory exists
    if [ ! -d "text2sql_agent" ]; then
        echo -e "${RED}Error: text2sql_agent/ directory not found${NC}"
        exit 1
    fi

    echo "Building and deploying agent backend..."
    $GCLOUD_CMD run deploy "$AGENT_SERVICE" \
        --source . \
        --platform managed \
        --region "$REGION" \
        --project "$PROJECT_ID" \
        --allow-unauthenticated \
        --port 8080 \
        --memory 1Gi \
        --cpu 1 \
        --min-instances 0 \
        --max-instances 5 \
        --timeout 300 \
        --set-env-vars "GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GCP_PROJECT_ID=$PROJECT_ID,GOOGLE_GENAI_USE_VERTEXAI=true,GOOGLE_CLOUD_LOCATION=$REGION" || {
        echo -e "${RED}Agent deployment failed${NC}"
        exit 1
    }

    # Retrieve the deployed agent URL
    AGENT_URL=$($GCLOUD_CMD run services describe "$AGENT_SERVICE" \
        --region="$REGION" \
        --project="$PROJECT_ID" \
        --format='value(status.url)')

    echo ""
    echo -e "${GREEN}Agent backend deployed: $AGENT_URL${NC}"
    echo ""
}

# =============================================================================
# Function: Deploy Next.js UI to Cloud Run
# =============================================================================
deploy_ui() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}  STEP 2: Deploying Next.js UI to Cloud Run${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "  Project:  $PROJECT_ID"
    echo "  Region:   $REGION"
    echo "  Service:  $UI_SERVICE"
    echo ""

    # Get agent backend URL if not already set
    if [ -z "$AGENT_URL" ]; then
        echo "Looking up agent backend URL..."
        AGENT_URL=$($GCLOUD_CMD run services describe "$AGENT_SERVICE" \
            --region="$REGION" \
            --project="$PROJECT_ID" \
            --format='value(status.url)' 2>/dev/null || echo "")

        if [ -z "$AGENT_URL" ]; then
            echo -e "${RED}Error: Agent backend not found. Deploy the agent first:${NC}"
            echo "  ./deploy.sh --agent-only"
            exit 1
        fi
    fi

    echo "  Backend:  $AGENT_URL"
    echo ""

    # Verify Next.js directory
    if [ ! -d "nextjs" ]; then
        echo -e "${RED}Error: nextjs/ directory not found${NC}"
        exit 1
    fi

    echo "Building and deploying Next.js UI..."
    $GCLOUD_CMD run deploy "$UI_SERVICE" \
        --source ./nextjs \
        --platform managed \
        --region "$REGION" \
        --project "$PROJECT_ID" \
        --allow-unauthenticated \
        --memory 512Mi \
        --cpu 1 \
        --min-instances 0 \
        --max-instances 10 \
        --timeout 300 \
        --set-env-vars "BACKEND_URL=$AGENT_URL,ADK_APP_NAME=$ADK_APP_NAME,GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GOOGLE_CLOUD_LOCATION=$REGION" || {
        echo -e "${RED}UI deployment failed${NC}"
        exit 1
    }

    # Retrieve the deployed UI URL
    UI_URL=$($GCLOUD_CMD run services describe "$UI_SERVICE" \
        --region="$REGION" \
        --project="$PROJECT_ID" \
        --format='value(status.url)')

    echo ""
    echo -e "${GREEN}Next.js UI deployed: $UI_URL${NC}"
    echo ""
}

# =============================================================================
# Main Execution
# =============================================================================

echo ""
echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  Text2SQL Agent & Next.js UI - Cloud Run Deployment  ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
echo ""

# Check prerequisites
check_prerequisites

# Deploy Agent Backend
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
echo -e "${GREEN}  DEPLOYMENT COMPLETE${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

if [ "$DEPLOY_AGENT" = true ]; then
    echo -e "${GREEN}Agent Backend (Cloud Run):${NC}"
    echo "  Service: $AGENT_SERVICE"
    echo "  URL:     $AGENT_URL"
    echo ""
fi

if [ "$DEPLOY_UI" = true ]; then
    echo -e "${GREEN}Next.js UI (Cloud Run):${NC}"
    echo "  Service: $UI_SERVICE"
    echo "  URL:     $UI_URL"
    echo ""
fi

echo -e "${BLUE}Next Steps:${NC}"
if [ -n "$UI_URL" ]; then
    echo "  1. Open the UI: $UI_URL"
fi
echo "  2. Test with: 'Show me all offers'"
echo ""
echo -e "${BLUE}Useful Commands:${NC}"
echo "  Deploy agent only:  ./deploy.sh --agent-only"
echo "  Deploy UI only:     ./deploy.sh --ui-only"
if [ "$DEPLOY_AGENT" = true ]; then
    echo "  Agent logs:         $GCLOUD_CMD run services logs read $AGENT_SERVICE --region=$REGION --project=$PROJECT_ID"
fi
if [ "$DEPLOY_UI" = true ]; then
    echo "  UI logs:            $GCLOUD_CMD run services logs read $UI_SERVICE --region=$REGION --project=$PROJECT_ID"
fi
echo ""
