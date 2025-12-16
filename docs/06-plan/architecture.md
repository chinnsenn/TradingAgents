# TradingAgents-MiniMax Architecture Documentation

## Overview
The TradingAgents-MiniMax project is a multi-agent stock analysis system built on the existing tradingagents framework. It provides a web interface for real-time agent execution tracking and historical report management, supporting multiple LLM providers.

## System Architecture

### Core Components
- **Trading Agents (`tradingagents/`)**: Existing agent-based trading system with analyst, researcher, and trader teams
- **Backend API (`backend/`)**: FastAPI-based REST API and WebSocket services
- **Frontend (`frontend/`)**: React-based web interface
- **Task Queue (`celery/`)**: Asynchronous task processing for long-running analyses
- **Database (`postgres/`)**: PostgreSQL for data persistence
- **Cache (`redis/`)**: Redis for caching and Celery broker

### Technology Stack
- **Backend**: FastAPI, Celery, Redis, PostgreSQL, SQLAlchemy
- **Frontend**: React, TypeScript, TailwindCSS
- **Deployment**: Docker Compose, Nginx
- **LLM Providers**: OpenAI, Anthropic, Google, OpenRouter, Ollama

## File Structure and Responsibilities

### Project Root
- `pyproject.toml`: Project dependencies and metadata
- `.env.example`: Environment variable template
- `.python-version`: Python version specification
- `uv.lock`: Lock file for dependency versions

### Docker Infrastructure (`docker/`)
- `compose/docker-compose.yml`: Main orchestration file with all services
- `backend/Dockerfile`: Backend service containerization
- `frontend/Dockerfile`: Frontend service containerization
- `nginx/`: Nginx configuration files

### Trading Agents (`tradingagents/`)
- `agents/`: Individual trading agent implementations
- `graph/`: LangGraph-based agent coordination system
- `dataflows/`: Data processing utilities

### Backend API (`backend/`)
- `app/main.py`: FastAPI application entry point
- `app/api/v1/`: API route definitions (stocks, analysis, system)
- `app/models/`: Database models
- `app/schemas/`: API request/response schemas
- `app/services/`: Business logic implementation
- `app/core/`: Core configurations and utilities

## Service Dependencies
- Backend depends on PostgreSQL and Redis
- Celery workers depend on Redis and PostgreSQL
- Frontend depends on Backend
- All services use the shared network for communication

## Data Flow
1. User requests come through the frontend to the backend API
2. Long-running analyses are queued to Celery via Redis
3. Results are stored in PostgreSQL and cached in Redis
4. Frontend polls or receives WebSocket updates for progress

## Security Considerations
- API keys are stored in environment variables
- CORS configuration limits origins
- Database connections use connection pooling
- Health checks ensure service availability