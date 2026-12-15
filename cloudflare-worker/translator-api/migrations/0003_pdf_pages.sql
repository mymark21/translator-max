ALTER TABLE usage_events ADD COLUMN pages INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_usage_kind_ts ON usage_events(user_key, kind, ts);
