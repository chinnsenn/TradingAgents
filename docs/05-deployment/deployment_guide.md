# TradingAgents Web Interface 部署指南

## 目录

1. [概述](#概述)
2. [系统架构](#系统架构)
3. [部署环境要求](#部署环境要求)
4. [快速开始](#快速开始)
5. [Docker Compose 配置详解](#docker-compose-配置详解)
6. [环境变量配置详解](#环境变量配置详解)
7. [服务配置详解](#服务配置详解)
8. [部署步骤](#部署步骤)
9. [验证部署](#验证部署)
10. [日常运维](#日常运维)
11. [故障排除](#故障排除)
12. [性能优化](#性能优化)
13. [安全配置](#安全配置)
14. [生产环境部署](#生产环境部署)
15. [常见问题](#常见问题)

---

## 概述

TradingAgents Web Interface 是一个基于微服务架构的现代化股票分析平台，支持多智能体协作的AI驱动投资分析。本指南将详细介绍如何部署和配置该系统。

### 核心特性

- **多LLM提供商支持**：OpenAI、Anthropic、Google、OpenRouter、Ollama
- **实时分析监控**：WebSocket实时通信
- **分布式任务处理**：Celery + Redis
- **容器化部署**：Docker + Docker Compose
- **可视化界面**：React + TypeScript
- **成本控制**：预算管理和使用量监控

---

## 系统架构

### 架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        前端 (Nginx)                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Dashboard │  │  Live View │  │  History │  │  Settings │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│           │           │           │           │             │
│           └───────────┼───────────┼───────────┘             │
│                       │           │                         │
│                   WebSocket (实时双向通信)                       │
└───────────────────────┼───────────┼─────────────────────────┘
                        │           │
            ┌───────────┘           └────────────┐
            │                                   │
┌───────────▼───────────┐     ┌────────────────▼──────────┐
│     后端 (FastAPI)     │     │     Celery Worker      │
│  ┌─────────────────┐  │     │  ┌─────────────────┐   │
│  │   REST API      │  │     │  │  AnalysisTask   │   │
│  └─────────────────┘  │     │  └─────────────────┘   │
│  ┌─────────────────┐  │     │  ┌─────────────────┐   │
│  │ WebSocket Manager│  │     │  │  TradingAgents  │   │
│  └─────────────────┘  │     │  └─────────────────┘   │
│  ┌─────────────────┐  │     │                        │
│  │ Task Manager    │  │     │                        │
│  └─────────────────┘  │     │                        │
└───────────┬───────────┘     └────────────┬───────────┘
            │                               │
            └───────────┬───────────────────┘
                        │
            ┌───────────▼───────────┐
            │      Redis            │
            │  ┌─────────────────┐  │
            │  │  消息代理 (Broker)  │  │
            │  └─────────────────┘  │
            │  ┌─────────────────┐  │
            │  │  结果后端 (Result) │  │
            │  └─────────────────┘  │
            │  ┌─────────────────┐  │
            │  │  缓存 (Cache)     │  │
            │  └─────────────────┘  │
            └────────────────────────┘
```

### 组件说明

| 组件 | 描述 | 端口 |
|------|------|------|
| **Frontend (Nginx)** | 前端静态文件服务和反向代理 | 80, 443 |
| **Backend (FastAPI)** | REST API 和 WebSocket 服务 | 8000 |
| **Celery Worker** | 异步任务处理器 | N/A |
| **Celery Flower** | 任务监控界面 | 5555 |
| **Redis** | 消息代理和缓存 | 6379 |

---

## 部署环境要求

### 最低要求

| 资源 | 配置 | 说明 |
|------|------|------|
| **CPU** | 2 核心 | 支持 x86_64/ARM64 |
| **内存** | 4 GB | 推荐 8 GB |
| **存储** | 20 GB | SSD 推荐 |
| **操作系统** | Linux/Windows/macOS | Docker 支持 |
| **Docker** | 20.10+ | 容器运行时 |
| **Docker Compose** | 2.0+ | 服务编排 |

### 推荐配置

| 资源 | 配置 | 说明 |
|------|------|------|
| **CPU** | 4+ 核心 | 支持并发分析 |
| **内存** | 8-16 GB | 支持大模型 |
| **存储** | 50+ GB | 存储历史数据 |
| **操作系统** | Ubuntu 20.04+ / CentOS 8+ | 生产环境推荐 |
| **Docker** | 24.0+ | 性能优化 |
| **Docker Compose** | 2.20+ | 功能完整 |

### 依赖软件

- **Docker Engine** - 容器运行时
- **Docker Compose** - 多容器编排
- **Git** - 代码管理（可选）

### 网络要求

- **入站端口**：
  - 80/443 (HTTP/HTTPS) - Web 界面
  - 5555 (可选) - Celery Flower 监控
  - 8000 (开发/调试) - 直接 API 访问
  - 6379 (内网) - Redis 数据库

- **出站端口**：
  - 443 (HTTPS) - LLM API 调用
  - 443 (HTTPS) - 外部数据源 API

---

## 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd TradingAgents-MiniMax
```

### 2. 配置环境变量

```bash
cd docs/05-deployment
cp .env.example .env
```

编辑 `.env` 文件，配置必需的 API 密钥：

```bash
# 至少配置一个 LLM 提供商
OPENAI_API_KEY=sk-your-openai-api-key

# 配置数据源
ALPHA_VANTAGE_API_KEY=your-alpha-vantage-api-key

# 或使用免费数据源
DATA_SOURCE=yfinance
```

### 3. 启动服务

```bash
docker-compose up -d
```

### 4. 访问系统

- **Web 界面**：http://localhost
- **API 文档**：http://localhost/api/docs
- **Celery 监控**：http://localhost:5555

---

## Docker Compose 配置详解

### 服务配置

#### 1. Redis 服务

```yaml
redis:
  image: redis:7-alpine
  container_name: tradingagents-redis
  restart: unless-stopped
  ports:
    - "6379:6379"
  volumes:
    - redis_data:/data
  command: redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
```

**关键配置**：
- `image: redis:7-alpine` - 使用 Redis 7 轻量级镜像
- `--appendonly yes` - 启用 AOF 持久化
- `--maxmemory 512mb` - 限制内存使用
- `--maxmemory-policy allkeys-lru` - LRU 策略

#### 2. 后端服务

```yaml
backend:
  build:
    context: ../../../
    dockerfile: docs/05-deployment/backend/Dockerfile
  container_name: tradingagents-backend
  restart: unless-stopped
  ports:
    - "8000:8000"
  environment:
    - REDIS_URL=redis://redis:6379/0
    - CELERY_BROKER_URL=redis://redis:6379/0
    - CELERY_RESULT_BACKEND=redis://redis:6379/0
    # ... 更多环境变量
  volumes:
    - ../../results:/app/results
    - ../../cache:/app/cache
  depends_on:
    redis:
      condition: service_healthy
```

**关键配置**：
- `build` - 使用自定义 Dockerfile 构建镜像
- `volumes` - 挂载结果和缓存目录
- `depends_on` - 确保 Redis 启动后再启动
- `healthcheck` - 健康检查

#### 3. Celery Worker

```yaml
celery-worker:
  build:
    context: ../../../
    dockerfile: docs/05-deployment/backend/Dockerfile
  container_name: tradingagents-celery-worker
  command: celery -m app.celery_app worker --loglevel=info --concurrency=2 --queues=analysis
```

**关键配置**：
- `command` - Celery Worker 启动命令
- `--concurrency=2` - 并发工作进程数
- `--queues=analysis` - 监听的分析队列

#### 4. Celery Flower

```yaml
celery-flower:
  build:
    context: ../../../
    dockerfile: docs/05-deployment/backend/Dockerfile
  container_name: tradingagents-celery-flower
  ports:
    - "5555:5555"
  command: celery -m app.celery_app flower --port=5555
```

**功能**：Web UI 监控 Celery 任务

#### 5. 前端服务

```yaml
frontend:
  build:
    context: ../../../
    dockerfile: docs/05-deployment/frontend/Dockerfile
  container_name: tradingagents-frontend
  ports:
    - "80:80"
    - "443:443"
  volumes:
    - ../../docs/05-deployment/nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    - ../../docs/05-deployment/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
  depends_on:
    - backend
```

**功能**：
- 提供前端静态文件
- 反向代理到后端 API
- SSL 终止

### 网络配置

```yaml
networks:
  tradingagents-network:
    driver: bridge
```

所有服务连接到同一网络，实现服务间通信。

### 卷配置

```yaml
volumes:
  redis_data:
    driver: local
```

持久化 Redis 数据，防止容器重启后数据丢失。

---

## 环境变量配置详解

### 必需配置

#### 1. LLM API 密钥

```bash
# OpenAI (推荐，默认)
OPENAI_API_KEY=sk-your-openai-api-key

# Anthropic
ANTHROPIC_API_KEY=sk-ant-your-anthropic-api-key

# Google
GOOGLE_API_KEY=your-google-api-key

# OpenRouter
OPENROUTER_API_KEY=sk-or-your-openrouter-api-key
```

**说明**：
- 至少配置一个 LLM 提供商
- OpenAI 是默认提供商，功能最全面
- Anthropic 安全性高，对话能力强
- Google Gemini 适合长文本处理
- OpenRouter 提供免费模型
- Ollama 本地运行，无需 API 密钥

#### 2. 数据源配置

```bash
# Alpha Vantage API 密钥 (获取股价数据)
ALPHA_VANTAGE_API_KEY=your-alpha-vantage-api-key

# 数据源选择
DATA_SOURCE=yfinance  # 免费，Yahoo Finance
# 或
DATA_SOURCE=alpha_vantage  # 需API密钥，更稳定
```

**推荐**：
- 开发/测试：`DATA_SOURCE=yfinance`
- 生产环境：`DATA_SOURCE=alpha_vantage`

### 可选配置

#### 1. LLM 模型配置

```bash
# 默认提供商
LLM_PROVIDER=openai

# 快速思考模型 (日常分析)
QUICK_THINK_MODEL=gpt-4o-mini

# 深度思考模型 (复杂分析)
DEEP_THINK_MODEL=o4-mini
```

**模型选择参考**：

| 模型类型 | 成本 | 速度 | 质量 | 适用场景 |
|----------|------|------|------|----------|
| gpt-4o-mini | 低 | 快 | 良好 | 日常分析 |
| gpt-4o | 中 | 中 | 优秀 | 标准分析 |
| o4-mini | 中 | 中 | 优秀 | 深度分析 |
| o1 | 高 | 慢 | 最佳 | 复杂决策 |

#### 2. 分析参数

```bash
# 研究深度 (1-5)
DEFAULT_RESEARCH_DEPTH=3

# 辩论轮数
MAX_DEBATE_ROUNDS=3
```

**说明**：
- 深度 1：快速分析，成本低 (~ $0.50)
- 深度 3：标准分析，平衡 (~ $2.00)
- 深度 5：深度分析，全面 (~ $5.00)

#### 3. 预算控制

```bash
# 月度预算 (美元)
MONTHLY_BUDGET_USD=100

# 警告阈值
BUDGET_WARNING_THRESHOLD=0.8  # 80%

# 硬限制
HARD_LIMIT=false  # 达到预算时是否停止
```

#### 4. 安全配置

```bash
# API 密钥 (生产环境必须更改)
API_SECRET_KEY=your-secret-key-change-this-in-production

# 允许的主机
ALLOWED_HOSTS=*

# CORS 源
CORS_ORIGINS=http://localhost:3000,http://localhost:8080
```

#### 5. 性能调优

```bash
# Celery Worker 并发数
CELERY_WORKER_CONCURRENCY=2

# 任务超时
CELERY_TASK_SOFT_TIME_LIMIT=3600  # 1小时
CELERY_TASK_TIME_LIMIT=3900
```

**并发数建议**：
- 2 核 CPU：2-4
- 4 核 CPU：4-8
- 8+ 核 CPU：8-16

---

## 服务配置详解

### 后端服务 (FastAPI)

#### 主要功能

1. **REST API**
   - 分析任务管理
   - 历史记录查询
   - LLM 配置管理
   - 系统健康检查

2. **WebSocket**
   - 实时进度推送
   - 日志流传输
   - 报告片段推送

3. **任务管理**
   - Celery 任务调度
   - 任务状态跟踪
   - 结果持久化

#### 端口配置

- **8000**：主服务端口
- **健康检查**：`/health`

#### 日志

```bash
# 日志级别
LOG_LEVEL=INFO  # DEBUG/INFO/WARNING/ERROR

# 日志位置
LOG_DIR=/app/logs
```

### Celery Worker

#### 主要功能

1. **异步任务处理**
   - 股票分析任务
   - LLM 调用
   - 数据处理

2. **任务监控**
   - 状态跟踪
   - 进度更新
   - 错误处理

#### 启动参数

```bash
celery -m app.celery_app worker \
  --loglevel=info \
  --concurrency=2 \
  --queues=analysis
```

#### Flower 监控

- **URL**：http://localhost:5555
- **功能**：
  - 任务列表
  - Worker 状态
  - 任务统计
  - 队列监控

### 前端服务 (Nginx)

#### 主要功能

1. **静态文件服务**
   - React 应用
   - 资源文件
   - 缓存优化

2. **反向代理**
   - API 请求转发
   - WebSocket 支持
   - SSL 终止

#### 端口配置

- **80**：HTTP (开发)
- **443**：HTTPS (生产)

#### 缓存策略

```nginx
# 静态资源缓存 1 年
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}

# HTML 文件不缓存
location ~* \.html$ {
    expires -1;
    add_header Cache-Control "no-cache";
}
```

### Redis

#### 主要功能

1. **消息代理**
   - Celery 任务队列
   - 任务路由

2. **结果后端**
   - 任务结果存储
   - 状态持久化

3. **缓存**
   - 系统配置缓存
   - 会话存储

#### 持久化

- **AOF**：`appendonly yes`
- **RDB**：自动快照
- **内存限制**：512 MB
- **淘汰策略**：allkeys-lru

---

## 部署步骤

### 步骤 1：准备环境

#### 安装 Docker

**Ubuntu/Debian**：
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

**CentOS/RHEL**：
```bash
sudo yum install -y docker
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER
```

**macOS**：
```bash
brew install --cask docker
```

#### 安装 Docker Compose

```bash
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 步骤 2：配置项目

```bash
# 进入项目目录
cd TradingAgents-MiniMax

# 进入部署目录
cd docs/05-deployment

# 复制环境变量模板
cp .env.example .env

# 编辑配置文件
nano .env
```

### 步骤 3：配置必需变量

在 `.env` 文件中配置：

```bash
# 必需：至少一个 LLM 提供商
OPENAI_API_KEY=sk-your-key-here

# 必需：数据源
ALPHA_VANTAGE_API_KEY=your-key-here
# 或
DATA_SOURCE=yfinance

# 可选：预算控制
MONTHLY_BUDGET_USD=100
```

### 步骤 4：启动服务

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 步骤 5：验证部署

```bash
# 检查服务健康状态
curl http://localhost/health

# 检查 API 文档
open http://localhost/api/docs

# 检查 Web 界面
open http://localhost
```

---

## 验证部署

### 1. 服务健康检查

```bash
# 检查所有服务状态
docker-compose ps

# 输出示例：
NAME                           STATUS
tradingagents-redis            Up (healthy)
tradingagents-backend          Up (healthy)
tradingagents-celery-worker    Up
tradingagents-celery-flower    Up
tradingagents-frontend         Up (healthy)
```

### 2. API 健康检查

```bash
curl http://localhost/health
```

**预期响应**：
```json
{
  "status": "healthy",
  "timestamp": "2025-12-16T10:00:00Z",
  "version": "1.0.0",
  "services": {
    "redis": "healthy",
    "celery": "healthy"
  }
}
```

### 3. WebSocket 连接测试

```bash
# 使用 wscat (需要安装)
npm install -g wscat
wscat -c ws://localhost:8000/api/v1/ws/test
```

### 4. 功能测试

#### 启动分析任务

```bash
curl -X POST http://localhost:8000/api/v1/analysis/start \
  -H "Content-Type: application/json" \
  -d '{
    "ticker": "AAPL",
    "date": "2025-12-16",
    "analysts": ["market", "social", "news", "fundamentals"],
    "research_depth": 3
  }'
```

#### 查询任务状态

```bash
curl http://localhost:8000/api/v1/analysis/{task_id}
```

#### 查看历史记录

```bash
curl http://localhost:8000/api/v1/history
```

### 5. LLM 连接测试

```bash
curl -X POST http://localhost:8000/api/v1/config/llm/test \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "openai",
    "model": "gpt-4o-mini",
    "test_type": "basic"
  }'
```

### 6. Celery Flower 监控

访问：http://localhost:5555

检查：
- Workers 状态
- 活跃任务
- 任务历史
- 队列统计

---

## 日常运维

### 服务管理

#### 启动服务

```bash
# 启动所有服务
docker-compose up -d

# 启动特定服务
docker-compose up -d redis backend
```

#### 停止服务

```bash
# 停止所有服务
docker-compose down

# 停止并删除数据卷
docker-compose down -v
```

#### 重启服务

```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
```

#### 查看日志

```bash
# 所有服务日志
docker-compose logs -f

# 特定服务日志
docker-compose logs -f backend

# 最近 100 行
docker-compose logs --tail=100 backend
```

### 监控

#### 服务状态

```bash
# 实时状态
watch docker-compose ps

# 健康检查
docker-compose ps
```

#### 资源使用

```bash
# CPU/内存使用率
docker stats

# 特定容器
docker stats tradingagents-backend
```

#### 磁盘使用

```bash
# 查看卷使用
docker system df -v

# 清理未使用资源
docker system prune
```

### 备份与恢复

#### 备份 Redis 数据

```bash
# 创建备份
docker exec tradingagents-redis redis-cli BGSAVE
docker cp tradingagents-redis:/data/dump.rdb ./backup-dump-$(date +%Y%m%d).rdb
```

#### 恢复 Redis 数据

```bash
# 停止 Redis
docker-compose stop redis

# 恢复数据文件
docker cp ./backup-dump-20251216.rdb tradingagents-redis:/data/dump.rdb

# 重启 Redis
docker-compose start redis
```

#### 备份分析结果

```bash
# 备份 results 目录
tar -czf results-backup-$(date +%Y%m%d).tar.gz ../results/

# 恢复
tar -xzf results-backup-20251216.tar.gz -C ../
```

### 更新部署

```bash
# 拉取最新代码
git pull

# 重新构建镜像
docker-compose build

# 重启服务
docker-compose down
docker-compose up -d
```

### 扩缩容

#### 扩容 Celery Worker

```bash
# 扩容到 4 个 Worker
docker-compose up -d --scale celery-worker=4
```

#### 调整资源限制

在 `docker-compose.yml` 中添加：

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 4G
        reservations:
          cpus: '1.0'
          memory: 2G
```

---

## 故障排除

### 常见问题

#### 1. 端口冲突

**症状**：
```
Error starting userland proxy: listen tcp 0.0.0.0:80: bind: address already in use
```

**解决**：
```bash
# 查看端口使用
sudo netstat -tlnp | grep :80

# 停止冲突服务
sudo systemctl stop nginx
# 或
sudo systemctl stop apache2

# 或修改 docker-compose.yml 中的端口映射
ports:
  - "8080:80"  # 使用 8080 替代 80
```

#### 2. 内存不足

**症状**：
```
Cannot start container: OOMKilled
```

**解决**：
```bash
# 检查内存使用
docker stats

# 调整 Celery Worker 并发数
# 在 .env 文件中
CELERY_WORKER_CONCURRENCY=1

# 或添加 swap
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

#### 3. LLM API 错误

**症状**：
```
LLM_API_ERROR: OpenAI API 调用失败
```

**解决**：
```bash
# 检查 API 密钥
echo $OPENAI_API_KEY

# 测试 API 连接
curl -H "Authorization: Bearer $OPENAI_API_KEY" \
  https://api.openai.com/v1/models

# 检查配额
# 访问 https://platform.openai.com/usage
```

#### 4. Redis 连接失败

**症状**：
```
redis.exceptions.ConnectionError: Error 111 connecting to redis:6379
```

**解决**：
```bash
# 检查 Redis 状态
docker-compose ps redis

# 查看 Redis 日志
docker-compose logs redis

# 测试连接
docker exec tradingagents-redis redis-cli ping
```

#### 5. WebSocket 连接失败

**症状**：
```
WebSocket connection failed
```

**解决**：
```bash
# 检查 Nginx 配置
docker exec tradingagents-frontend nginx -t

# 查看 Nginx 日志
docker-compose logs frontend

# 检查防火墙
sudo ufw status
```

### 日志分析

#### 后端日志

```bash
# 查看 FastAPI 日志
docker-compose logs backend | grep ERROR

# 实时监控
docker-compose logs -f backend
```

#### Celery 日志

```bash
# 查看 Worker 日志
docker-compose logs celery-worker

# 查看 Flower 日志
docker-compose logs celery-flower
```

#### 任务调试

```bash
# 进入 Celery Worker 容器
docker exec -it tradingagents-celery-worker bash

# 列出活跃任务
celery -A app.celery_app inspect active

# 查看任务结果
celery -A app.celery_app result <task_id>
```

### 健康检查

#### 自动化健康检查脚本

```bash
#!/bin/bash
# health-check.sh

echo "检查服务状态..."

# 检查 Redis
if docker exec tradingagents-redis redis-cli ping > /dev/null 2>&1; then
  echo "✓ Redis: 健康"
else
  echo "✗ Redis: 异常"
fi

# 检查后端 API
if curl -f http://localhost/health > /dev/null 2>&1; then
  echo "✓ 后端 API: 健康"
else
  echo "✗ 后端 API: 异常"
fi

# 检查前端
if curl -f http://localhost/ > /dev/null 2>&1; then
  echo "✓ 前端: 健康"
else
  echo "✗ 前端: 异常"
fi

echo "健康检查完成"
```

#### 设置定时任务

```bash
# 编辑 crontab
crontab -e

# 添加每小时检查一次
0 * * * * /path/to/health-check.sh >> /var/log/health-check.log 2>&1
```

---

## 性能优化

### 系统级优化

#### 1. 调整文件描述符限制

```bash
# 查看限制
ulimit -n

# 临时调整
ulimit -n 65536

# 永久调整 (/etc/security/limits.conf)
echo "* soft nofile 65536" >> /etc/security/limits.conf
echo "* hard nofile 65536" >> /etc/security/limits.conf
```

#### 2. 优化内核参数

```bash
# /etc/sysctl.conf
net.core.somaxconn = 65535
net.core.netdev_max_backlog = 5000
net.ipv4.tcp_max_syn_backlog = 65535
net.ipv4.tcp_fin_timeout = 10
net.ipv4.tcp_keepalive_time = 300
net.ipv4.tcp_keepalive_probes = 5
net.ipv4.tcp_keepalive_intvl = 15
net.ipv4.tcp_tw_reuse = 1
```

#### 3. 启用 swap

```bash
# 创建 4GB swap
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile

# 永久生效
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### Docker 优化

#### 1. 配置 Docker 守护进程

```bash
# /etc/docker/daemon.json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  },
  "default-ulimits": {
    "nofile": {
      "Hard": 64000,
      "Name": "nofile",
      "Soft": 64000
    }
  },
  "storage-driver": "overlay2",
  "live-restore": true
}
```

#### 2. 重启 Docker

```bash
sudo systemctl daemon-reload
sudo systemctl restart docker
```

### 应用级优化

#### 1. Celery 优化

```bash
# .env 文件
CELERY_WORKER_CONCURRENCY=4  # 根据 CPU 核心数调整
CELERY_TASK_SOFT_TIME_LIMIT=3600
CELERY_TASK_TIME_LIMIT=3900
CELERY_ACKS_LATE=true
CELERY_PREFETCH_MULTIPLIER=1
```

#### 2. Redis 优化

```yaml
# docker-compose.yml 中的 Redis 配置
command: >
  redis-server
  --appendonly yes
  --maxmemory 1gb
  --maxmemory-policy allkeys-lru
  --tcp-keepalive 300
  --timeout 0
  --tcp-backlog 511
```

#### 3. Nginx 优化

```nginx
# /etc/nginx/nginx.conf
worker_processes auto;
worker_connections 2048;
keepalive_timeout 65;
client_max_body_size 100M;

# 启用 gzip 压缩
gzip on;
gzip_comp_level 6;
gzip_types text/plain text/css application/json application/javascript;
```

### 监控性能

#### 1. 安装监控工具

```bash
# htop - 进程监控
sudo apt-get install htop

# iotop - 磁盘 I/O 监控
sudo apt-get install iotop

# nethogs - 网络带宽监控
sudo apt-get install nethogs
```

#### 2. 性能测试脚本

```bash
#!/bin/bash
# performance-test.sh

echo "=== 系统资源 ==="
free -h
df -h /

echo ""
echo "=== CPU 信息 ==="
nproc
lscpu | grep "Model name"

echo ""
echo "=== Docker 容器资源 ==="
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"

echo ""
echo "=== Redis 内存 ==="
docker exec tradingagents-redis redis-cli info memory | grep used_memory_human

echo ""
echo "=== Celery 队列 ==="
docker exec tradingagents-celery-worker celery -A app.celery_app inspect active | grep -c "task_id"
```

---

## 安全配置

### 1. API 密钥安全

#### 原则

- **最小权限**：只授予必要的 API 权限
- **定期轮换**：每 3 个月更换一次 API 密钥
- **环境隔离**：开发、测试、生产使用不同的密钥
- **监控使用**：启用 API 使用量监控

#### 最佳实践

```bash
# 1. 使用强密钥
API_SECRET_KEY=$(openssl rand -base64 32)

# 2. 限制文件权限
chmod 600 .env

# 3. 排除敏感文件
echo ".env" >> .gitignore

# 4. 使用密钥管理服务 (生产环境)
# AWS Secrets Manager, Azure Key Vault, HashiCorp Vault
```

### 2. 网络安全

#### 防火墙配置

```bash
# Ubuntu/Debian (ufw)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# CentOS/RHEL (firewalld)
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

#### SSL/TLS 配置

```bash
# 使用 Let's Encrypt (推荐)
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com

# 或使用自签名证书 (开发/测试)
mkdir -p nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/key.pem \
  -out nginx/ssl/cert.pem
```

### 3. 容器安全

#### 使用非 root 用户

```dockerfile
# backend/Dockerfile
RUN groupadd -r appuser && useradd -r -g appuser appuser
USER appuser
```

#### 只读文件系统

```yaml
# docker-compose.yml
services:
  backend:
    read_only: true
    tmpfs:
      - /tmp
      - /app/logs
```

#### 资源限制

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 2G
        reservations:
          cpus: '0.5'
          memory: 512M
```

### 4. 应用程序安全

#### 输入验证

```python
# FastAPI 自动验证
from pydantic import BaseModel, validator

class AnalysisRequest(BaseModel):
    ticker: str
    research_depth: int

    @validator('ticker')
    def validate_ticker(cls, v):
        if not v.isalpha() or len(v) > 10:
            raise ValueError('无效的股票代码')
        return v.upper()
```

#### CORS 配置

```python
# FastAPI CORS
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-domain.com"],  # 生产环境限制域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

#### 安全头

```nginx
# nginx/default.conf
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
```

### 5. 数据安全

#### 数据加密

```bash
# 敏感配置加密存储
# 使用加密工具如 age 或 gpg
age --recipient <key> --encrypt .env > .env.enc
```

#### 访问审计

```python
# FastAPI 中间件
from fastapi import Request
import logging

logger = logging.getLogger("audit")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info(f"{request.client.host} {request.method} {request.url}")
    response = await call_next(request)
    logger.info(f"Status: {response.status_code}")
    return response
```

---

## 生产环境部署

### 1. 环境准备

#### 服务器规格

| 环境 | CPU | 内存 | 存储 | 网络 |
|------|-----|------|------|------|
| 开发 | 2 核 | 4 GB | 20 GB | 1 Gbps |
| 测试 | 4 核 | 8 GB | 50 GB | 1 Gbps |
| 生产 | 8+ 核 | 16+ GB | 100+ GB SSD | 10 Gbps |

#### 操作系统优化

```bash
# 更新系统
sudo apt-get update && sudo apt-get upgrade -y

# 安装必要工具
sudo apt-get install -y curl wget git htop

# 配置时区
sudo timedatectl set-timezone Asia/Shanghai

# 配置 NTP
sudo apt-get install -y chrony
sudo systemctl enable chrony
sudo systemctl start chrony
```

### 2. 域名与 SSL

#### 配置域名

```bash
# 配置 DNS 记录
# A 记录: tradingagents.example.com -> 服务器 IP
# CNAME: www.tradingagents.example.com -> tradingagents.example.com
```

#### 申请 SSL 证书

```bash
# 使用 Let's Encrypt
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d tradingagents.example.com -d www.tradingagents.example.com

# 自动续期
sudo crontab -e
# 添加：
0 12 * * * /usr/bin/certbot renew --quiet
```

### 3. 反向代理 (Nginx)

#### 生产 Nginx 配置

```nginx
# /etc/nginx/sites-available/tradingagents
server {
    listen 80;
    server_name tradingagents.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name tradingagents.example.com;

    ssl_certificate /etc/letsencrypt/live/tradingagents.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tradingagents.example.com/privkey.pem;

    # 安全配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;

    # 代理到 Docker 容器
    location / {
        proxy_pass http://127.0.0.1:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 4. 监控与日志

#### 安装 Prometheus + Grafana

```bash
# Prometheus
docker run -d \
  --name prometheus \
  -p 9090:9090 \
  -v /path/to/prometheus.yml:/etc/prometheus/prometheus.yml \
  prom/prometheus

# Grafana
docker run -d \
  --name grafana \
  -p 3000:3000 \
  -e "GF_SECURITY_ADMIN_PASSWORD=admin" \
  grafana/grafana
```

#### 日志收集

```bash
# 安装 ELK Stack (可选)
# 或使用云服务如 CloudWatch, Cloud Logging
```

#### 告警配置

```bash
# 设置邮件告警
sudo apt-get install mailutils
# 配置 SMTP 服务器
```

### 5. 备份策略

#### 自动备份脚本

```bash
#!/bin/bash
# backup-production.sh

BACKUP_DIR="/backup/tradingagents"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR/$DATE

# 备份环境变量 (加密)
age --recipient backup@yourcompany.com --encrypt .env > $BACKUP_DIR/$DATE/env.enc

# 备份数据库
docker exec tradingagents-redis redis-cli BGSAVE
docker cp tradingagents-redis:/data/dump.rdb $BACKUP_DIR/$DATE/redis.rdb

# 备份分析结果
tar -czf $BACKUP_DIR/$DATE/results.tar.gz ../results

# 备份配置文件
tar -czf $BACKUP_DIR/$DATE/config.tar.gz nginx/ docker-compose.yml

# 清理 30 天前的备份
find $BACKUP_DIR -type d -mtime +30 -exec rm -rf {} \;

echo "备份完成: $BACKUP_DIR/$DATE"
```

#### 设置定时备份

```bash
# 每天凌晨 2 点备份
crontab -e

# 添加：
0 2 * * * /path/to/backup-production.sh >> /var/log/backup.log 2>&1
```

### 6. 高可用部署

#### 多实例部署

```yaml
# docker-compose.prod.yml
services:
  backend:
    deploy:
      replicas: 3

  celery-worker:
    deploy:
      replicas: 4

  frontend:
    ports:
      - "80:80"
      - "443:443"
    deploy:
      replicas: 2

  nginx-lb:
    image: nginx:alpine
    volumes:
      - ./nginx-lb.conf:/etc/nginx/nginx.conf:ro
    ports:
      - "80:80"
      - "443:443"
```

#### 负载均衡配置

```nginx
# nginx-lb.conf
upstream backend {
    server backend1:8000;
    server backend2:8000;
    server backend3:8000;
}

server {
    listen 80;

    location / {
        proxy_pass http://backend;
    }
}
```

### 7. CI/CD 流程

#### GitHub Actions 示例

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2

      - name: Deploy to server
        uses: appleboy/ssh-action@v0.1.5
        with:
          host: ${{ secrets.HOST }}
          username: ${{ secrets.USERNAME }}
          key: ${{ secrets.KEY }}
          script: |
            cd TradingAgents-MiniMax
            git pull
            docker-compose -f docker-compose.prod.yml up -d --build
```

---

## 常见问题

### Q1: 如何切换 LLM 提供商？

**A**: 在 `.env` 文件中配置：

```bash
# 切换到 Anthropic
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your-key
QUICK_THINK_MODEL=claude-3-5-haiku-latest
DEEP_THINK_MODEL=claude-opus-4-0
```

重启服务：
```bash
docker-compose restart backend celery-worker
```

### Q2: 如何降低分析成本？

**A**:

1. **调整研究深度**：
```bash
DEFAULT_RESEARCH_DEPTH=2  # 从 3 降到 2，节省约 30%
```

2. **使用更经济的模型**：
```bash
QUICK_THINK_MODEL=gpt-4o-mini  # 使用 mini 版本
DEEP_THINK_MODEL=o3-mini  # 使用 mini 版本
```

3. **使用本地模型**：
```bash
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434/v1
# 无需 API 密钥，完全免费
```

4. **启用预算控制**：
```bash
MONTHLY_BUDGET_USD=50
HARD_LIMIT=true
```

### Q3: 如何处理 LLM API 限流？

**A**:

1. **增加重试次数**：
```bash
CELERY_MAX_RETRIES=5
```

2. **降低并发数**：
```bash
CELERY_WORKER_CONCURRENCY=1
```

3. **使用多个 API 密钥**：
```bash
# 在代码中实现轮换
```

4. **使用速率限制工具**：
```python
# 在 FastAPI 中添加中间件
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@app.post("/analysis/start")
@limiter.limit("10/minute")
async def start_analysis(request: Request, ...):
    ...
```

### Q4: 如何扩展存储？

**A**:

1. **扩展 Redis 内存**：
```yaml
# docker-compose.yml
redis:
  command: >
    redis-server
    --maxmemory 2gb
    --maxmemory-policy allkeys-lru
```

2. **外部存储卷**：
```yaml
volumes:
  redis_data:
    driver: local
    driver_opts:
      type: none
      o: bind
      device: /data/tradingagents/redis
```

3. **清理历史数据**：
```bash
# 删除 30 天前的分析结果
find ../results -type d -mtime +30 -exec rm -rf {} \;
```

### Q5: 如何监控成本？

**A**:

1. **启用使用量跟踪**：
```bash
# 在 Web 界面或 API 中查看
curl http://localhost:8000/api/v1/llm/usage
```

2. **设置预算警告**：
```bash
# .env 配置
MONTHLY_BUDGET_USD=100
BUDGET_WARNING_THRESHOLD=0.8
```

3. **邮件通知**：
```bash
# 配置 SMTP
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
NOTIFICATION_EMAIL=admin@yourcompany.com
```

4. **定期报告**：
```bash
# 添加到 crontab
0 9 * * 1 curl http://localhost:8000/api/v1/llm/usage?period=week | mail -s "Weekly Usage Report" admin@yourcompany.com
```

### Q6: 如何恢复崩溃的服务？

**A**:

1. **检查服务状态**：
```bash
docker-compose ps
```

2. **查看错误日志**：
```bash
docker-compose logs --tail=100 <service-name>
```

3. **重启服务**：
```bash
docker-compose restart <service-name>
```

4. **完全重置**：
```bash
docker-compose down -v
docker-compose up -d --build
```

5. **从备份恢复**：
```bash
# 恢复环境变量
age --decrypt backup.env.enc > .env

# 恢复数据
docker cp ./backup/redis.rdb tradingagents-redis:/data/dump.rdb
docker-compose restart redis
```

### Q7: 如何优化分析速度？

**A**:

1. **增加 Celery Worker**：
```bash
# 扩容到 4 个 Worker
docker-compose up -d --scale celery-worker=4
```

2. **使用更快的模型**：
```bash
QUICK_THINK_MODEL=gpt-4o-mini
```

3. **减少研究深度**：
```bash
DEFAULT_RESEARCH_DEPTH=2
```

4. **并行分析**：
```python
# 在代码中实现并行处理
# 而不是串行等待每个 agent
```

5. **启用缓存**：
```bash
# Redis 缓存股票数据
DATA_CACHE_TTL=3600  # 1 小时
```

### Q8: 如何在生产环境中启用 HTTPS？

**A**:

1. **申请 SSL 证书**：
```bash
sudo certbot --nginx -d your-domain.com
```

2. **更新 Nginx 配置**：
```nginx
# 启用 SSL
listen 443 ssl http2;
ssl_certificate /path/to/cert.pem;
ssl_certificate_key /path/to/key.pem;

# 强制 HTTPS
add_header Strict-Transport-Security "max-age=31536000" always;
```

3. **重启 Nginx**：
```bash
docker-compose restart frontend
```

4. **验证**：
```bash
curl -I https://your-domain.com
```

---

## 总结

本部署指南涵盖了 TradingAgents Web Interface 的完整部署流程，包括：

### 已创建文件

1. **Docker Compose 配置** (`docker-compose.yml`)
   - 5 个服务：Redis、Backend、Celery Worker、Flower、Frontend
   - 网络和卷配置
   - 健康检查和依赖管理

2. **环境变量模板** (`.env.example`)
   - LLM API 密钥配置
   - 系统参数调优
   - 安全和预算控制

3. **后端 Dockerfile** (`backend/Dockerfile`)
   - Python 3.11 基础镜像
   - 依赖安装
   - 健康检查

4. **前端 Dockerfile** (`frontend/Dockerfile`)
   - Node.js 构建阶段
   - Nginx 服务阶段
   - 静态资源优化

5. **Nginx 配置** (`nginx/`)
   - 主配置文件 (nginx.conf)
   - 虚拟主机配置 (default.conf)
   - 反向代理和缓存

### 关键特性

- ✅ **微服务架构**：可独立扩展各服务
- ✅ **容器化部署**：一键启动，开箱即用
- ✅ **多 LLM 支持**：5 个主流提供商
- ✅ **实时通信**：WebSocket 支持
- ✅ **成本控制**：预算管理和使用量监控
- ✅ **高可用性**：健康检查和自动重启
- ✅ **安全加固**：API 密钥管理、网络隔离
- ✅ **性能优化**：缓存、压缩、并发控制

### 快速启动

```bash
cd docs/05-deployment
cp .env.example .env
# 编辑 .env，配置 API 密钥
docker-compose up -d
# 访问 http://localhost
```

### 下一步

1. **阅读 API 文档**：http://localhost/api/docs
2. **配置 LLM 提供商**：在 Web 界面或 `.env` 文件中
3. **启动第一个分析任务**：在仪表盘中配置参数
4. **监控任务进度**：使用 WebSocket 实时查看
5. **查看历史记录**：在历史页面浏览结果

---

## 支持与反馈

如果您在部署过程中遇到问题，请：

1. 查阅 [故障排除](#故障排除) 章节
2. 检查 [常见问题](#常见问题)
3. 查看服务日志：`docker-compose logs -f`
4. 提交 Issue 或联系支持团队

---

**祝您使用愉快！** 🚀
