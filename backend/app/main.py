"""
FastAPI应用入口点
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import stocks, analysis, system, llm
from app.api.ws import router as ws_router, redis_sub_manager

@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理：启动时初始化 Redis 监听器"""
    # 启动时：启动 Redis 订阅监听（RedisManager 使用懒加载）
    print("🚀 启动 Redis 订阅监听器...", flush=True)
    import sys
    sys.stdout.flush()

    print(f"redis_sub_manager: {redis_sub_manager}", flush=True)
    sys.stdout.flush()

    try:
        print("调用 start_listening...", flush=True)
        sys.stdout.flush()
        await redis_sub_manager.start_listening()
        print("✅ Redis 订阅监听器已启动", flush=True)
        sys.stdout.flush()
    except Exception as e:
        print(f"❌ Redis 订阅监听器启动失败: {e}", flush=True)
        import traceback
        traceback.print_exc()
        sys.stdout.flush()
    yield
    # 关闭时：停止监听
    print("🛑 停止 Redis 订阅监听器...", flush=True)
    sys.stdout.flush()
    try:
        await redis_sub_manager.stop_listening()
        print("✅ Redis 订阅监听器已停止", flush=True)
        sys.stdout.flush()
    except Exception as e:
        print(f"❌ Redis 订阅监听器停止失败: {e}", flush=True)
        sys.stdout.flush()

# 创建FastAPI应用实例
app = FastAPI(
    title="TradingAgents-MiniMax API",
    description="多智能体股票分析系统 API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,  # 添加生命周期管理
)

# 配置CORS中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 生产环境中应该限制具体域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册API路由
app.include_router(stocks.router, prefix="/api/v1/stocks", tags=["stocks"])
app.include_router(analysis.router, prefix="/api/v1/analysis", tags=["analysis"])
app.include_router(system.router, prefix="/api/v1/system", tags=["system"])
app.include_router(llm.router, prefix="/api/v1/llm", tags=["llm"])

# 注册 WebSocket 路由
app.include_router(ws_router, prefix="/api/v1")


@app.get("/")
async def root():
    """根路径"""
    return {
        "message": "TradingAgents-MiniMax API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """健康检查端点"""
    return {"status": "healthy"}
