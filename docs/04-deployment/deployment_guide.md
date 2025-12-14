# 部署指南

## 1. 部署概述

TradingAgents Web Interface 支持多种部署方式，从本地开发到生产环境，满足不同规模和需求。

### 1.1 部署模式

| 模式 | 适用场景 | 复杂度 | 扩展性 |
|------|----------|--------|--------|
| 本地开发 | 单机开发测试 | 低 | 低 |
| Docker Compose | 小规模生产 | 中 | 中 |
| Kubernetes | 大规模生产 | 高 | 高 |
| 云原生 (AWS/GCP/Azure) | 企业级部署 | 高 | 高 |

### 1.2 系统要求

#### 最低要求

- **CPU**：2 核
- **内存**：4GB RAM
- **存储**：20GB 可用空间
- **操作系统**：Linux (Ubuntu 20.04+), macOS 10.15+, Windows 10+

#### 推荐配置

- **CPU**：4 核或更多
- **内存**：8GB RAM 或更多
- **存储**：50GB SSD
- **网络**：稳定的互联网连接（用于 API 调用）

## 2. 开发环境部署

### 2.1 环境准备

#### 安装依赖

**1. 安装 uv（Python 包管理器）**

```bash
# macOS (使用 Homebrew)
brew install uv

# Linux
curl -LsSf https://astral.sh/uv/install.sh | sh

# Windows (使用 PowerShell)
powershell -c "irm https://astral.sh/uv/install.ps1 | iex"
```

**2. 安装 Node.js 和 npm**

```bash
# 使用 nvm 安装 Node.js 18
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18

# 验证安装
node --version  # 应该显示 v18.x.x
npm --version   # 应该显示 9.x.x 或更高
```

**3. 安装 Docker Desktop（可选，用于 Redis）**

```bash
# macOS
brew install --cask docker

# Ubuntu
sudo apt-get update
sudo apt-get install docker.io docker-compose
sudo usermod -aG docker $USER

# Windows
# 从 https://www.docker.com/products/docker-desktop 下载安装
```

### 2.2 启动 Redis

#### 方式一：使用 Docker（推荐）

```bash
# 启动 Redis 容器
docker run -d \
  --name tradingagents-redis \
  -p 6379:6379 \
  redis:7-alpine

# 验证 Redis 运行
docker exec tradingagents-redis redis-cli ping
# 应该返回 PONG
```

#### 方式二：本地安装 Redis

```bash
# macOS
brew install redis
brew services start redis

# Ubuntu
sudo apt-get install redis-server
sudo systemctl start redis-server

# 验证 Redis
redis-cli ping
```

### 2.3 配置环境变量

**1. 创建 `.env` 文件**

```bash
# 在项目根目录创建 .env 文件
cat > .env << EOF
# OpenAI API 配置
OPENAI_API_KEY=your_openai_api_key_here

# Redis 配置
REDIS_URL=redis://localhost:6379/0

# Celery 配置
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

# API 配置
API_HOST=localhost
API_PORT=8000
API_WORKERS=1

# 前端配置
VITE_API_URL=http://localhost:8000
EOF
```

**2. 获取 OpenAI API Key**

