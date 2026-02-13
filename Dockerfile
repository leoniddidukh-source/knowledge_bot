# Agent Backend - ADK API Server on Cloud Run
FROM python:3.12-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python dependencies
COPY text2sql_agent/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy the agent package
COPY text2sql_agent/ ./text2sql_agent/

# Cloud Run sets PORT env var (default 8080)
ENV PORT=8080
EXPOSE 8080

# Run ADK API server - serves agents from current directory
CMD python3 -m google.adk.cli api_server --host 0.0.0.0 --port ${PORT} .
