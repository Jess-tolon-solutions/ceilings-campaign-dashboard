-- Add facebook, instagram, linkedin as valid sources for metrics
-- Note: SQLite requires recreating tables to change CHECK constraints

-- Create new metrics_monthly table with expanded sources
CREATE TABLE IF NOT EXISTS metrics_monthly_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  month TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('gsc', 'ga4', 'meta', 'facebook', 'instagram', 'linkedin')),
  metric TEXT NOT NULL,
  dimension TEXT,
  value REAL,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(month, source, metric, dimension)
);

-- Copy existing data
INSERT INTO metrics_monthly_new (id, month, source, metric, dimension, value, created_at)
SELECT id, month, source, metric, dimension, value, created_at FROM metrics_monthly;

-- Drop old table and rename new one
DROP TABLE metrics_monthly;
ALTER TABLE metrics_monthly_new RENAME TO metrics_monthly;

-- Recreate indexes
CREATE INDEX IF NOT EXISTS idx_metrics_month ON metrics_monthly(month);
CREATE INDEX IF NOT EXISTS idx_metrics_source ON metrics_monthly(source);

-- Create new metrics_summary table with expanded sources
CREATE TABLE IF NOT EXISTS metrics_summary_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  month TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('gsc', 'ga4', 'meta', 'facebook', 'instagram', 'linkedin')),
  bullets TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(month, source)
);

-- Copy existing data
INSERT INTO metrics_summary_new (id, month, source, bullets, created_at, updated_at)
SELECT id, month, source, bullets, created_at, updated_at FROM metrics_summary;

-- Drop old table and rename new one
DROP TABLE metrics_summary;
ALTER TABLE metrics_summary_new RENAME TO metrics_summary;

-- Recreate indexes
CREATE INDEX IF NOT EXISTS idx_metrics_summary_month ON metrics_summary(month);