- 访问 [OpenAI Platform](https://platform.openai.com/)
- 登录或注册账号
- 导航到 API Keys 页面
- 创建新的 API Key
- 复制并粘贴到 `.env` 文件中

### 2.4 安装后端依赖

```bash
# 在项目根目录
uv sync

# 激活虚拟环境
source .venv/bin/activate  # Linux/macOS
# 或
.venv\Scripts\activate     # Windows

# 验证安装
uv run python -c "import tradingagents; print('安装成功')"
```

### 2.5 启动后端服务

**终端 1：启动 FastAPI**

```bash
# 确保虚拟环境已激活
source .venv/bin/activate

# 启动 FastAPI
uv run uvicorn backend.main:app \
  --host 0.0.0.0 \
  --port 8000 \
  --reload

# 应该看到类似输出：
# INFO: Started server process [12345]
# INFO: Waiting for application startup.
# INFO: Application startup complete.
# INFO: Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

**终端 2：启动 Celery Worker**

```bash
# 新开一个终端窗口
source .venv/bin/activate

# 启动 Celery Worker
uv run celery -A backend.celery_app worker \
  --loglevel=info \
  --concurrency=2

# 应该看到类似输出：
# [INFO] Connected to redis://localhost:6379/0
# [INFO] celery@hostname ready.
```

### 2.6 启动前端服务

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 应该看到类似输出：
#   VITE v5.0.0  ready in 500 ms

#   ➜  Local:   http://localhost:3000/
#   ➜  Network: use --host to expose
```

### 2.7 验证部署

**1. 检查后端 API**

```bash
# 健康检查
curl http://localhost:8000/health

# 应该返回：
# {
#   "status": "healthy",
#   "services": {
#     "redis": "healthy",
#     "celery": "healthy"
#   }
# }
```

**2. 访问前端**

打开浏览器，访问 `http://localhost:3000`

应该看到 TradingAgents Web Interface 的仪表盘页面。

## 3. Docker Compose 部署（推荐生产环境）

### 3.1 目录结构

```
project-root/
├── .env                           # 环境变量
├── docker-compose.yml             # Docker Compose 配置
├── Dockerfile.backend             # 后端镜像
├── Dockerfile.frontend            # 前端镜像
├── backend/                       # 后端代码
├── frontend/                      # 前端代码
├── tradingagents/                 # 核心框架（不修改）
├── results/                       # 分析结果目录
└── redis-data/                    # Redis 数据持久化
```

### 3.2 创建 Dockerfile

**1. 后端 Dockerfile (`Dockerfile.backend`)**

```dockerfile
# 使用官方 Python 3.10 镜像
FROM python:3.10-slim

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# 安装 uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /usr/local/bin/

# 复制依赖文件
COPY pyproject.toml ./
COPY uv.lock ./

# 同步依赖（仅安装依赖，不安装应用代码）
RUN uv sync --no-dev

# 复制应用代码
COPY backend/ ./backend/
COPY tradingagents/ ./tradingagents/

# 创建非 root 用户
RUN useradd --create-home --shell /bin/bash app \
    && chown -R app:app /app
USER app

# 暴露端口
EXPOSE 8000

# 启动命令
CMD ["sh", "-c", "uv run uvicorn backend.main:app --host 0.0.0.0 --port 8000 & uv run celery -A backend.celery_app worker --loglevel=info --concurrency=2"]
```

**2. 前端 Dockerfile (`Dockerfile.frontend`)**

```dockerfile
# 构建阶段
FROM node:18-alpine AS builder

WORKDIR /app

# 复制 package.json 和 package-lock.json
COPY frontend/package*.json ./

# 安装依赖
RUN npm ci

# 复制源代码
COPY frontend/ .

# 构建应用
RUN npm run build

# 生产阶段
FROM nginx:alpine

# 复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制 Nginx 配置
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

# 暴露端口
EXPOSE 3000

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
```

### 3.3 创建 Docker Compose 配置

**创建 `docker-compose.yml`**

```yaml
version: '3.8'

services:
  # Redis 服务
  redis:
    image: redis:7-alpine
    container_name: tradingagents-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5

  # 后端服务
  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    container_name: tradingagents-backend
    restart: unless-stopped
    ports:
      - "8000:8000"
    env_file:
      - .env
    volumes:
      - ./results:/app/results
      - ./logs:/app/logs
    depends_on:
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # 前端服务
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    container_name: tradingagents-frontend
    restart: unless-stopped
    ports:
      - "3000:3000"
    depends_on:
      - backend
    environment:
      - VITE_API_URL=http://localhost:8000

volumes:
  redis-data:
    driver: local

networks:
  default:
    name: tradingagents-network
```

### 3.4 创建环境变量文件

**创建 `.env`**

```bash
# OpenAI API 配置
OPENAI_API_KEY=your_openai_api_key_here

# Redis 配置
REDIS_URL=redis://redis:6379/0

# Celery 配置
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0

# API 配置
API_HOST=0.0.0.0
API_PORT=8000
API_WORKERS=2

# 前端配置
VITE_API_URL=http://localhost:8000

# 日志级别
LOG_LEVEL=INFO
```

### 3.5 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 应该看到类似输出：
# NAME                      COMMAND                  SERVICE             STATUS              PORTS
# tradingagents-backend     "sh -c 'uv run uvico…"   backend             running             0.0.0.0:8000->8000/tcp
# tradingagents-frontend    "/docker-entrypoint.…"   frontend            running             0.0.0.0:3000->3000/tcp
# tradingagents-redis       "docker-entrypoint.s…"   redis               running             0.0.0.0:6379->6379/tcp

# 查看日志
docker-compose logs -f backend
```

### 3.6 验证部署

```bash
# 检查所有服务健康状态
curl http://localhost:8000/health

# 检查前端
curl http://localhost:3000

# 查看容器资源使用
docker stats
```

## 4. 生产环境部署

### 4.1 使用 Docker Swarm

**1. 初始化 Swarm**

```bash
docker swarm init
```

**2. 创建 overlay 网络**

```bash
docker network create --driver overlay tradingagents-overlay
```

**3. 部署堆栈**

```bash
# 创建 docker-stack.yml
cat > docker-stack.yml << EOF
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    networks:
      - tradingagents-overlay
    deploy:
      replicas: 1
      restart_policy:
        condition: on-failure

  backend:
    image: tradingagents-backend:latest
    ports:
      - "8000:8000"
    environment:
      - REDIS_URL=redis://redis:6379/0
    networks:
      - tradingagents-overlay
    deploy:
      replicas: 3
      restart_policy:
        condition: on-failure
      update_config:
        parallelism: 1
        delay: 10s

  frontend:
    image: tradingagents-frontend:latest
    ports:
      - "80:3000"
    networks:
      - tradingagents-overlay
    deploy:
      replicas: 2
      restart_policy:
        condition: on-failure

volumes:
  redis-data:

networks:
  tradingagents-overlay:
    driver: overlay
EOF

# 部署堆栈
docker stack deploy -c docker-stack.yml tradingagents
```

### 4.2 使用 Kubernetes

**1. 创建命名空间**

```yaml
# namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: tradingagents
```

**2. Redis 部署**

```yaml
# redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  namespace: tradingagents
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
        volumeMounts:
        - name: redis-data
          mountPath: /data
      volumes:
      - name: redis-data
        persistentVolumeClaim:
          claimName: redis-pvc

---
apiVersion: v1
kind: Service
metadata:
  name: redis
  namespace: tradingagents
spec:
  selector:
    app: redis
  ports:
  - port: 6379
    targetPort: 6379
  type: ClusterIP
```

**3. 后端部署**

```yaml
# backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: tradingagents
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: tradingagents-backend:latest
        ports:
        - containerPort: 8000
        env:
        - name: REDIS_URL
          value: "redis://redis:6379/0"
        - name: OPENAI_API_KEY
          valueFrom:
            secretKeyRef:
              name: tradingagents-secrets
              key: openai-api-key
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"

---
apiVersion: v1
kind: Service
metadata:
  name: backend
  namespace: tradingagents
spec:
  selector:
    app: backend
  ports:
  - port: 8000
    targetPort: 8000
  type: ClusterIP
```

**4. 前端部署**

```yaml
# frontend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: tradingagents
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: tradingagents-frontend:latest
        ports:
        - containerPort: 3000

---
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: tradingagents
spec:
  selector:
    app: frontend
  ports:
  - port: 80
    targetPort: 3000
  type: LoadBalancer
```

**5. Ingress 配置**

```yaml
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: tradingagents-ingress
  namespace: tradingagents
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  rules:
  - host: tradingagents.example.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: backend
            port:
              number: 8000
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend
            port:
              number: 80
```

**6. 应用配置**

```bash
# 应用所有配置
kubectl apply -f namespace.yaml
kubectl apply -f redis-deployment.yaml
kubectl apply -f backend-deployment.yaml
kubectl apply -f frontend-deployment.yaml
kubectl apply -f ingress.yaml

# 查看状态
kubectl get pods -n tradingagents
kubectl get services -n tradingagents
```

### 4.3 云平台部署

#### 4.3.1 AWS 部署

**使用 AWS App Runner**

```yaml
# apprunner.yaml
Version: 1.0
Runtime: python3
Build:
  Commands:
    Build:
      - pip install uv
      - uv sync
  Env:
    - Type: SECRET
      Name: OPENAI_API_KEY
Run:
  RuntimeVersion: python3.10
  Command: uv run uvicorn backend.main:app --host 0.0.0.0 --port 8000
  Network:
    Port: 8000
    Env: PORT
  Env:
    - Name: REDIS_URL
      Value: redis://your-redis-endpoint:6379/0
```

**使用 ECS + Fargate**

```json
{
  "family": "tradingagents",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "executionRoleArn": "arn:aws:iam::account:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "your-account.dkr.ecr.region.amazonaws.com/tradingagents-backend:latest",
      "portMappings": [
        {
          "containerPort": 8000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "REDIS_URL",
          "value": "redis://your-elasticache-endpoint:6379/0"
        }
      ],
      "secrets": [
        {
          "name": "OPENAI_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:tradingagents/openai-api-key"
        }
      ]
    }
  ]
}
```

#### 4.3.2 Google Cloud Platform 部署

**使用 Cloud Run**

```yaml
# cloudrun.yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: tradingagents-backend
  annotations:
    run.googleapis.com/ingress: all
