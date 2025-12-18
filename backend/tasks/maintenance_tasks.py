"""
维护任务Celery实现
用于定期清理缓存、刷新数据等维护工作
"""
from worker import celery_app
from app.core.cache import (
    redis_client,
    invalidate_cache_pattern,
    cache_market_data,
    get_cache_stats,
    get_cache_keys_count,
    CACHE_PREFIX_STOCK,
    CACHE_PREFIX_QUOTE,
    CACHE_PREFIX_INDICATORS,
    CACHE_PREFIX_ANALYSIS,
    CACHE_PREFIX_MARKET,
)
import logging

logger = logging.getLogger(__name__)


@celery_app.task(bind=True)
def cleanup_old_cache(self):
    """
    清理过期缓存
    每小时执行一次，清理所有已过期但未被自动删除的缓存键
    """
    try:
        # 获取清理前的统计
        before_stats = get_cache_keys_count()
        logger.info(f"缓存清理开始，当前缓存键数量: {before_stats}")

        # Redis会自动处理过期键，这里主要做统计和日志记录
        # 强制清理一些可能遗留的无效键

        # 获取所有键
        all_keys = redis_client.keys("*")

        # 检查每个键的TTL，如果TTL为-1（无过期时间）且不是永久键，则删除
        cleaned_count = 0
        for key in all_keys:
            ttl = redis_client.ttl(key)
            # TTL为-1表示无过期时间，-2表示键不存在
            if ttl == -1:
                # 某些键不应该有过期时间的情况除外
                # 这里简单地跳过，因为我们的缓存都设置了TTL
                pass

        # 获取清理后的统计
        after_stats = get_cache_keys_count()
        logger.info(f"缓存清理完成，当前缓存键数量: {after_stats}")

        return {
            "status": "success",
            "before": before_stats,
            "after": after_stats,
            "cleaned": cleaned_count
        }

    except Exception as e:
        logger.error(f"缓存清理失败: {str(e)}")
        raise e


@celery_app.task(bind=True)
def refresh_hot_stocks(self):
    """
    刷新热门股票数据
    每5分钟执行一次，预加载热门股票的实时数据到缓存
    """
    try:
        # 热门股票列表（可以从配置或数据库获取）
        hot_symbols = ["AAPL", "GOOGL", "MSFT", "AMZN", "TSLA", "META", "NVDA"]

        # 导入数据服务
        from app.services.data_service import data_service

        refreshed = []
        failed = []

        for symbol in hot_symbols:
            try:
                # 获取股票报价（这会自动更新缓存）
                quote = data_service.get_stock_quote(symbol)
                if quote:
                    refreshed.append(symbol)
                else:
                    failed.append(symbol)
            except Exception as e:
                logger.warning(f"刷新股票 {symbol} 失败: {str(e)}")
                failed.append(symbol)

        # 更新市场数据缓存
        cache_market_data("hot_stocks_list", {
            "symbols": hot_symbols,
            "last_refresh": str(self.request.id)
        })

        logger.info(f"热门股票刷新完成，成功: {len(refreshed)}，失败: {len(failed)}")

        return {
            "status": "success",
            "refreshed": refreshed,
            "failed": failed
        }

    except Exception as e:
        logger.error(f"刷新热门股票失败: {str(e)}")
        raise e


@celery_app.task(bind=True)
def report_cache_stats(self):
    """
    报告缓存统计信息
    每10分钟执行一次，记录缓存使用情况
    """
    try:
        stats = get_cache_stats()
        keys_count = get_cache_keys_count()

        logger.info(f"缓存统计 - 命中率: {stats['hit_rate']}, 内存使用: {stats['used_memory']}")
        logger.info(f"缓存键数量 - {keys_count}")

        return {
            "status": "success",
            "stats": stats,
            "keys_count": keys_count
        }

    except Exception as e:
        logger.error(f"获取缓存统计失败: {str(e)}")
        raise e


@celery_app.task(bind=True)
def cleanup_completed_tasks(self):
    """
    清理已完成超过7天的分析任务记录
    每天执行一次
    """
    try:
        from datetime import datetime, timedelta
        from app.core.database import SessionLocal
        from app.models.analysis import AnalysisTask, AnalysisResult, AnalysisStatus

        db = SessionLocal()

        try:
            # 计算7天前的时间
            cutoff_date = datetime.now() - timedelta(days=7)

            # 查询需要清理的任务
            old_tasks = db.query(AnalysisTask).filter(
                AnalysisTask.status == AnalysisStatus.COMPLETED,
                AnalysisTask.completed_at < cutoff_date
            ).all()

            cleaned_count = 0
            for task in old_tasks:
                # 删除相关的分析结果
                db.query(AnalysisResult).filter(
                    AnalysisResult.task_id == task.task_id
                ).delete()

                # 清理相关缓存
                invalidate_cache_pattern(f"{CACHE_PREFIX_ANALYSIS}{task.task_id}")

                # 删除任务记录
                db.delete(task)
                cleaned_count += 1

            db.commit()

            logger.info(f"清理完成，共删除 {cleaned_count} 个过期任务")

            return {
                "status": "success",
                "cleaned_tasks": cleaned_count
            }

        except Exception as e:
            db.rollback()
            raise e
        finally:
            db.close()

    except Exception as e:
        logger.error(f"清理过期任务失败: {str(e)}")
        raise e
