-- 錯誤回報（FR-12、DR-03）：只保存使用者主動送出的內容；個資先遮蔽。
-- 處理完成（resolved / dismissed）滿 1 年後由每日排程刪除。
CREATE TABLE IF NOT EXISTS feedback (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  message_id  TEXT NOT NULL,
  rating      TEXT NOT NULL CHECK (rating IN ('up', 'down')),
  reasons     TEXT NOT NULL DEFAULT '[]',   -- JSON array, whitelisted codes
  comment     TEXT NOT NULL DEFAULT '',
  question    TEXT NOT NULL DEFAULT '',     -- the reported turn only, redacted
  answer      TEXT NOT NULL DEFAULT '',
  sources     TEXT NOT NULL DEFAULT '[]',   -- JSON array of {id, title}
  type        TEXT NOT NULL DEFAULT '',
  model       TEXT NOT NULL DEFAULT '',
  lang        TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved', 'dismissed')),
  staff_note  TEXT NOT NULL DEFAULT '',
  handled_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback (status, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_feedback_message ON feedback (message_id);
