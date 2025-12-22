# ==============================================================================
# TradingAgents Web Interface - 前端 Dockerfile
# ==============================================================================
# 多阶段构建：Node.js 构建 + Nginx 服务
# ==============================================================================

# 阶段 1: 构建环境
# ----------------------------------------------------------------------
FROM node:20 AS builder

# 设置工作目录
WORKDIR /app

# 安装系统依赖（构建 Python 包等）
RUN apt-get update && apt-get install -y python3 make g++

# 复制 package.json 和 package-lock.json
# 如果没有 package-lock.json，则只复制 package.json
COPY frontend/package*.json ./

# 复制源代码
COPY frontend/ .

# 安装依赖（包括开发依赖，因为构建需要）
RUN npm ci && npm rebuild lightningcss && npm cache clean --force

# 设置环境变量
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV LIGHTNINGCSS_IGNORE_GLOBAL_CACHE=1

# 构建应用
RUN npm run build

# 阶段 2: 生产环境
# ----------------------------------------------------------------------
FROM nginx:alpine AS runner

# 安装 curl 用于健康检查
RUN apk add --no-cache curl

# 创建 nginx 用户和组
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# 创建静态文件目录
RUN mkdir -p /usr/share/nginx/html && \
    chown -R nextjs:nodejs /usr/share/nginx/html

# 复制自定义 Nginx 配置
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY docker/nginx/nginx.conf /etc/nginx/nginx.conf

# 复制构建产物
COPY --from=builder /app/.next /usr/share/nginx/html/.next
COPY --from=builder /app/public /usr/share/nginx/html/public
COPY --from=builder /app/package.json /usr/share/nginx/html/package.json

# 创建 .well-known 目录用于安全策略
RUN mkdir -p /usr/share/nginx/html/.well-known

# 暴露端口
EXPOSE 80

# 设置健康检查
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
    CMD curl -f http://localhost/ || exit 1

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
