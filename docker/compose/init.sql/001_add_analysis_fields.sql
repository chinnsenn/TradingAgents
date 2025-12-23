-- 添加解析字段到分析结果表
-- 这是一个迁移脚本，用于向现有表添加新字段

-- 添加新字段
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS company_of_interest VARCHAR(100);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS trade_date TIMESTAMP;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS market_report TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS sentiment_report TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS news_report TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS fundamentals_report TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS investment_plan TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS trader_investment_plan TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS final_trade_decision TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS investment_debate_state JSONB;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS risk_debate_state JSONB;

-- 为新字段添加索引
CREATE INDEX IF NOT EXISTS idx_analysis_results_company ON analysis_results(company_of_interest);
CREATE INDEX IF NOT EXISTS idx_analysis_results_trade_date ON analysis_results(trade_date);