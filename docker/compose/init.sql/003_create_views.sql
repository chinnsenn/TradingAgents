-- ========================================
-- 数据库视图创建脚本
-- ========================================

-- ========================================
-- 分析任务视图
-- ========================================

-- 分析任务详情视图（关联任务和结果）
CREATE OR REPLACE VIEW v_analysis_tasks_details AS
SELECT
    t.id,
    t.task_id,
    t.symbol,
    t.analysis_type,
    t.status,
    t.progress,
    t.current_step,
    t.error_message,
    t.request_params,
    t.started_at,
    t.completed_at,
    t.created_at,
    t.updated_at,
    -- 分析结果信息
    r.summary,
    r.recommendation,
    r.risk_level,
    r.confidence_score,
    -- 计算任务耗时
    CASE
        WHEN t.started_at IS NOT NULL AND t.completed_at IS NOT NULL
        THEN EXTRACT(EPOCH FROM (t.completed_at - t.started_at))::INTEGER
        ELSE NULL
    END AS duration_seconds
FROM
    analysis_tasks t
LEFT JOIN
    analysis_results r ON t.task_id = r.task_id;

-- 分析历史视图（简化版，用于列表显示）
CREATE OR REPLACE VIEW v_analysis_history AS
SELECT
    t.id,
    t.task_id,
    t.symbol,
    t.analysis_type,
    t.status,
    t.progress,
    t.created_at,
    t.completed_at,
    r.summary,
    r.recommendation,
    r.risk_level,
    r.confidence_score,
    -- 计算任务耗时
    CASE
        WHEN t.started_at IS NOT NULL AND t.completed_at IS NOT NULL
        THEN EXTRACT(EPOCH FROM (t.completed_at - t.started_at))::INTEGER
        ELSE NULL
    END AS duration_seconds
FROM
    analysis_tasks t
LEFT JOIN
    analysis_results r ON t.task_id = r.task_id
WHERE
    t.status IN ('completed', 'failed', 'cancelled');

-- ========================================
-- 股票数据视图
-- ========================================

-- 最新股票价格视图
CREATE OR REPLACE VIEW v_latest_stock_prices AS
SELECT DISTINCT ON (symbol)
    symbol,
    date,
    open_price,
    high_price,
    low_price,
    close_price,
    volume,
    adj_close,
    created_at
FROM
    stock_prices
ORDER BY
    symbol, date DESC;

-- 股票价格统计视图（按月汇总）
CREATE OR REPLACE VIEW v_stock_price_stats AS
SELECT
    symbol,
    DATE_TRUNC('month', date) AS month,
    MIN(open_price) AS month_open,
    MAX(high_price) AS month_high,
    MIN(low_price) AS month_low,
    MAX(close_price) AS month_close,
    SUM(volume) AS month_volume,
    AVG(close_price) AS month_avg_price,
    COUNT(*) AS trading_days
FROM
    stock_prices
GROUP BY
    symbol, DATE_TRUNC('month', date)
ORDER BY
    symbol, month DESC;

-- ========================================
-- 系统监控视图
-- ========================================

-- 系统运行状态视图
CREATE OR REPLACE VIEW v_system_status AS
SELECT
    'total_tasks' AS metric_name,
    COUNT(*) AS metric_value,
    CURRENT_TIMESTAMP AS updated_at
FROM
    analysis_tasks
UNION ALL
SELECT
    'completed_tasks' AS metric_name,
    COUNT(*) AS metric_value,
    CURRENT_TIMESTAMP AS updated_at
FROM
    analysis_tasks
WHERE
    status = 'completed'
UNION ALL
SELECT
    'failed_tasks' AS metric_name,
    COUNT(*) AS metric_value,
    CURRENT_TIMESTAMP AS updated_at
FROM
    analysis_tasks
WHERE
    status = 'failed'
UNION ALL
SELECT
    'processing_tasks' AS metric_name,
    COUNT(*) AS metric_value,
    CURRENT_TIMESTAMP AS updated_at
FROM
    analysis_tasks
WHERE
    status = 'processing'
UNION ALL
SELECT
    'unique_symbols' AS metric_name,
    COUNT(DISTINCT symbol) AS metric_value,
    CURRENT_TIMESTAMP AS updated_at
FROM
    analysis_tasks
UNION ALL
SELECT
    'total_logs' AS metric_name,
    COUNT(*) AS metric_value,
    CURRENT_TIMESTAMP AS updated_at
FROM
    system_logs
WHERE
    created_at >= CURRENT_DATE - INTERVAL '24 hours';

-- 最近错误日志视图
CREATE OR REPLACE VIEW v_recent_errors AS
SELECT
    id,
    level,
    source,
    message,
    details,
    created_at
FROM
    system_logs
WHERE
    level IN ('ERROR', 'CRITICAL')
    AND created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'
ORDER BY
    created_at DESC;

-- ========================================
-- 性能优化视图
-- ========================================

-- 任务完成率统计（按分析类型）
CREATE OR REPLACE VIEW v_task_completion_stats AS
SELECT
    analysis_type,
    COUNT(*) AS total_tasks,
    COUNT(*) FILTER (WHERE status = 'completed') AS completed_tasks,
    COUNT(*) FILTER (WHERE status = 'failed') AS failed_tasks,
    COUNT(*) FILTER (WHERE status = 'processing') AS processing_tasks,
    ROUND(
        COUNT(*) FILTER (WHERE status = 'completed') * 100.0 / COUNT(*), 2
    ) AS completion_rate,
    AVG(
        CASE
            WHEN status = 'completed' AND started_at IS NOT NULL AND completed_at IS NOT NULL
            THEN EXTRACT(EPOCH FROM (completed_at - started_at))::INTEGER
            ELSE NULL
        END
    ) AS avg_duration_seconds
FROM
    analysis_tasks
GROUP BY
    analysis_type
ORDER BY
    analysis_type;

-- 最活跃的股票分析视图
CREATE OR REPLACE VIEW v_most_analyzed_stocks AS
SELECT
    symbol,
    COUNT(*) AS total_analyses,
    COUNT(*) FILTER (WHERE status = 'completed') AS completed_analyses,
    AVG(
        CASE
            WHEN status = 'completed' AND started_at IS NOT NULL AND completed_at IS NOT NULL
            THEN EXTRACT(EPOCH FROM (completed_at - started_at))::INTEGER
            ELSE NULL
        END
    ) AS avg_duration_seconds,
    MAX(created_at) AS last_analysis_date
FROM
    analysis_tasks
GROUP BY
    symbol
HAVING
    COUNT(*) > 0
ORDER BY
    total_analyses DESC
LIMIT
    20;