spec:
  template:
    metadata:
      annotations:
        run.googleapis.com/cpu-throttling: "false"
        run.googleapis.com/memory: "1Gi"
    spec:
      containerConcurrency: 10
      containers:
      - image: gcr.io/your-project/tradingagents-backend:latest
        ports:
        - containerPort: 8000
        env:
        - name: REDIS_URL
          value: "redis://your-memorystore:6379/0"
        - name: OPENAI_API_KEY
          valueFrom:
            secretKeyRef:
              name: openai-api-key
              key: latest
```

#### 4.3.3 Azure 部署

**使用 Container Instances**

```yaml
# azure-aci.yaml
apiVersion: 2021-03-01
location: eastus
name: tradingagents-backend
properties:
  containers:
  - name: backend
    properties:
      image: your-registry.azurecr.io/tradingagents-backend:latest
      resources:
        requests:
          cpu: 1.0
          memoryInGb: 1.5
      ports:
      - port: 8000
        protocol: TCP
      environmentVariables:
      - name: REDIS_URL
        value: "redis://your-redis-cache:6379"
      - name: OPENAI_API_KEY
        secureValue: your-secret-value
  osType: Linux
  restartPolicy: Always
  ipAddress:
    type: Public
    ports:
    - protocol: tcp
      port: 8000
