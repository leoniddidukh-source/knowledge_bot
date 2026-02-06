# Text2SQL Agent with UI

A full-stack application that converts natural language queries to SQL and executes them on BigQuery. Built with Google ADK (Agent Development Kit) for the backend and Node.js/Express for the frontend.

## 📁 Project Structure

```
vertex_ai_agents/
├── text2sql_agent/          # Backend: Vertex AI Agent (Python + ADK)
│   ├── agent.py             # Main agent logic
│   ├── bigquery_tools.py    # BigQuery integration tools
│   ├── __init__.py          # Package initialization
│   └── requirements.txt     # Python dependencies
│
├── ui/                      # Frontend: Web UI (Node.js + Express)
│   ├── server.js            # Express server with API proxy
│   ├── public/
│   │   └── index.html       # Single-page chat UI
│   ├── package.json         # Node.js dependencies
│   └── Dockerfile           # Container for Cloud Run deployment
│
├── run_backend.sh           # Start backend locally
├── run_frontend.sh          # Start frontend locally
├── start_local.sh           # Start both servers together
├── deploy.sh                # Deploy to Google Cloud
└── README.md                # This file
```

## 🚀 Quick Start (Local Development)

### Prerequisites

- Python 3.8+
- Node.js 16+
- npm
- Google Cloud SDK
- Google Cloud Project with BigQuery enabled

### Option 1: Start Everything at Once

```bash
./start_local.sh
```

This will:
1. Install UI dependencies
2. Start the backend on port 8000
3. Start the frontend on port 3000
4. Open http://localhost:3000 in your browser

### Option 2: Start Servers Separately

**Terminal 1 - Backend:**
```bash
./run_backend.sh
```

**Terminal 2 - Frontend:**
```bash
./run_frontend.sh
```

Then open http://localhost:3000 in your browser.

## 🔧 Manual Setup

### Backend Setup

1. **Install Python dependencies:**
   ```bash
   cd text2sql_agent
   pip install -r requirements.txt
   ```

2. **Set up Google Cloud authentication:**
   ```bash
   # Authenticate with Google Cloud
   gcloud auth application-default login

   # Set your project ID
   export GOOGLE_CLOUD_PROJECT="hotcode-erp"

   # Configure Application Default Credentials path
   export GOOGLE_APPLICATION_CREDENTIALS="$HOME/.config/gcloud/application_default_credentials.json"
   ```

   **Important:** You must also configure the credentials in `text2sql_agent/.env`:
   ```bash
   cd text2sql_agent
   cp .env.example .env
   # Edit .env and set:
   # GOOGLE_APPLICATION_CREDENTIALS="/Users/your-username/.config/gcloud/application_default_credentials.json"
   ```

3. **Run the backend server:**
   ```bash
   cd text2sql_agent
   python3 -m google.adk.cli api_server --port 8000 .
   ```

   Backend will be available at: `http://localhost:8000`

### Frontend Setup

1. **Install Node.js dependencies:**
   ```bash
   cd ui
   npm install
   ```

2. **Configure backend URL:**
   ```bash
   export AGENT_URL="http://localhost:8000"
   export PORT=3000
   ```

3. **Run the frontend server:**
   ```bash
   cd ui
   npm start
   ```

   Frontend will be available at: `http://localhost:3000`

## ☁️ Cloud Deployment

### Deploy Both Agent and UI

```bash
./deploy.sh
```

### Deploy Only the Agent

```bash
./deploy.sh --agent-only
```

### Deploy Only the UI

```bash
./deploy.sh --ui-only
```

The deployment script will:
1. Deploy the agent to Vertex AI Agent Engine
2. Build and deploy the UI to Cloud Run
3. Automatically configure the UI to connect to the deployed agent
4. Provide you with the UI URL

## 🎯 How It Works

### Architecture

```
┌─────────┐      HTTP      ┌──────────┐    ADK API    ┌────────────┐    BigQuery    ┌──────────┐
│ Browser │ ◄────────────► │ Express  │ ◄───────────► │ Text2SQL   │ ◄────────────► │ BigQuery │
│   UI    │   (port 3000)  │  Server  │  (port 8000)  │   Agent    │                │ Database │
└─────────┘                └──────────┘                └────────────┘                └──────────┘
```

### Request Flow

1. **User sends a message** through the web UI (e.g., "Show me 5 offers")
2. **Frontend** sends the message to `/api/chat` endpoint
3. **Express server** proxies the request to the backend agent
4. **ADK Agent** receives the message and:
   - Analyzes the natural language query
   - Generates appropriate SQL
   - Executes the query on BigQuery
   - Formats the results
5. **Response streams back** through the proxy to the UI
6. **UI renders** the results as an interactive table

### Key Features

