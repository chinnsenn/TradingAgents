-- Migration: Create analysis_messages table
-- Purpose: Store agent messages in normalized format
-- Generated: 2025-12-23

-- Drop table if exists (for development)
DROP TABLE IF EXISTS analysis_messages;

CREATE TABLE analysis_messages (
    id              SERIAL PRIMARY KEY,
    result_id       INTEGER NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    message_index   INTEGER NOT NULL,
    role            VARCHAR(50) NOT NULL,
    content         TEXT NOT NULL,
    timestamp       TIMESTAMP WITH TIME ZONE,

    UNIQUE(result_id, message_index)
);

-- Indexes
CREATE INDEX idx_analysis_messages_result_id ON analysis_messages(result_id);
CREATE INDEX idx_analysis_messages_role ON analysis_messages(role);

-- Comments
COMMENT ON TABLE analysis_messages IS 'Normalized agent messages extracted from agents_results.messages';
COMMENT ON COLUMN analysis_messages.message_index IS 'Order of message in conversation';
COMMENT ON COLUMN analysis_messages.role IS 'Agent role: system, user, assistant, or specific agent name';
COMMENT ON COLUMN analysis_messages.content IS 'Message content';