tags:
  project: tradingagents
```

## 5. 监控和日志

### 5.1 Prometheus + Grafana

**1. 创建监控配置**

```yaml
# monitoring/docker-compose.monitoring.yml
version: '3.8'

services:
  prometheus:
    image: prom/prometheus:latest
    container_name: prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus-data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--web.console.libraries=/etc/prometheus/console_libraries'
      - '--web.console.templates=/etc/prometheus/consoles'
      - '--storage.tsdb.retention.time=200h'
      - '--web.enable-lifecycle'

  grafana:
    image: grafana/grafana:latest
    container_name: grafana
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_USER=admin
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana-data:/var/lib/grafana
      - ./monitoring/grafana/provisioning:/etc/grafana/provisioning

volumes:
  prometheus-data:
  grafana-data:
```

**2. Prometheus 配置 (`monitoring/prometheus.yml`)**

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'tradingagents-backend'
    static_configs:
      - targets: ['backend:8000']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'redis'
    static_configs:
      - targets: ['redis:6379']
```

**3. 启动监控**

```bash
docker-compose -f docker-compose.yml -f monitoring/docker-compose.monitoring.yml up -d
```

访问 Grafana：`http://localhost:3001` (admin/admin)

### 5.2 日志聚合（ELK Stack）

```yaml
# logging/docker-compose.logging.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    container_name: elasticsearch
    environment:
      - discovery.type=single-node
      - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
    ports:
      - "9200:9200"
    volumes:
      - elasticsearch-data:/usr/share/elasticsearch/data

  logstash:
    image: docker.elastic.co/logstash/logstash:8.11.0
    container_name: logstash
    volumes:
      - ./logging/logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    ports:
      - "5044:5044"
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:8.11.0
    container_name: kibana
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch

volumes:
  elasticsearch-data:
```

