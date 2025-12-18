# ==================== TradingAgents 服务 Dockerfile ====================
# 基于 Python 3.11-slim 的轻量级镜像
FROM python:3.11-slim

# 设置工作目录
WORKDIR /app

# 设置环境变量
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    curl \
    && rm -rf /var/lib/apt/lists/*

# 安装 uv (Python 包管理器)
RUN curl -LsSf https://astral.sh/uv/install.sh | sh
ENV PATH="/root/.local/bin:$PATH"

# 创建非 root 用户
RUN groupadd -r tradingagents && useradd -r -g tradingagents -d /app -s /bin/bash -c "TradingAgents user" tradingagents
RUN chown -R tradingagents:tradingagents /app

# 复制项目配置文件
COPY pyproject.toml /app/
COPY requirements.txt /app/

# 使用 uv 安装 Python 依赖
# TradingAgents 及其所有必需的包
RUN uv pip install --system -r pyproject.toml

# 复制 tradingagents 源代码
COPY tradingagents/ /app/tradingagents/

# 设置正确的文件权限
RUN chown -R tradingagents:tradingagents /app/tradingagents && \
    chmod -R 755 /app/tradingagents && \
    find /app/tradingagents -type f -name "*.py" -exec chmod 644 {} \;

# 切换到非 root 用户
USER tradingagents

# 暴露端口
EXPOSE 8001

# 启动命令
# 默认启动 FastAPI 应用 (app.py)
CMD ["python", "-m", "uvicorn", "tradingagents.app:app", "--host", "0.0.0.0", "--port", "8001", "--reload"]
