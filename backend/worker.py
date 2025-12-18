"""
Celery Worker 配置
包含定时任务调度配置
"""
from celery import Celery
from celery.schedules import crontab
from app.core.config import CELERY_CONFIG

# 创建Celery应用
celery_app = Celery("tradingagents")
celery_app.config_from_object(CELERY_CONFIG)

# 自动发现任务模块
celery_app.autodiscover_tasks(['tasks'])

# ==================== 定时任务配置 ====================
celery_app.conf.beat_schedule = {
    # 每小时清理过期缓存
    'cleanup-old-cache': {
        'task': 'tasks.maintenance_tasks.cleanup_old_cache',
        'schedule': 3600.0,  # 每小时执行
        'options': {'queue': 'maintenance'}
    },

    # 每5分钟刷新热门股票数据
    'refresh-hot-stocks': {
        'task': 'tasks.maintenance_tasks.refresh_hot_stocks',
        'schedule': 300.0,  # 每5分钟执行
        'options': {'queue': 'maintenance'}
    },

    # 每10分钟报告缓存统计
    'report-cache-stats': {
        'task': 'tasks.maintenance_tasks.report_cache_stats',
        'schedule': 600.0,  # 每10分钟执行
        'options': {'queue': 'maintenance'}
    },

    # 每天凌晨2点清理过期任务
    'cleanup-completed-tasks': {
        'task': 'tasks.maintenance_tasks.cleanup_completed_tasks',
        'schedule': crontab(hour=2, minute=0),
        'options': {'queue': 'maintenance'}
    },
}

# 配置任务路由 - 使用默认队列，简化部署
celery_app.conf.task_routes = {
    # 'tasks.analysis_tasks.*': {'queue': 'analysis'},
    # 'tasks.maintenance_tasks.*': {'queue': 'maintenance'},
}

# 配置任务默认设置
celery_app.conf.task_default_queue = 'celery'
celery_app.conf.task_acks_late = True  # 任务完成后才确认
celery_app.conf.worker_prefetch_multiplier = 1  # 每次只取一个任务

if __name__ == "__main__":
    celery_app.start()