## 6. 备份和恢复

### 6.1 Redis 数据备份

```bash
# 备份 Redis 数据
docker exec tradingagents-redis redis-cli BGSAVE
docker cp tradingagents-redis:/data/dump.rdb ./backup-redis-$(date +%Y%m%d).rdb

# 自动备份脚本
cat > backup-redis.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/backup/redis"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# 执行 Redis BGSAVE
docker exec tradingagents-redis redis-cli BGSAVE

# 等待保存完成
sleep 5

# 复制备份文件
docker cp tradingagents-redis:/data/dump.rdb $BACKUP_DIR/dump_$DATE.rdb

# 压缩备份文件
gzip $BACKUP_DIR/dump_$DATE.rdb

# 清理 7 天前的备份
find $BACKUP_DIR -name "dump_*.rdb.gz" -mtime +7 -delete

echo "Redis backup completed: dump_$DATE.rdb.gz"
EOF

chmod +x backup-redis.sh

# 添加到 crontab（每天 2 AM 执行）
echo "0 2 * * * /path/to/backup-redis.sh" | crontab -
```

### 6.2 分析结果备份

```bash
# 备份分析结果目录
cat > backup-results.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/backup/results"
SOURCE_DIR="./results"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# 创建备份
tar -czf $BACKUP_DIR/results_$DATE.tar.gz -C $SOURCE_DIR .

# 清理 30 天前的备份
find $BACKUP_DIR -name "results_*.tar.gz" -mtime +30 -delete

echo "Results backup completed: results_$DATE.tar.gz"
EOF

chmod +x backup-results.sh
```

## 7. 故障排除

### 7.1 常见问题

**问题 1：Redis 连接失败**

```bash
# 检查 Redis 状态
docker-compose ps redis

# 查看 Redis 日志
docker-compose logs redis

# 测试连接
docker exec tradingagents-redis redis-cli ping
```

**问题 2：Celery Worker 无法启动**

```bash
# 检查 Celery 日志
docker-compose logs backend

# 常见原因：
# - Redis 未启动
# - 环境变量未设置
# - 网络连接问题

# 解决方案
docker-compose restart backend
```

**问题 3：前端无法连接后端**

```bash
# 检查网络连通性
docker-compose exec frontend curl backend:8000/health

# 检查前端配置
docker-compose exec frontend env | grep VITE_API_URL

# 重启前端服务
docker-compose restart frontend
```

### 7.2 日志分析

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend

# 查看最近 100 行日志
docker-compose logs --tail=100 backend

# 导出日志到文件
docker-compose logs backend > backend.log
```

### 7.3 性能调优

**1. 调整 Celery Worker 数量**

```bash
# 在 docker-compose.yml 中修改
celery -A backend.celery_app worker --loglevel=info --concurrency=4
```

**2. 调整 FastAPI workers**

```bash
# 使用 Gunicorn
uv run gunicorn backend.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

**3. Redis 内存优化**

```bash
# 在 redis.conf 中设置
maxmemory 2gb
maxmemory-policy allkeys-lru
```

## 8. 安全最佳实践

### 8.1 生产环境安全

**1. 使用环境变量管理敏感信息**

