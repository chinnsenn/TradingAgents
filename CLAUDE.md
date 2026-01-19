<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

# CLAUDE.md - TradingAgents Architecture & Guidelines

## Architecture Overview
- **Backend**: FastAPI + Celery (Redis Broker/Backend) + PostgreSQL. Async architecture for long-running financial analysis tasks.
- **Frontend**: Next.js 16 (App Router) + Shadcn/ui + TailwindCSS. Real-time updates via WebSocket with HTTP fallback.
- **Data Flow**: User Request -> API -> Celery Task -> Agents (Graph) -> Redis PubSub -> WebSocket -> Frontend.
- **Infrastructure**: Docker Compose based. **All services synced to host timezone (Asia/Shanghai) via /etc/localtime.**

## Core Directories
- `backend/`: FastAPI app, Celery workers, agents logic (`app/graph`), database models (`app/models`).
- `frontend/`: Next.js application. `app/live` for real-time task view, `hooks/useRealtimeTask.ts` for WS logic.
- `docker/`: Dockerfiles and compose configurations.
- `tradingagents/`: Core trading logic library (shared).

## Development Guidelines

### Timezone Handling
- **Rule**: All Docker containers MUST use `TZ=Asia/Shanghai` and mount `/etc/localtime`.
- **Reason**: To ensure `datetime.now()` in Python matches the user's wall-clock time for accurate duration calculation and logging.
- **Frontend**: Use `Date.now()` (local) for duration calculations. Backend timestamps (ISO 8601) will align with local time.

### State Management (Real-time)
- **Hybrid Pattern**: WebSocket is the "Single Source of Truth" for progress when `status === 'running'`.
- **Conflict Resolution**: HTTP polling data MUST NOT overwrite WebSocket progress if the HTTP data is stale/coarse (lower progress value).
- **Implementation**: See `useRealtimeTask.ts` for the merge logic.

### Commands
- Start Dev: `docker-compose -f docker/compose/docker-compose.yml up -d`
- Rebuild: `docker-compose -f docker/compose/docker-compose.yml up -d --build`
- Backend Tests: `pytest tests/backend`
- Frontend Lint: `npm run lint`

## Recent Changes
- **2025-01-05**: Fixed timezone sync issues by enforcing host timezone in Docker.
- **2025-01-05**: Fixed progress bar flickering by prioritizing WebSocket state over HTTP polling state in `useRealtimeTask`.
