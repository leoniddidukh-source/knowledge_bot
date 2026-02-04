PROJECT_ID="hotcode-erp"
LOCATION_ID="us-central1"

adk deploy agent_engine \
  --project=$PROJECT_ID \
  --region=$LOCATION_ID \
  --display_name="analyser_agent" \
  --staging_bucket="gs:// erp-tasks-agent-bucket" 
