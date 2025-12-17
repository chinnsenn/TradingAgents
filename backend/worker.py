"""
Celery Worker 配置
"""
from celery import Celery
from app.core.config import CELERY_CONFIG

# 创建Celery应用
celery_app = Celery("tradingagents")
celery_app.config_from_object(CELERY_CONFIG)

if __name__ == "__main__":
    celery_app.start()
