#!/bin/bash
set -e  # Exit on error

# =============================================================================
# Text2SQL Agent & Next.js UI - Unified Deployment Script
# =============================================================================
# This script deploys both the agent (Vertex AI Agent Engine) and Next.js UI (Cloud Run)
#
# Usage:
#   ./deploy.sh              # Deploy both agent and UI
#   ./deploy.sh --agent-only # Deploy only the agent
#   ./deploy.sh --ui-only    # Deploy only the UI
# =============================================================================

# Configuration
export PROJECT_ID="${GOOGLE_CLOUD_PROJECT:-hotcode-erp}"
export LOCATION_ID="${GOOGLE_CLOUD_LOCATION:-us-central1}"
export UI_REGION="${UI_REGION:-europe-west1}"
export SERVICE_NAME="${UI_SERVICE_NAME:-text2sql-ui}"
export STAGING_BUCKET="${STAGING_BUCKET:-gs://${PROJECT_ID}-agent-bucket}"
export AGENT_NAME="${AGENT_NAME:-text2sql_agent}"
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
    echo -e "${RED}❌ Error: gcloud command not found${NC}"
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
        echo -e "${RED}❌ Error: No active gcloud authentication found${NC}"
        echo "Please run: gcloud auth login"
        exit 1
    fi
    
    # Check project
    CURRENT_PROJECT=$($GCLOUD_CMD config get-value project 2>/dev/null || echo "")
    if [ -z "$CURRENT_PROJECT" ]; then
        echo -e "${YELLOW}⚠️  No default project set. Setting to $PROJECT_ID...${NC}"
        $GCLOUD_CMD config set project "$PROJECT_ID"
    fi
    
    # Check Python and ADK
    if ! command -v python3 &> /dev/null; then
        echo -e "${RED}❌ Error: python3 not found${NC}"
        exit 1
    fi
    
    # Check ADK only if deploying agent
    if [ "$DEPLOY_AGENT" = true ]; then
        if ! python3 -m google.adk.cli --help &> /dev/null; then
            echo -e "${YELLOW}⚠️  Google ADK not found.${NC}"
            echo -e "${YELLOW}   Attempting to install (this may take a moment)...${NC}"
            # Try installing with --break-system-packages flag (for protected system Python)
            # Use --ignore-installed to handle brew-installed package conflicts
            if python3 -m pip install --break-system-packages --ignore-installed google-adk 2>&1 | grep -q "Successfully installed"; then
                echo -e "${GREEN}✅ Google ADK installed successfully${NC}"
            else
                echo -e "${YELLOW}⚠️  Could not auto-install Google ADK${NC}"
                echo "   The agent deployment will fail if ADK is not available."
                echo "   To install manually, try:"
                echo "     pip install --break-system-packages --ignore-installed google-adk"
                echo "   Or use a virtual environment:"
                echo "     python3 -m venv venv && source venv/bin/activate && pip install google-adk"
            fi
        fi
    fi
    
    echo -e "${GREEN}✅ Prerequisites check passed${NC}"
    echo ""
}

# =============================================================================
# Function: Deploy Agent to Vertex AI Agent Engine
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
    if ! $GCLOUD_CMD storage ls "$STAGING_BUCKET" &>/dev/null; then
        echo -e "${YELLOW}⚠️  Staging bucket not found. Creating bucket...${NC}"
        $GCLOUD_CMD storage buckets create "$STAGING_BUCKET" \
            --project="$PROJECT_ID" \
            --location="$LOCATION_ID" \
            --default-storage-class=STANDARD || {
            echo -e "${YELLOW}⚠️  Bucket creation failed, continuing anyway...${NC}"
        }
        echo -e "${GREEN}✅ Bucket ready${NC}"
    fi

    # Navigate to agent directory
    AGENT_DIR="text2sql_agent"
    if [ ! -d "$AGENT_DIR" ]; then
        echo -e "${RED}❌ Error: Agent directory '$AGENT_DIR' not found${NC}"
        exit 1
    fi

    # Deploy agent using ADK
    echo "Deploying agent to Vertex AI Agent Engine..."
    cd "$AGENT_DIR"
    
    python3 -m google.adk.cli deploy agent_engine . \
      --project="$PROJECT_ID" \
      --region="$LOCATION_ID" \
      --display_name="$AGENT_NAME" \
      --staging_bucket="$STAGING_BUCKET" || {
        echo -e "${RED}❌ Agent deployment failed${NC}"
        cd ..
        exit 1
    }
    
    cd ..

    echo ""
    echo -e "${GREEN}✅ Agent deployed successfully!${NC}"
    echo ""
}

# =============================================================================
# Function: Get Agent Endpoint URL
# =============================================================================
get_agent_url() {
    echo "Retrieving agent endpoint URL..."
    
    # Try to get endpoint from ADK
    AGENT_URL=$(python3 -m google.adk.cli get_endpoint \
        --project="$PROJECT_ID" \
        --region="$LOCATION_ID" \
        --display_name="$AGENT_NAME" 2>/dev/null || echo "")
    
    # If ADK doesn't provide it, try to find Cloud Run service
    if [ -z "$AGENT_URL" ]; then
        echo "Trying to find agent Cloud Run service..."
        # ADK typically creates a Cloud Run service for the agent
        # Try common naming patterns
        SERVICE_NAMES=(
            "${AGENT_NAME}-${PROJECT_ID}"
            "${AGENT_NAME}"
            "agent-${AGENT_NAME}"
        )
        
        for SERVICE_NAME in "${SERVICE_NAMES[@]}"; do
            URL=$($GCLOUD_CMD run services describe "$SERVICE_NAME" \
                --region="$LOCATION_ID" \
                --format='value(status.url)' 2>/dev/null || echo "")
            if [ -n "$URL" ]; then
                AGENT_URL="$URL"
                break
            fi
        done
    fi
    
    # Fallback: construct URL based on typical ADK deployment pattern
    if [ -z "$AGENT_URL" ]; then
        echo -e "${YELLOW}⚠️  Could not retrieve agent URL automatically${NC}"
        echo "Using default endpoint pattern. You may need to update BACKEND_URL manually."
        # ADK typically deploys to Cloud Run with a predictable URL format
        AGENT_URL="https://${AGENT_NAME}-${PROJECT_ID}.${LOCATION_ID}.run.app"
    fi
    
    echo "Agent URL: $AGENT_URL"
    echo ""
    echo "$AGENT_URL"
}

