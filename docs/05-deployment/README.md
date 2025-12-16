# TradingAgents Web Interface 部署配置

本目录包含 TradingAgents Web Interface 的完整部署配置文件。

## 📁 文件结构

```
05-deployment/
├── README.md                    # 本文件
├── deployment_guide.md          # 📖 完整部署指南
├── docker-compose.yml           # 🐳 Docker Compose 配置
├── .env.example                 # 🔧 环境变量模板
│
├── backend/                     # 后端配置
│   └── Dockerfile              # 后端镜像构建文件
│
├── frontend/                    # 前端配置
│   └── Dockerfile              # 前端镜像构建文件
│
└── nginx/                       # Nginx 配置
    ├── nginx.conf              # 主配置文件
    └── default.conf            # 虚拟主机配置
```

## 🚀 快速开始

### 1. 配置环境变量

```bash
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

### 2. 启动服务

```bash
docker-compose up -d
```

### 3. 访问系统

- **Web 界面**：http://localhost
- **API 文档**：http://localhost/api/docs
- **Celery 监控**：http://localhost:5555

## 📖 详细文档

请参阅 **[deployment_guide.md](./deployment_guide.md)** 获取完整的部署指南，包括：

- 系统架构详解
- 环境变量配置说明
- Docker Compose 配置详解
- 部署步骤指南
- 验证和运维
- 故障排除
- 性能优化
- 安全配置
- 生产环境部署

## 🏗️ 架构概览

本部署方案采用微服务架构，包含以下组件：

| 组件 | 端口 | 描述 |
|------|------|------|
| **Frontend (Nginx)** | 80, 443 | 前端静态文件服务和反向代理 |
| **Backend (FastAPI)** | 8000 | REST API 和 WebSocket 服务 |
| **Celery Worker** | N/A | 异步任务处理器 |
| **Celery Flower** | 5555 | 任务监控界面 |
| **Redis** | 6379 | 消息代理和缓存 |

## 🔑 必需配置

### LLM API 密钥（至少配置一个）

- **OpenAI**：`OPENAI_API_KEY`
- **Anthropic**：`ANTHROPIC_API_KEY`
- **Google**：`GOOGLE_API_KEY`
- **OpenRouter**：`OPENROUTER_API_KEY`
- **Ollama**：本地运行，无需 API 密钥

### 数据源

- **Alpha Vantage**：`ALPHA_VANTAGE_API_KEY`
- **或使用 yfinance**：`DATA_SOURCE=yfinance`（免费）

## 📊 特性

- ✅ **多 LLM 提供商支持**：OpenAI、Anthropic、Google、OpenRouter、Ollama
- ✅ **实时分析监控**：WebSocket 实时通信
- ✅ **分布式任务处理**：Celery + Redis
- ✅ **容器化部署**：Docker + Docker Compose
- ✅ **可视化界面**：React + TypeScript
- ✅ **成本控制**：预算管理和使用量监控
- ✅ **健康检查**：自动重启故障服务
- ✅ **SSL 支持**：HTTPS 安全传输

## 🔧 服务管理

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止所有服务
docker-compose down

# 重启特定服务
docker-compose restart backend

# 扩容 Celery Worker
docker-compose up -d --scale celery-worker=4
```

## 📝 环境变量

详细的环境变量配置说明请参阅 `.env.example` 文件或 [部署指南](./deployment_guide.md#环境变量配置详解)。

## 🆘 支持

如有问题，请：

1. 查看 [部署指南](./deployment_guide.md) 的故障排除章节
2. 检查服务日志：`docker-compose logs -f`
3. 提交 Issue 或联系支持团队

## 📄 许可证

本项目遵循 MIT 许可证。
