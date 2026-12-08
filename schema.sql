-- AutoHorse (autohorse.top) Cloudflare D1 Schema
CREATE TABLE IF NOT EXISTS site_metrics (
  key TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS daily_visitors (
  visitor_hash TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  country TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  handle TEXT NOT NULL,
  avatar_url TEXT,
  tier_code TEXT NOT NULL,
  score INTEGER NOT NULL,
  hours_saved INTEGER NOT NULL DEFAULT 0,
  summary_zh TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_score ON reports(score DESC);

CREATE TABLE IF NOT EXISTS tool_votes (
  tool_id TEXT PRIMARY KEY,
  votes INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS vote_locks (
  lock_key TEXT PRIMARY KEY,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tool_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL,
  desc_en TEXT NOT NULL,
  desc_zh TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);
