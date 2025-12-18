# TradingAgents Docker 服务

## 概述

此目录包含 TradingAgents 独立 Docker 服务的配置文件。该服务通过 FastAPI 提供 HTTP API，将 TradingAgents 从直接模块导入转换为独立的微服务架构。

## 文件说明

- **Dockerfile**: 定义 TradingAgents 服务的容器镜像
- **.dockerignore**: 指定构建时忽略的文件和目录
- **README.md**: 本文档

## Dockerfile 特性

### 基础镜像
- 基于 `python:3.11-slim` 轻量级镜像

### 核心依赖
- **uv**: 高性能 Python 包管理器
- **TradingAgents**: 从 `pyproject.toml` 安装所有必需依赖
  - langchain, langchain-openai, langchain-experimental
  - chromadb
  - stockstats
  - fastapi, uvicorn
  - 其他分析和交易相关库

### 配置
- 暴露端口：**8001**
- 工作目录：`/app`
- 启动命令：启动 FastAPI 应用

### 环境优化
- 禁用 Python 字节码生成
- 启用无缓冲输出
- 优化 pip 缓存

## 使用方法

### 构建镜像

```bash
# 在项目根目录执行
docker build -f docker/tradingagents/Dockerfile -t tradingagents:latest .
```

### 运行容器

```bash
# 启动 TradingAgents 服务
docker run -d \
  --name tradingagents \
  -p 8001:8001 \
  tradingagents:latest
```

### docker-compose 集成

在 `docker/compose/docker-compose.yml` 中添加服务：

```yaml
tradingagents:
  build:
    context: ../../
    dockerfile: docker/tradingagents/Dockerfile
  container_name: tradingagents
  ports:
    - "8001:8001"
  environment:
    - PYTHONPATH=/app
  networks:
    - app-network
  restart: unless-stopped
```

## API 端点

服务启动后，可通过以下端点访问：

- `GET /`: 健康检查
- `POST /analyze`: 执行股票分析
  - 参数：`symbol`, `date`
  - 返回：`final_state`, `processed_signal`

## 架构说明

### 服务化优势
1. **模块解耦**: 避免直接导入 tradingagents 模块
2. **独立部署**: 可独立扩展和部署
3. **网络隔离**: 通过 HTTP API 进行通信
4. **重试机制**: 支持网络层面的重试

### 与后端集成
后端 Celery Worker 通过 HTTP 调用此服务：
```python
# 在 backend/tasks/analysis_tasks.py 中
response = requests.post(
    "http://tradingagents:8001/analyze",
    json={"symbol": symbol, "date": date}
)
```

## 注意事项

1. **FastAPI 应用**: 需要创建 `tradingagents/app.py` 文件定义 FastAPI 应用
2. **依赖安装**: 确保 `pyproject.toml` 包含所有必需的依赖
3. **端口占用**: 确保 8001 端口未被其他服务占用
4. **环境变量**: 根据需要配置 API 密钥等环境变量

## 故障排除

### 容器无法启动
- 检查端口 8001 是否被占用
- 查看容器日志：`docker logs tradingagents`

### 依赖安装失败
- 验证 `pyproject.toml` 语法正确
- 检查网络连接（安装 uv 和依赖需要网络）

### API 调用失败
- 确认容器已成功启动
- 检查网络配置（docker-compose 网络）
- 验证 FastAPI 应用正确绑定到 0.0.0.0:8001

## 参考资料

- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [Docker 最佳实践](https://docs.docker.com/develop/dev-best-practices/)
- [uv 文档](https://docs.astral.sh/uv/)
