# TradingAgents-MiniMax Architecture Documentation

## Overview
The TradingAgents-MiniMax project is a multi-agent stock analysis system built on the existing tradingagents framework. It provides a web interface for real-time agent execution tracking and historical report management, supporting multiple LLM providers.

## System Architecture

### Core Components
- **Trading Agents (`tradingagents/`)**: Existing agent-based trading system with analyst, researcher, and trader teams
- **Backend API (`backend/`)**: FastAPI-based REST API with full functionality
- **Frontend (`frontend/`)**: React-based web interface (Phase 4+)
- **Task Queue (`celery/`)**: Asynchronous task processing for long-running analyses
- **Database (`postgres/`)**: PostgreSQL for data persistence
- **Cache (`redis/`)**: Redis for caching and Celery broker

### Technology Stack
- **Backend**: FastAPI, Celery, Redis, PostgreSQL, SQLAlchemy, yfinance
- **TradingAgents Service**: FastAPI, HTTP API, Multi-LLM support
- **Frontend**: React, TypeScript, TailwindCSS (Phase 5+)
- **Deployment**: Docker Compose, Nginx
- **LLM Providers**: OpenAI, Anthropic, Google, OpenRouter, Ollama

## File Structure and Responsibilities

### Project Root
- `pyproject.toml`: Project dependencies and metadata
- `.env.example`: Environment variable template
- `.python-version`: Python version specification
- `uv.lock`: Lock file for dependency versions

### Docker Infrastructure (`docker/`)
- `compose/docker-compose.yml`: Main orchestration with 8 services
  - PostgreSQL 15 (port 5432)
  - Redis 7 (port 6379)
  - FastAPI Backend (port 8000)
  - Celery Worker, Beat, and Flower
  - TradingAgents Service (port 8001)
  - Nginx Frontend
- `backend/Dockerfile`: Python 3.10-slim based FastAPI container
- `frontend/Dockerfile`: Nginx static file server
- `tradingagents/`: TradingAgents standalone service
  - `Dockerfile`: Python 3.11-slim based container
  - `.dockerignore`: Build ignore configuration
  - `README.md`: Service documentation
- `nginx/`: Reverse proxy configuration
- `compose/init.sql/`: Database initialization scripts
  - `001_create_tables.sql`: PostgreSQL table structures
  - `002_create_indexes.sql`: Performance indexes
  - `003_create_views.sql`: Database views for reporting

### Trading Agents (`tradingagents/`)
- `agents/`: Individual trading agent implementations
- `graph/`: LangGraph-based agent coordination system
- `dataflows/`: Data processing utilities
- `app.py`: Standalone FastAPI service (Phase 4)
  - Provides HTTP API for stock analysis
  - Avoids direct module imports
  - Supports multi-LLM provider configuration
  - Runs on port 8001

### Backend API (`backend/`)

#### Core Infrastructure
- `app/main.py`: FastAPI application entry point with CORS middleware
- `app/core/database.py`: SQLAlchemy database connection and session management
- `app/core/cache.py`: Redis caching utilities with helper functions
- `app/core/config.py`: Environment variable management and service configurations
- `app/core/security.py`: API authentication and security utilities

#### API Routes
- `app/api/v1/`: API route definitions (fully implemented)
  - `stocks.py`: Stock data endpoints with real yfinance integration
    - `/search`: Stock search functionality
    - `/quote/{symbol}`: Real-time stock quotes with Redis caching
    - `/history/{symbol}`: Historical price data
    - `/indicators/{symbol}`: Technical indicators (SMA, EMA, RSI, MACD, Bollinger Bands, ADX)
  - `analysis.py`: Analysis task management with Celery integration
    - `/start`: Start analysis task via Celery
    - `/status/{task_id}`: Query analysis task status
    - `/result/{task_id}`: Get analysis results from database
    - `/history`: Analysis history records with pagination
  - `system.py`: System monitoring (health, config, logs, info)
    - `/health` - System health check
    - `/config` - System configuration
    - `/logs` - System logs
    - `/info` - System information
    - `/config/llm` - Update LLM configuration
    - `/config/api-keys` - Manage API keys
    - `/config/budget` - Set budget limits
    - `/config/llm/test` - Test LLM provider connections

- `app/api/deps.py`: Dependency injection for database, Redis, and Celery

#### Data Models
- `app/models/`: SQLAlchemy database models
  - `stocks.py`: Stock, StockPrice, StockIndicator models with proper relationships
  - `analysis.py`: AnalysisTask, AnalysisResult, AnalysisHistory models

