# ==============================================================================
# TradingAgents Web Interface - 前端 Dockerfile
# ==============================================================================
# 多阶段构建：Node.js 构建 + Node.js 服务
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

# 构建应用 with standalone output
RUN npm run build

# 阶段 2: 生产环境
# ----------------------------------------------------------------------
FROM node:20-alpine AS runner

# 安装 curl 用于健康检查
RUN apk add --no-cache curl

# 创建 node 用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# 设置工作目录
WORKDIR /app

# 从构建阶段复制输出和服务器文件
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# 切换到非 root 用户
USER nextjs

# 暴露端口
EXPOSE 3000

# 设置健康检查
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
    CMD curl -f http://localhost:3000 || exit 1

# 启动 Next.js 应用
ENV PORT=3000
CMD ["node", "server.js"]