-- 問題類別統計（FR-14、BR-04、DR-04）：只記類別、處理結果、語言與時間，不存問題內容或任何個資。
CREATE TABLE IF NOT EXISTS question_stats (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  category    TEXT NOT NULL,           -- 主題類別（白名單）
  handling    TEXT NOT NULL,           -- general（可通案回答）/ need_info（需補充資訊）/ referral（須轉人工）
  type        TEXT NOT NULL,           -- 回應類型 answer / concept / guide / system / referral / refusal / degraded
  lang        TEXT NOT NULL DEFAULT 'zh',
  has_context INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_stats_created ON question_stats (created_at);