#### Business Logic Layer
- `app/services/`: Business logic layer with full implementation
  - `data_service.py`: Complete implementation with:
    - yfinance integration for real-time and historical data
    - Redis caching for performance optimization
    - Technical indicators calculation
    - Database persistence methods
    - save_stock_data and get_saved_stock_data for data persistence
  - `analysis_service.py`: Complete implementation with:
    - Celery integration for async task processing
    - Database operations for all analysis tasks
    - Trading agents integration
    - Task progress tracking
    - Result storage and retrieval
  - `llm_service.py`: LLM management with:
    - Multi-provider support (OpenAI, Anthropic, Google, OpenRouter, Ollama)
    - API key management with encryption
    - Budget limits and usage tracking
    - Cost estimation and optimization suggestions
    - Connection testing for all LLM providers

#### LLM Management
- `app/api/v1/llm.py`: LLM API endpoints
  - `/providers` - Get supported LLM providers
  - `/usage` - Usage statistics and cost analysis
  - `/cost-estimate` - Estimate task costs
  - `/optimization-suggestions` - Cost optimization recommendations
- `app/api/v1/system.py`: LLM testing endpoint
  - `POST /config/llm/test` - Test LLM provider API connections
- `app/models/llm.py`: Database models for LLM management
  - `LLMProvider` - Provider information
  - `LLMConfig` - Configuration settings
  - `APIKey` - Encrypted API key storage
  - `BudgetLimit` - Budget constraints
  - `UsageLog` - Usage tracking
- `app/schemas/llm.py`: Pydantic schemas for LLM APIs
  - Provider, Config, APIKey, Budget, Usage schemas
  - APIKeyTestRequest, APIKeyTestResponse for connection testing
- `app/schemas/response.py`: Unified API response format

#### Security Utilities
- `app/utils/encryption.py`: API key encryption
  - PBKDF2HMAC + Fernet symmetric encryption
  - `encrypt_api_key()` / `decrypt_api_key()` / `mask_api_key()`

#### Celery Integration
- `worker.py`: Celery application configuration
- `app/tasks/`: Celery tasks package
  - `__init__.py`: Package initialization
  - `analysis_tasks.py`: Analysis task definitions with:
    - Trading agents integration
    - Result processing and storage
    - Progress tracking
    - Error handling

- `tests/test_main.py`: Unit tests for all API endpoints

#### Maintenance Tasks (Phase 4)
- `tasks/maintenance_tasks.py`: Scheduled maintenance tasks
  - `cleanup_old_cache()`: Hourly cache cleanup
  - `refresh_hot_stocks()`: 5-minute hot stocks refresh
  - `report_cache_stats()`: 10-minute cache statistics reporting
  - `cleanup_completed_tasks()`: Daily cleanup of old completed tasks

## Service Dependencies
- Backend depends on PostgreSQL, Redis, and TradingAgents service
- Celery workers depend on Redis, PostgreSQL, and TradingAgents service
- Celery Beat depends on Redis for scheduling
- Flower depends on Redis for monitoring
- TradingAgents service runs independently (port 8001)
- Frontend depends on Backend (Phase 5+)
- All services use the shared `tradingagents-network` for communication

## Data Flow

### Stock Data Flow
1. Client requests stock data via FastAPI endpoints
2. DataService checks Redis cache first
3. If not in cache, fetches from yfinance
4. Stores data in Redis cache with appropriate TTL
5. Persists data to PostgreSQL for historical records
6. Returns data to client

### Analysis Flow
1. Client starts analysis task via `/api/v1/analysis/start`
2. AnalysisService creates database record
3. Celery task is submitted to Redis broker
4. Celery worker calls TradingAgents service via HTTP API (`http://tradingagents:8001/analyze`)
5. TradingAgents service executes TradingAgentsGraph analysis
6. Results are returned to Celery worker via HTTP response
7. Results are formatted and stored in PostgreSQL
8. Results are cached in Redis (TTL: 1 hour)
9. Client polls status via `/api/v1/analysis/status/{task_id}`
10. Client retrieves results via `/api/v1/analysis/result/{task_id}` (cache-first)

## Implementation Details

### Database Integration
- All service methods use SQLAlchemy SessionLocal for database operations
- Proper error handling with try/except blocks and db.rollback()
- Database sessions are always closed in finally blocks

