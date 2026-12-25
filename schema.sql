CREATE TABLE IF NOT EXISTS weekly_scores (
  week_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  station INTEGER NOT NULL DEFAULT 1,
  lap INTEGER NOT NULL DEFAULT 1,
  exited INTEGER NOT NULL DEFAULT 0,
  bags INTEGER NOT NULL DEFAULT 0,
  last_run_id TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (week_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_weekly_scores_rank
  ON weekly_scores (week_id, score DESC, updated_at ASC);
