-- Share bonus credits: extra translations granted for sharing, per rolling
-- UTC hour bucket. Kept in its own table so the usage_events ledger (which
-- drives the monthly character total) stays untouched.
CREATE TABLE IF NOT EXISTS quota_bonus (
  user_key TEXT NOT NULL,
  hour_bucket INTEGER NOT NULL,
  credits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_key, hour_bucket)
);