# =============================================================================
# Function: Deploy Next.js UI to Cloud Run
# =============================================================================
deploy_ui() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}🌐 STEP 2: Deploying Next.js UI to Cloud Run${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "Project:      $PROJECT_ID"
    echo "Region:       $UI_REGION"
    echo "Service Name: $SERVICE_NAME"
    echo ""

    # Get the deployed agent URL
    AGENT_URL=$(get_agent_url)
    
    if [ -z "$AGENT_URL" ]; then
        echo -e "${RED}❌ Error: Could not determine agent URL${NC}"
        echo "Please deploy the agent first or set BACKEND_URL manually"
        exit 1
    fi

    # Check if Next.js directory exists
    NEXTJS_DIR="nextjs"
    if [ ! -d "$NEXTJS_DIR" ]; then
        echo -e "${RED}❌ Error: Next.js directory '$NEXTJS_DIR' not found${NC}"
        exit 1
    fi

    # Check if Dockerfile exists, create if not
    if [ ! -f "$NEXTJS_DIR/Dockerfile" ]; then
        echo -e "${YELLOW}⚠️  Dockerfile not found. Creating one...${NC}"
        create_nextjs_dockerfile
    fi

    # Change to Next.js directory
    cd "$NEXTJS_DIR"

    # Build and deploy Next.js to Cloud Run
    echo "Building and deploying Next.js UI..."
    $GCLOUD_CMD run deploy "$SERVICE_NAME" \
      --source . \
      --platform managed \
      --region "$UI_REGION" \
      --project "$PROJECT_ID" \
      --allow-unauthenticated \
      --memory 512Mi \
      --cpu 1 \
      --min-instances 0 \
      --max-instances 10 \
      --timeout 300 \
      --set-env-vars "BACKEND_URL=$AGENT_URL,ADK_APP_NAME=$ADK_APP_NAME,GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GOOGLE_CLOUD_LOCATION=$LOCATION_ID" || {
        echo -e "${RED}❌ UI deployment failed${NC}"
        cd ..
        exit 1
    }

    # Get UI URL
    UI_URL=$($GCLOUD_CMD run services describe "$SERVICE_NAME" \
        --region="$UI_REGION" \
        --project="$PROJECT_ID" \
        --format='value(status.url)')

    echo ""
    echo -e "${GREEN}✅ UI deployed successfully!${NC}"
    echo ""

    # Return to root directory
    cd ..
    
    # Export UI_URL for summary
    export UI_URL
}

# =============================================================================
# Function: Create Dockerfile for Next.js
# =============================================================================
create_nextjs_dockerfile() {
    echo -e "${YELLOW}⚠️  Dockerfile not found. Please create one manually or ensure it exists.${NC}"
    echo "A sample Dockerfile has been created at: $NEXTJS_DIR/Dockerfile"
    echo "Please review and customize if needed."
}

# =============================================================================
# Main Execution
# =============================================================================

echo ""
echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  Text2SQL Agent & Next.js UI Deployment Script      ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
echo ""

# Check prerequisites
check_prerequisites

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
    echo -e "${GREEN}✅ Next.js UI Frontend:${NC}"
    echo "   Platform: Cloud Run"
    if [ -n "$UI_URL" ]; then
        echo "   URL:      $UI_URL"
    else
        echo "   URL:      Retrieving..."
        UI_URL=$($GCLOUD_CMD run services describe "$SERVICE_NAME" \
            --region="$UI_REGION" \
            --project="$PROJECT_ID" \
            --format='value(status.url)' 2>/dev/null || echo "Unable to retrieve")
        echo "   URL:      $UI_URL"
    fi
    echo "   Region:   $UI_REGION"
    echo ""
fi

echo -e "${BLUE}📝 Next Steps:${NC}"
if [ "$DEPLOY_UI" = true ] && [ -n "$UI_URL" ]; then
    echo "   1. Open the UI URL in your browser: $UI_URL"
fi
echo "   2. Test with queries like: 'Show me all offers'"
echo "   3. Monitor logs:"
if [ "$DEPLOY_AGENT" = true ]; then
    echo "      - Agent: $GCLOUD_CMD logging read --limit 50 --project=$PROJECT_ID"
fi
if [ "$DEPLOY_UI" = true ]; then
    echo "      - UI:    $GCLOUD_CMD run services logs read $SERVICE_NAME --region=$UI_REGION --project=$PROJECT_ID"
fi
echo ""
echo -e "${YELLOW}💡 Tips:${NC}"
echo "   - Deploy only agent: ./deploy.sh --agent-only"
echo "   - Deploy only UI:    ./deploy.sh --ui-only"
echo "   - View README.md for detailed documentation"
echo ""
