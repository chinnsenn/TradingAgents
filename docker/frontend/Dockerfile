# ==============================================================================
# TradingAgents Web Interface - 前端 Dockerfile
# ==============================================================================
# 基于 Nginx 构建，用于静态文件服务和反向代理
# ==============================================================================

# 注意：这个 Dockerfile 会在 Phase 5 前端开发阶段进行完整的 React 应用构建
# 当前阶段只提供基础的 Nginx 服务配置

# 生产阶段：使用 Nginx 提供服务
FROM nginx:alpine

# 创建静态文件目录
RUN mkdir -p /usr/share/nginx/html

# 复制自定义 Nginx 配置
COPY docker/nginx/nginx.conf /etc/nginx/nginx.conf
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf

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
