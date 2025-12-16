# ==============================================================================
# TradingAgents Web Interface - 前端 Dockerfile
# ==============================================================================
# 基于 Nginx 构建，用于静态文件服务和反向代理
# ==============================================================================

# 构建阶段：使用 Node.js 18 构建 React 应用
FROM node:18-alpine AS builder

WORKDIR /app

# 复制 package.json 和 package-lock.json
COPY docs/04-design/prototype/package*.json ./

# 安装依赖
RUN npm install

# 复制源代码
COPY docs/04-design/prototype/ .

# 构建应用
RUN npm run build

# 生产阶段：使用 Nginx 提供服务
FROM nginx:alpine

# 复制自定义 Nginx 配置
COPY docs/05-deployment/nginx/nginx.conf /etc/nginx/nginx.conf
COPY docs/05-deployment/nginx/default.conf /etc/nginx/conf.d/default.conf

# 复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制 SSL 证书目录
RUN mkdir -p /etc/nginx/ssl

# 暴露端口
EXPOSE 80
EXPOSE 443

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
    CMD curl -f http://localhost/ || exit 1

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