### Redis Caching (Phase 4 Enhanced)
**Cache TTL Strategy:**
| Cache Type | TTL | Prefix | Purpose |
|------------|-----|--------|---------|
| Stock Data | 30s | `stock:` | Real-time stock information |
| Stock Quote | 30s | `quote:` | Current price quotes |
| Indicators | 1h | `indicators:` | Technical analysis data |
| Analysis Result | 1h | `analysis:` | Completed analysis results |
| User Settings | 24h | `user:` | User preferences |
| Market Data | 1m | `market:` | Market overview data |

**Cache Utility Functions:**
- `cache_set()` / `cache_get()`: Basic operations
- `invalidate_cache_pattern()`: Pattern-based deletion
- `get_cache_stats()`: Redis statistics (memory, hit rate)
- `get_cache_keys_count()`: Count of keys per category

### Celery Task Processing (Phase 4 Enhanced)
**Task Retry Mechanism:**
- `autoretry_for`: RetryableError, ConnectionError, TimeoutError
- `max_retries`: 3 attempts
- `countdown`: 60 seconds initial delay
- `retry_backoff`: Exponential backoff enabled
- `retry_backoff_max`: 600 seconds (10 minutes)
- `retry_jitter`: Random jitter to prevent thundering herd

**Time Limits:**
- `soft_time_limit`: 25 minutes (warning)
- `time_limit`: 30 minutes (hard kill)

**Task Routing:**
- `tasks.analysis_tasks.*` → `analysis` queue
- `tasks.maintenance_tasks.*` → `maintenance` queue

**Scheduled Tasks (Celery Beat):**
| Task | Schedule | Queue | Purpose |
|------|----------|-------|---------|
| cleanup_old_cache | Every hour | maintenance | Clear expired cache |
| refresh_hot_stocks | Every 5 min | maintenance | Pre-cache popular stocks |
| report_cache_stats | Every 10 min | maintenance | Log cache metrics |
| cleanup_completed_tasks | Daily 2 AM | maintenance | Remove old task records |

### Trading Agents Integration (Phase 4 Enhanced)
**Microservice Architecture:**
- TradingAgents runs as a standalone FastAPI service (port 8001)
- Avoids direct module imports, uses HTTP API instead
- Provides `/analyze` endpoint for stock analysis
- Supports `/health` endpoint for service monitoring
- Configurable LLM providers via environment variables

**API Interface:**
```python
# Celery task calls TradingAgents service
response = requests.post(
    "http://tradingagents:8001/analyze",
    json={
        "symbol": symbol,
        "date": date,
        "analysts": ["market", "social", "news", "fundamentals"]
    }
)
```

**Benefits:**
1. **Modular**: Clear separation of concerns
2. **Scalable**: Can be scaled independently
3. **Reliable**: Network-level retry mechanisms
4. **Maintainable**: Independent deployment and updates
5. **Testable**: Can be tested in isolation

### Legacy Direct Integration (Deprecated)
- ~~TradingAgentsGraph is imported and instantiated in the Celery task~~
- ~~The propagate method is called with symbol and current date~~
- ~~Results are formatted to match the AnalysisResult model structure~~
- ~~Full state from trading agents is stored in agents_results field~~

## Security Considerations
- API keys are stored in environment variables
- **API keys for LLM providers are encrypted using PBKDF2HMAC + Fernet**
- CORS configuration limits origins
- Database connections use connection pooling
- Health checks ensure service availability
- All API endpoints have proper error handling with HTTPException

## Performance Optimizations
- Redis caching reduces API calls to external data sources
- Cache-first strategy for analysis results (1 hour TTL)
- Database indexes optimize query performance
- Async task processing with Celery for long-running analyses
- Proper resource cleanup with finally blocks
- Task acknowledgment after completion (`task_acks_late`)
- Single prefetch multiplier for fair task distribution

## LLM Cost Management
- Usage tracking per provider/model with token counts and costs
- Budget limits with warning thresholds
- Cost estimation before task execution
- Optimization suggestions (low-cost/balanced/high-performance strategies)
- Connection testing for provider validation and troubleshooting

## Docker Services (Phase 4)
| Service | Port | Purpose |
|---------|------|---------|
| PostgreSQL | 5432 | Data persistence |
| Redis | 6379 | Cache & Celery broker |
| Backend | 8000 | FastAPI application |
| Celery Worker | - | Async task execution |
| Celery Beat | - | Task scheduling |
| Flower | 5555 | Task monitoring UI |
| TradingAgents | 8001 | Standalone TradingAgents service |
| Frontend | 80/443 | Nginx web server (Phase 5+) |