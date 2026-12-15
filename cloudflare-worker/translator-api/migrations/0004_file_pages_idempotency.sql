-- Migration: 0004_file_pages_idempotency.sql
-- Purpose:
--   1. Support idempotency key (file_hash, page_index) for PDF page translation retries,
--      preventing duplicate quota deductions on retries or page re-renders.
--   2. Support file-level tracking and idempotency for TXT and Markdown document translations.
--   3. Add index on (user_key, kind, file_hash, page_index, ts) for fast deduplication lookups
--      within the rolling 24-hour quota window.
--
-- Rollback:
--   DROP INDEX IF EXISTS idx_usage_idempotency;
--   Note: SQLite / Cloudflare D1 does not support dropping columns directly without table recreation.
--   The file_hash and page_index columns are nullable and have no default dependencies or constraints,
--   so dropping idx_usage_idempotency and discontinuing writes to these columns safely rolls back
--   the migration without service disruption or data corruption.

ALTER TABLE usage_events ADD COLUMN file_hash TEXT;
ALTER TABLE usage_events ADD COLUMN page_index INTEGER;
CREATE INDEX IF NOT EXISTS idx_usage_idempotency ON usage_events(user_key, kind, file_hash, page_index, ts);
