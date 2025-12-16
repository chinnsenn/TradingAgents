"""
API依赖注入
"""
from typing import Optional
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
import os

# TODO: 导入数据库会话
# from app.core.database import get_db
# from app.core.security import get_current_user


def get_database_url() -> str:
    """获取数据库连接URL"""
    # 从环境变量获取数据库配置
    db_host = os.getenv("POSTGRES_HOST", "postgres")
    db_port = os.getenv("POSTGRES_PORT", "5432")
    db_user = os.getenv("POSTGRES_USER", "postgres")
    db_password = os.getenv("POSTGRES_PASSWORD", "postgres")
    db_name = os.getenv("POSTGRES_DB", "tradingagents")

    return f"postgresql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"


def get_redis_url() -> str:
    """获取Redis连接URL"""
    # 从环境变量获取Redis配置
    redis_host = os.getenv("REDIS_HOST", "redis")
    redis_port = os.getenv("REDIS_PORT", "6379")
    redis_db = os.getenv("REDIS_DB", "0")

    return f"redis://{redis_host}:{redis_port}/{redis_db}"


def get_celery_broker_url() -> str:
    """获取Celery Broker URL"""
    # Celery使用Redis作为broker
    return get_redis_url()


def get_celery_result_backend() -> str:
    """获取Celery结果后端URL"""
    # Celery结果存储在Redis中
    return get_redis_url()


# TODO: 添加认证依赖
# def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)):
#     """获取当前用户"""
#     credentials_exception = HTTPException(
#         status_code=status.HTTP_401_UNAUTHORIZED,
#         detail="Could not validate credentials",
#         headers={"WWW-Authenticate": "Bearer"},
#     )
#     return credentials_exception
