const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Agent API configuration
// For local development: http://localhost:8000
// For production: Cloud Run URL or Vertex AI endpoint
const AGENT_URL = process.env.AGENT_URL || 'http://localhost:8000';
console.log("AGENT_URL:", AGENT_URL);
// Google Cloud configuration (for authenticated requests)
const GOOGLE_CLOUD_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || 'hotcode-erp';
const GOOGLE_CLOUD_LOCATION = process.env.GOOGLE_CLOUD_LOCATION || 'europe-west1';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper function to get authentication headers if needed
async function getAuthHeaders() {
    const headers = {
        'Content-Type': 'application/json',
    };

    // If running in authenticated mode, try to get identity token
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_GENAI_USE_VERTEXAI) {
        try {
            const { GoogleAuth } = require('google-auth-library');
            const auth = new GoogleAuth();
            const client = await auth.getIdTokenClient(AGENT_URL);
            const token = await client.idTokenProvider.fetchIdToken(AGENT_URL);
            headers['Authorization'] = `Bearer ${token}`;
        } catch (error) {
            console.log('Running without authentication (agent allows unauthenticated access)');
        }
    }

    return headers;
}

// Proxy endpoint for agent API
app.post('/api/chat', async (req, res) => {
    const { message, sessionId, userId, appName } = req.body;

    try {
        const headers = await getAuthHeaders();

        // Determine the correct endpoint based on AGENT_URL
        // ADK local server uses /run_sse endpoint with app_name in the path
        const isLocal = AGENT_URL.includes('localhost');
        const endpoint = isLocal
            ? `${AGENT_URL}/apps/${appName || 'text2sql_agent'}/users/${userId || 'local-user'}/sessions/${sessionId || 'default'}/run_sse`
            : `${AGENT_URL}/run_sse`;

        const agentResponse = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                new_message: {
                    role: 'user',
                    parts: [{ text: message }]
                }
            })
        });

        if (!agentResponse.ok) {
            const errorText = await agentResponse.text();
            console.error('Agent error:', agentResponse.status, errorText);
            return res.status(agentResponse.status).json({
                error: `Agent returned ${agentResponse.status}: ${errorText}`
            });
        }

        // Set headers for SSE
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');

        // Stream the response
        const reader = agentResponse.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            res.write(chunk);
        }

        res.end();
    } catch (error) {
        console.error('Error proxying to agent:', error);
        res.status(500).json({ error: error.message });
    }
});

// Create session endpoint
app.post('/api/session', async (req, res) => {
    const { userId, appName } = req.body;

    try {
        // For ADK local server, we just generate a session ID
        // The actual session is created when the first message is sent
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        res.json({ id: sessionId });
    } catch (error) {
        console.error('Error creating session:', error);
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        res.json({ id: sessionId });
    }
});

// List apps endpoint
app.get('/api/apps', async (req, res) => {
    try {
        const headers = await getAuthHeaders();
        const response = await fetch(`${AGENT_URL}/apps`, { headers });

        if (response.ok) {
            const data = await response.json();
            res.json(data);
        } else {
            // Return default app list
            res.json(['text2sql_agent']);
        }
    } catch (error) {
        console.error('Error listing apps:', error);
        // Return default app list on error
        res.json(['text2sql_agent']);
    }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        const response = await fetch(`${AGENT_URL}/apps`);
        if (response.ok) {
            res.json({ status: 'healthy', agentUrl: AGENT_URL });
        } else {
            res.status(503).json({ status: 'unhealthy', error: 'Agent not responding' });
        }
    } catch (error) {
        res.status(503).json({ status: 'unhealthy', error: error.message });
    }
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`\n🚀 Text2SQL UI running at http://localhost:${PORT}`);
    console.log(`📡 Agent URL: ${AGENT_URL}`);
    console.log(`☁️  Project: ${GOOGLE_CLOUD_PROJECT}`);
    console.log(`📍 Location: ${GOOGLE_CLOUD_LOCATION}\n`);
});
