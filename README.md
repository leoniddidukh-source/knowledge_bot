# Text2SQL Agent

A full-stack application that converts natural language queries to SQL and executes them on BigQuery. Built with Google ADK (Agent Development Kit) for the backend and Next.js for the frontend.

## Project Structure

```
vertex_ai_agents/
├── text2sql_agent/              # Backend: ADK Agent (Python)
│   ├── agent.py                 # Main agent logic & instructions
│   ├── bigquery_tools.py        # BigQuery query tools
│   ├── __init__.py              # Package init
│   ├── requirements.txt         # Python dependencies
│   ├── .env                     # Environment variables (local)
│   └── .env.example             # Environment template
│
├── nextjs/                      # Frontend: Next.js (TypeScript)
│   ├── src/
│   │   ├── app/                 # Next.js app router
│   │   │   ├── api/             # API routes (proxy to backend)
│   │   │   │   ├── run_sse/     # SSE streaming endpoint
│   │   │   │   ├── session/     # Session management
│   │   │   │   ├── apps/        # App listing
│   │   │   │   └── health/      # Health check
│   │   │   ├── page.tsx         # Main chat page
│   │   │   └── layout.tsx       # Root layout
│   │   ├── components/chat/     # Chat UI components
│   │   ├── hooks/               # React hooks
│   │   └── lib/                 # Config, types, streaming utils
│   ├── Dockerfile               # Container for Cloud Run
│   ├── package.json             # Node.js dependencies
│   └── next.config.ts           # Next.js config (standalone output)
│
├── Dockerfile                   # Agent backend container
├── .dockerignore                # Docker build exclusions
├── deploy.sh                    # Deploy to Google Cloud Run
├── run_backend.sh               # Start backend locally
└── README.md
```

## Prerequisites

- Python 3.10+
- Node.js 20+
- Google Cloud SDK (`gcloud`)
- A GCP project with BigQuery and Vertex AI APIs enabled

## Environment Variables

### Backend (`text2sql_agent/.env`)

Copy the template and fill in your values:

```bash
cd text2sql_agent
cp .env.example .env
```

Edit `text2sql_agent/.env`:

```bash
# Google Cloud project ID (used by BigQuery client)
GCP_PROJECT_ID="hotcode-erp"
GOOGLE_CLOUD_PROJECT="hotcode-erp"

# --- Authentication (choose ONE method) ---

# Option A: Google AI API key (for local development without Vertex AI)
GOOGLE_GENAI_USE_VERTEXAI=FALSE
GEMINI_API_KEY="your-google-ai-api-key"
GOOGLE_API_KEY="your-google-ai-api-key"

# Option B: Vertex AI via Application Default Credentials (recommended for Cloud Run)
# GOOGLE_GENAI_USE_VERTEXAI=TRUE
# No API key needed — uses service account credentials automatically

# --- Local credentials (only for local development) ---
# Path to your service account key or ADC credentials file
# GOOGLE_APPLICATION_CREDENTIALS="/path/to/application_default_credentials.json"

# --- BigQuery tables accessed by the agent ---
# hotcode-erp.smartsuite.offers
# hotcode-erp.smartsuite.procurement
# hotcode-erp.smartsuite.materials
# hotcode-erp.smartsuite.transport
```

**How to get the API key:**

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Create an API key for your project
3. Set it as `GEMINI_API_KEY` and `GOOGLE_API_KEY` in `.env`

**How to set up Application Default Credentials (for Vertex AI):**

```bash
gcloud auth application-default login
```

This creates a credentials file at `~/.config/gcloud/application_default_credentials.json`. Set this path as `GOOGLE_APPLICATION_CREDENTIALS` in `.env` for local development. In Cloud Run, credentials are provided automatically by the service account.

### Frontend (Next.js)

The Next.js frontend reads these environment variables at runtime (set automatically by `deploy.sh` in Cloud Run, or as shell exports locally):

| Variable | Default | Description |
|---|---|---|
| `BACKEND_URL` | `http://127.0.0.1:8000` | URL of the ADK agent backend |
| `ADK_APP_NAME` | `text2sql_agent` | Name of the ADK agent app |
| `GOOGLE_CLOUD_PROJECT` | — | GCP project ID (for auth) |
| `GOOGLE_CLOUD_LOCATION` | — | GCP region (for auth) |

For local development, no configuration is needed — the defaults connect to the local backend.

## Local Development

### 1. Start the Backend

```bash
./run_backend.sh
```

This runs the ADK API server on `http://localhost:8000`. It serves the `text2sql_agent` package and exposes endpoints like `/run_sse`, `/list-apps`, and session management.

