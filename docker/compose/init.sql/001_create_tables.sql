-- ========================================
-- TradingAgents-MiniMax 数据库初始化脚本
-- ========================================

-- 创建扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- 股票相关表
-- ========================================

-- 股票基本信息表
CREATE TABLE IF NOT EXISTS stocks (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    exchange VARCHAR(50),
    sector VARCHAR(50),
    industry VARCHAR(100),
    country VARCHAR(50),
    currency VARCHAR(10) DEFAULT 'USD',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 股票价格数据表
CREATE TABLE IF NOT EXISTS stock_prices (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    date TIMESTAMP NOT NULL,
    open_price DECIMAL(15,4),
    high_price DECIMAL(15,4),
    low_price DECIMAL(15,4),
    close_price DECIMAL(15,4),
    volume BIGINT,
    adj_close DECIMAL(15,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 股票技术指标表
CREATE TABLE IF NOT EXISTS stock_indicators (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    date TIMESTAMP NOT NULL,
    indicator_name VARCHAR(50) NOT NULL,
    indicator_value DECIMAL(15,4),
    indicator_data TEXT, -- JSON格式存储复杂指标数据
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 分析任务相关表
-- ========================================

-- 分析任务表
CREATE TYPE analysis_type AS ENUM ('basic', 'comprehensive', 'deep');
CREATE TYPE analysis_status AS ENUM ('pending', 'processing', 'completed', 'failed', 'cancelled');

-- 新增枚举类型（Phase 1: 重构分析结果表）
CREATE TYPE analysis_data_type AS ENUM (
    'detailed_analysis',
    'financial_metrics',
    'technical_indicators',
    'market_sentiment',
    'news_analysis',
    'market_report',
    'sentiment_report',
    'news_report',
    'fundamentals_report',
    'investment_plan',
    'trader_investment_plan'
);
CREATE TYPE debate_type AS ENUM ('investment', 'risk');

CREATE TABLE IF NOT EXISTS analysis_tasks (
    id SERIAL PRIMARY KEY,
    task_id VARCHAR(100) NOT NULL UNIQUE,
    symbol VARCHAR(20) NOT NULL,
    analysis_type analysis_type NOT NULL,
    status analysis_status DEFAULT 'pending',
    request_params JSONB,
    progress INTEGER DEFAULT 0,
    current_step VARCHAR(100),
    error_message TEXT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 分析结果表（规范化精简版）
CREATE TABLE IF NOT EXISTS analysis_results (
    id SERIAL PRIMARY KEY,
    task_id VARCHAR(100) NOT NULL UNIQUE,
    summary TEXT,
    recommendation TEXT,
    risk_level VARCHAR(20),
    confidence_score DECIMAL(5,2),
    -- 基础业务字段
    company_of_interest VARCHAR(100),
    trade_date DATE,
    final_trade_decision TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 新增规范化表（Phase 1: 重构分析结果表）
-- ========================================

-- 详细数据表
CREATE TABLE IF NOT EXISTS analysis_detailed_data (
    id SERIAL PRIMARY KEY,
    result_id INTEGER NOT NULL,
    data_type analysis_data_type NOT NULL,
    data_content JSONB,
    data_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_result FOREIGN KEY (result_id)
        REFERENCES analysis_results(id) ON DELETE CASCADE,
    CONSTRAINT uq_result_data_type UNIQUE (result_id, data_type)
);

-- 智能体结果表
CREATE TABLE IF NOT EXISTS analysis_agent_results (
    id SERIAL PRIMARY KEY,
    result_id INTEGER NOT NULL UNIQUE,
    agents_results JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_result_agent FOREIGN KEY (result_id)
        REFERENCES analysis_results(id) ON DELETE CASCADE
);

-- 辩论状态表
CREATE TABLE IF NOT EXISTS analysis_debate_states (
    id SERIAL PRIMARY KEY,
    result_id INTEGER NOT NULL,
    debate_type debate_type NOT NULL,
    debate_state JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_result_debate FOREIGN KEY (result_id)
        REFERENCES analysis_results(id) ON DELETE CASCADE,
    CONSTRAINT uq_result_debate_type UNIQUE (result_id, debate_type)
);

-- 分析历史记录表（用于快速查询）
CREATE TABLE IF NOT EXISTS analysis_history (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    analysis_type analysis_type NOT NULL,
    status analysis_status NOT NULL,
    summary TEXT,
    recommendation TEXT,
    risk_level VARCHAR(20),
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 系统配置表
-- ========================================

-- 系统配置表
CREATE TABLE IF NOT EXISTS system_config (
    id SERIAL PRIMARY KEY,
    config_key VARCHAR(100) NOT NULL UNIQUE,
    config_value TEXT NOT NULL,
    config_type VARCHAR(20) DEFAULT 'string', -- string, number, boolean, json
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 系统日志表
CREATE TABLE IF NOT EXISTS system_logs (
    id SERIAL PRIMARY KEY,
    level VARCHAR(20) NOT NULL, -- DEBUG, INFO, WARNING, ERROR, CRITICAL
    source VARCHAR(100),
    message TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 用户管理表（预留）
-- ========================================

-- 用户表（预留，后续扩展）
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    is_superuser BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户会话表（预留，后续扩展）
CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP
);
