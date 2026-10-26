CREATE TABLE IF NOT EXISTS usage_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  ts INTEGER NOT NULL,
  chars INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'translate'
);
CREATE INDEX IF NOT EXISTS idx_usage_user_ts ON usage_events(user_key, ts);