### 2. Start the Frontend

```bash
cd nextjs
npm install
npm run dev
```

The Next.js dev server starts on `http://localhost:3000`. It proxies API requests to the backend at `http://127.0.0.1:8000`.

Open http://localhost:3000 in your browser.

## Cloud Deployment

Both the agent backend and the Next.js frontend deploy to **Google Cloud Run**.

### Deploy Everything

```bash
./deploy.sh
```

### Deploy Only the Agent Backend

```bash
./deploy.sh --agent-only
```

### Deploy Only the Next.js UI

The agent backend must be deployed first so the UI can connect to it.

```bash
./deploy.sh --ui-only
```

### What the deploy script does

1. Enables required GCP APIs (Cloud Run, Cloud Build, Vertex AI, BigQuery)
2. Builds the agent backend Docker image and deploys it to Cloud Run
3. Retrieves the agent backend URL
4. Builds the Next.js frontend and deploys it to Cloud Run with `BACKEND_URL` pointing to the agent
5. Prints both URLs

### Deployment configuration

Defaults can be overridden with environment variables:

```bash
export GOOGLE_CLOUD_PROJECT="your-project-id"   # default: hotcode-erp
export DEPLOY_REGION="us-central1"               # default: europe-west1
export AGENT_SERVICE_NAME="my-agent"             # default: text2sql-agent
export UI_SERVICE_NAME="my-ui"                   # default: text2sql-ui
```

## Architecture

```
┌─────────┐         ┌──────────────┐      ADK API      ┌────────────┐    BigQuery    ┌──────────┐
│ Browser │ ◄─────► │  Next.js UI  │ ◄───────────────► │  Text2SQL  │ ◄────────────► │ BigQuery │
│         │  HTTPS  │  (Cloud Run) │  BACKEND_URL/...   │   Agent    │                │  Tables  │
└─────────┘         └──────────────┘                    │ (Cloud Run)│                └──────────┘
                     Port 8080                          └────────────┘
                     API routes:                         Port 8080
                     /api/run_sse                        ADK endpoints:
                     /api/session                        /run_sse
                     /api/apps                           /list-apps
                     /api/health                         /apps/*/sessions
```

### Request Flow

1. User sends a message in the chat UI (e.g., "Show me 5 offers")
2. Next.js API route (`/api/run_sse`) forwards the request to the ADK backend
3. The ADK agent receives the message and:
   - Analyzes the natural language query
   - Generates SQL using Gemini
   - Executes the query on BigQuery via `bigquery_tools.py`
   - Streams the formatted response back
4. Next.js streams the SSE response to the browser
5. The chat UI renders results with markdown tables

### Features

- **Real-time streaming** via Server-Sent Events
- **Session management** with conversation context
- **Bilingual support** — English and Latvian queries
- **Read-only safety** — only SELECT queries are allowed
- **Markdown rendering** with table support

## Database Schema

The agent queries these BigQuery tables in `hotcode-erp.smartsuite`:

| Table | Description |
|---|---|
| `offers` | Procurement offers |
| `procurement` | Procurement data |
| `materials` | Materials catalog |
| `transport` | Transport/logistics |

All tables have a `language` column (`'en'` or `'lv'`). The agent auto-detects the query language and filters accordingly.

## Usage Examples

**English:**
- "Show me 5 offers"
- "How many materials are there?"
- "List all procurements with status completed"
- "Find offers from company XYZ"

**Latvian:**
- "Paradi 5 piedavajumus"
- "Cik ir materialu?"
- "Paradi visus iepirkumus"

## Troubleshooting

### Backend won't start

1. Check Python: `python3 --version` (needs 3.10+)
2. Install ADK: `pip install google-adk`
3. Authenticate: `gcloud auth application-default login`
4. Verify `.env` is configured in `text2sql_agent/`

### Frontend can't connect to backend

1. Ensure backend is running on port 8000
2. Check `BACKEND_URL` environment variable
3. Look at browser dev console and Next.js terminal for errors

### Cloud Run deployment fails

1. Check gcloud auth: `gcloud auth list`
2. Verify project: `gcloud config get-value project`
3. Check Cloud Build logs in the GCP Console
4. View service logs:
   ```bash
   gcloud run services logs read text2sql-agent --region=europe-west1
   gcloud run services logs read text2sql-ui --region=europe-west1
   ```

### BigQuery errors

1. Verify BigQuery API is enabled
2. Check that the Cloud Run service account has BigQuery Data Viewer role
3. Confirm the dataset exists: `hotcode-erp.smartsuite`