```bash
# 不要在代码中硬编码密钥
export OPENAI_API_KEY="sk-..."

# 使用 Docker Secrets（生产环境）
echo "sk-..." | docker secret create openai_api_key -
```

**2. 限制网络访问**

```yaml
# docker-compose.yml
services:
  backend:
    networks:
      - internal
    internal_only: true

networks:
  internal:
    driver: bridge
    internal: true
```

**3. 使用 HTTPS**

```nginx
# nginx.conf
server {
    listen 443 ssl;
    server_name tradingagents.example.com;

    ssl_certificate /etc/ssl/certs/tradingagents.crt;
    ssl_certificate_key /etc/ssl/private/tradingagents.key;

    location / {
        proxy_pass http://frontend:3000;
    }

    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 8.2 密钥轮换

```bash
# 创建密钥轮换脚本
cat > rotate-keys.sh << 'EOF'
#!/bin/bash

# 1. 生成新密钥
NEW_API_KEY=$(openssl rand -base64 32)

# 2. 更新环境变量
sed -i "s/OPENAI_API_KEY=.*/OPENAI_API_KEY=$NEW_API_KEY/" .env

# 3. 重启服务
docker-compose restart backend

# 4. 验证新密钥
sleep 10
curl -H "Authorization: Bearer $NEW_API_KEY" http://localhost:8000/health

echo "API key rotated successfully"
EOF

chmod +x rotate-keys.sh
```

## 9. 更新和升级

### 9.1 版本升级流程

```bash
# 1. 备份数据
./backup-redis.sh
./backup-results.sh

# 2. 拉取新镜像
docker-compose pull

# 3. 构建新镜像
docker-compose build --no-cache

# 4. 零停机更新
docker-compose up -d

# 5. 清理旧镜像
docker image prune -f

# 6. 验证升级
curl http://localhost:8000/health
```

### 9.2 回滚流程

```bash
# 1. 停止当前版本
docker-compose down

# 2. 恢复旧镜像
docker image tag tradingagents-backend:old tradingagents-backend:latest

# 3. 启动旧版本
docker-compose up -d

# 4. 恢复数据（如果需要）
# 从备份恢复 Redis 和结果目录
```

## 10. 成本优化

### 10.1 云服务成本优化

**1. AWS 成本优化**

- 使用 Spot Instances 运行 Celery Workers
- 配置 Auto Scaling 根据负载自动扩缩容
- 使用 CloudWatch 监控成本

**2. 资源请求和限制**

```yaml
resources:
  requests:
    memory: "512Mi"
    cpu: "500m"
  limits:
    memory: "1Gi"
    cpu: "1000m"
```

### 10.2 存储优化

- 定期清理旧的日志文件
- 压缩历史分析结果
- 使用对象存储（S3/GCS）归档数据

## 11. 检查清单

### 11.1 部署前检查

- [ ] 所有环境变量已配置
- [ ] OpenAI API Key 有效且有足够配额
- [ ] Redis 服务正常运行
- [ ] 防火墙端口已开放（3000, 8000, 6379）
- [ ] 磁盘空间充足（至少 20GB）
- [ ] 备份策略已实施

### 11.2 部署后验证

- [ ] 后端健康检查通过
- [ ] 前端页面正常加载
- [ ] WebSocket 连接正常
- [ ] Celery Worker 运行正常
- [ ] 日志记录正常
- [ ] 监控面板配置完成

### 11.3 生产环境检查

- [ ] HTTPS 配置正确
- [ ] 域名解析正确
- [ ] SSL 证书有效
- [ ] 负载均衡配置正确
- [ ] 自动扩缩容配置正确
- [ ] 备份和恢复流程已测试
- [ ] 监控和告警已配置
- [ ] 日志聚合已配置

## 12. 联系方式和支持

- **项目仓库**：[GitHub Repository]
- **问题报告**：[GitHub Issues]
- **文档**：[Project Documentation]
- **社区**：[Discord/Slack Channel]

---

**版本**：v1.0.0
**最后更新**：2024-12-14
**维护者**：TradingAgents 团队