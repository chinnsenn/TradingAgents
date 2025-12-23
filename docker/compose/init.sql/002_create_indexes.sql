-- ========================================
-- 数据库索引创建脚本
-- ========================================

-- ========================================
-- 股票相关表索引
-- ========================================

-- stocks表索引
CREATE INDEX IF NOT EXISTS idx_stocks_symbol ON stocks(symbol);
CREATE INDEX IF NOT EXISTS idx_stocks_exchange ON stocks(exchange);
CREATE INDEX IF NOT EXISTS idx_stocks_sector ON stocks(sector);
CREATE INDEX IF NOT EXISTS idx_stocks_industry ON stocks(industry);
CREATE INDEX IF NOT EXISTS idx_stocks_is_active ON stocks(is_active);

-- stock_prices表索引
CREATE INDEX IF NOT EXISTS idx_stock_prices_symbol_date ON stock_prices(symbol, date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_prices_date ON stock_prices(date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_prices_symbol ON stock_prices(symbol);

-- stock_indicators表索引
CREATE INDEX IF NOT EXISTS idx_stock_indicators_symbol_date ON stock_indicators(symbol, date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_indicators_date ON stock_indicators(date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_indicators_name ON stock_indicators(indicator_name);
CREATE INDEX IF NOT EXISTS idx_stock_indicators_symbol ON stock_indicators(symbol);

-- ========================================
-- 分析任务相关表索引
-- ========================================

-- analysis_tasks表索引
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_symbol ON analysis_tasks(symbol);
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_status ON analysis_tasks(status);
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_created_at ON analysis_tasks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_task_id ON analysis_tasks(task_id);
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_analysis_type ON analysis_tasks(analysis_type);

-- analysis_results表索引
CREATE INDEX IF NOT EXISTS idx_analysis_results_task_id ON analysis_results(task_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_created_at ON analysis_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_results_company ON analysis_results(company_of_interest);
CREATE INDEX IF NOT EXISTS idx_analysis_results_trade_date ON analysis_results(trade_date);

-- 新增规范化表索引（Phase 1: 重构分析结果表）
-- analysis_detailed_data表索引
CREATE INDEX IF NOT EXISTS idx_detailed_data_result_id ON analysis_detailed_data(result_id);
CREATE INDEX IF NOT EXISTS idx_detailed_data_type ON analysis_detailed_data(data_type);
CREATE INDEX IF NOT EXISTS idx_detailed_data_created_at ON analysis_detailed_data(created_at);

-- analysis_agent_results表索引
CREATE INDEX IF NOT EXISTS idx_agent_results_result_id ON analysis_agent_results(result_id);

-- analysis_debate_states表索引
CREATE INDEX IF NOT EXISTS idx_debate_states_result_id ON analysis_debate_states(result_id);
CREATE INDEX IF NOT EXISTS idx_debate_states_type ON analysis_debate_states(debate_type);

-- analysis_history表索引
CREATE INDEX IF NOT EXISTS idx_analysis_history_symbol ON analysis_history(symbol);
CREATE INDEX IF NOT EXISTS idx_analysis_history_created_at ON analysis_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_history_type ON analysis_history(analysis_type);
CREATE INDEX IF NOT EXISTS idx_analysis_history_status ON analysis_history(status);

-- ========================================
-- 系统相关表索引
-- ========================================

-- system_config表索引
CREATE INDEX IF NOT EXISTS idx_system_config_key ON system_config(config_key);

-- system_logs表索引
CREATE INDEX IF NOT EXISTS idx_system_logs_level ON system_logs(level);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_logs_source ON system_logs(source);

-- ========================================
-- 用户相关表索引（预留）
-- ========================================

-- users表索引
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- user_sessions表索引
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

-- ========================================
-- 部分索引（用于常用查询优化）
-- ========================================

-- 只查询活跃股票
CREATE INDEX IF NOT EXISTS idx_stocks_active ON stocks(symbol) WHERE is_active = TRUE;

-- 只查询已完成的分析任务
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_completed ON analysis_tasks(task_id, created_at DESC) WHERE status = 'completed';

-- 只查询最近的日志（最近30天）
CREATE INDEX IF NOT EXISTS idx_system_logs_recent ON system_logs(created_at DESC) WHERE created_at >= CURRENT_DATE - INTERVAL '30 days';
