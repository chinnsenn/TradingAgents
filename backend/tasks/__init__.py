"""
Celery任务包
"""
from worker import celery_app
from tasks.analysis_tasks import run_analysis
from tasks.maintenance_tasks import cleanup_old_cache, refresh_hot_stocks, report_cache_stats, cleanup_completed_tasks

__all__ = ["celery_app", "run_analysis"]