- **Real-time streaming**: See responses as they're generated
- **Interactive tables**: Grid.js powered sortable, searchable tables
- **Session management**: Maintains conversation context
- **Error handling**: Automatic retry on failures
- **Multi-language**: Supports both English and Latvian queries
- **Dark theme**: Modern, professional UI

## 🛠️ Development

### Backend Development

The backend agent is built with Google ADK and includes:

- **Agent Definition** (text2sql_agent/agent.py): Main LLM agent with instructions
- **BigQuery Tools** (text2sql_agent/bigquery_tools.py): Functions for querying BigQuery
- **Schema Knowledge**: Embedded table schemas for offers, procurement, materials, and transport

To modify the agent behavior, edit `text2sql_agent/agent.py`.

### Frontend Development

The frontend is a single-page application with:

- **Express Server** (ui/server.js): API proxy and static file serving
- **Chat UI** (ui/public/index.html): Interactive chat interface with Grid.js tables

To modify the UI, edit `ui/public/index.html`.

### Environment Variables

**Backend:**
- `GOOGLE_CLOUD_PROJECT`: Your GCP project ID (default: "hotcode-erp")
- `GOOGLE_APPLICATION_CREDENTIALS`: Path to your service account key or ADC file (required for BigQuery access)
- `GCP_PROJECT_ID`: Alternative project ID variable used by BigQuery tools
- `PORT`: Backend server port (default: 8000)

**Frontend:**
- `AGENT_URL`: Backend URL (default: "http://localhost:8000" for local, set by deploy script for cloud)
- `PORT`: Frontend server port (default: 3000)
- `GOOGLE_CLOUD_PROJECT`: GCP project ID
- `GOOGLE_CLOUD_LOCATION`: GCP region

## 📝 Usage Examples

Once the servers are running, try these queries:

**English:**
- "Show me 5 offers"
- "How many materials are there?"
- "List all procurements with status completed"
- "Find offers from company XYZ"
- "Show transport records for January"

**Latvian:**
- "Parādi 5 piedāvājumus"
- "Cik ir materiālu?"
- "Parādi visus iepirkumus"

## 🔍 Troubleshooting

### Backend won't start

1. Check Python version: `python3 --version` (should be 3.8+)
2. Install ADK: `pip install google-adk`
3. Check authentication: `gcloud auth application-default login`
4. Verify project: `echo $GOOGLE_CLOUD_PROJECT`

### Frontend won't connect to backend

1. Ensure backend is running on port 8000
2. Check `AGENT_URL` environment variable
3. Look at browser console for errors
4. Check backend logs: `tail -f /tmp/text2sql-backend.log`

### BigQuery errors

1. Verify BigQuery API is enabled in your GCP project
2. Check that you have permissions to query the dataset
3. Ensure the dataset and tables exist: `hotcode-erp.smartsuite.*`

### Authentication errors (File not found)

If you see: `DefaultCredentialsError: File /absolute/path/to/your/key.json was not found`:

1. **Set up Application Default Credentials:**
   ```bash
   gcloud auth application-default login
   ```

2. **Configure the .env file:**
   ```bash
   # Edit text2sql_agent/.env and set:
   GOOGLE_APPLICATION_CREDENTIALS="/Users/your-username/.config/gcloud/application_default_credentials.json"
   ```

3. **Export the variable in your shell:**
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="$HOME/.config/gcloud/application_default_credentials.json"
   ```

4. **Restart the backend server** to pick up the new credentials

### Deployment issues

1. Verify you're authenticated: `gcloud auth list`
2. Check project: `gcloud config get-value project`
3. Enable required APIs:
   ```bash
   gcloud services enable aiplatform.googleapis.com
   gcloud services enable run.googleapis.com
   gcloud services enable cloudbuild.googleapis.com
   ```

## 📊 Database Schema

The agent works with these BigQuery tables in `hotcode-erp.smartsuite`:

- `offers`: Procurement offers (Latvian and English)
- `procurement`: Procurement data
- `materials`: Materials catalog
- `transport`: Transport/logistics data

Each table has a `language` column ('en' or 'lv') for bilingual support.

## 🤝 Contributing

To add new features:

1. **Backend**: Add new tools in `bigquery_tools.py` and register them in `agent.py`
2. **Frontend**: Modify `server.js` for API changes or `index.html` for UI changes
3. Test locally with `./start_local.sh`
4. Deploy with `./deploy.sh`

## 📄 License

This project is part of the Piche/HotCode ERP system.

## 🆘 Support

For issues or questions:
1. Check the logs (`/tmp/text2sql-*.log` for local, Cloud Logging for deployed)
2. Review the agent instructions in `text2sql_agent/agent.py`
3. Check the API proxy logic in `ui/server.js`
