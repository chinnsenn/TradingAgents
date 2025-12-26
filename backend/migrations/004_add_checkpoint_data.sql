-- Migration: Add checkpoint_data column to analysis_tasks
-- Purpose: Support checkpoint mechanism for resume/retry functionality
-- Generated: 2025-12-26

-- Add checkpoint_data column (JSON for flexible data storage)
ALTER TABLE analysis_tasks ADD COLUMN checkpoint_data JSONB;

-- Index for efficient checkpoint lookup
CREATE INDEX idx_analysis_tasks_checkpoint ON analysis_tasks USING GIN (checkpoint_data);

-- Comments
COMMENT ON TABLE analysis_tasks IS 'Analysis tasks with checkpoint support';
COMMENT ON COLUMN analysis_tasks.checkpoint_data IS 'Checkpoint data for resume/retry: {checkpoint_id, step, data, created_at}';
