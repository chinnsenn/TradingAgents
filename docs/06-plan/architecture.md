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
- `compose/docker-compose.yml`: Main orchestration with 7 services
  - PostgreSQL 15 (port 5432)
  - Redis 7 (port 6379)
  - FastAPI Backend (port 8000)
  - Celery Worker, Beat, and Flower
  - Nginx Frontend
- `backend/Dockerfile`: Python 3.10-slim based FastAPI container
- `frontend/Dockerfile`: Nginx static file server
- `nginx/`: Reverse proxy configuration
- `compose/init.sql/`: Database initialization scripts
  - `001_create_tables.sql`: PostgreSQL table structures
  - `002_create_indexes.sql`: Performance indexes
  - `003_create_views.sql`: Database views for reporting

### Trading Agents (`tradingagents/`)
- `agents/`: Individual trading agent implementations
- `graph/`: LangGraph-based agent coordination system
- `dataflows/`: Data processing utilities

### Backend API (`backend/`)
- `app/main.py`: FastAPI application entry point with CORS middleware
- `app/api/v1/`: API route definitions
  - `stocks.py`: Stock data endpoints (search, quote, history, indicators)
  - `analysis.py`: Analysis task management (start, status, result, history)
  - `system.py`: System monitoring (health, config, logs, info)
- `app/api/deps.py`: Dependency injection for database, Redis, and Celery
- `app/models/`: SQLAlchemy database models
  - `stocks.py`: Stock, StockPrice, StockIndicator models
  - `analysis.py`: AnalysisTask, AnalysisResult, AnalysisHistory models
- `app/services/`: Business logic layer
  - `data_service.py`: Stock data fetching and caching (yfinance integration ready)
  - `analysis_service.py`: Analysis task management and Celery integration
- `app/core/`: Core configurations
  - `config.py`: Environment variable management and service configurations
  - `security.py`: API authentication and security utilities
- `app/utils/helpers.py`: Utility functions for data formatting and validation
- `tests/test_main.py`: Unit tests for all API endpoints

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