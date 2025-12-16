# Docker Configuration for TradingAgents-MiniMax

This directory contains all Docker-related configuration for the TradingAgents-MiniMax project.

## Directory Structure

- `compose/` - Main docker-compose.yml file and compose configuration
- `backend/` - Backend service Dockerfile
- `frontend/` - Frontend service Dockerfile
- `nginx/` - Nginx configuration files

## Services

The Docker Compose configuration includes:

- **postgres**: PostgreSQL database for data persistence
- **redis**: Redis for caching and Celery broker
- **backend**: FastAPI application server
- **celery-worker**: Celery workers for async task processing
- **celery-beat**: Celery beat for scheduled tasks
- **celery-flower**: Flower monitoring for Celery
- **frontend**: Nginx serving the React frontend

## Usage

To start all services:

```bash
docker-compose -f docker/compose/docker-compose.yml up -d
```

To stop all services:

```bash
docker-compose -f docker/compose/docker-compose.yml down
```