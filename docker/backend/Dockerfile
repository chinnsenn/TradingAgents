# ==============================================================================
# TradingAgents Web Interface - 后端 Dockerfile
# ==============================================================================
# 基于 Python 3.10-slim 构建，支持 FastAPI + Celery + Redis
# ==============================================================================

# 使用官方 Python 3.10 镜像
FROM python:3.10-slim

# 设置环境变量
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# 复制依赖文件
COPY backend/requirements.txt ./

# 安装 Python 依赖
RUN pip install --upgrade pip setuptools wheel && \
    pip install -r requirements.txt

# 复制后端项目文件
COPY backend/ .

# 复制主项目文件（用于 tradingagents 模块）
COPY pyproject.toml ./
COPY tradingagents/ ./tradingagents/
COPY README.md ./

# 安装主项目包（使 tradingagents 模块可用）
RUN pip install -e .

# 复制初始化脚本
COPY backend/init_db.py /app/init_db.py

# 创建非 root 用户 (提高安全性)
RUN useradd -m -u 1000 appuser

# 创建必要的目录
RUN mkdir -p /app/results \
    /app/cache \
    /app/logs \
    && chown -R appuser:appuser /app

USER appuser

# 暴露端口
EXPOSE 8000

# 健康检查
HEALTHCHECK --interval=30s --timeout=30s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# 启动命令 (将由 docker-compose 覆盖)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
