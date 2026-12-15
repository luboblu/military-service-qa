# 信義役點通（Cloudflare 免費方案）

役男出境、出境就學、體檢、入營等兵役流程的 RAG 問答網站，並提供 MCP 端點給 Claude 等 AI 客戶端查詢。

**Demo：** https://military-service-qa.military-service-qa.workers.dev
（管理頁：https://military-service-qa.military-service-qa.workers.dev/admin ，需管理密碼）

> Demo 版本，回答由 AI 產生，僅供參考；觀念卡與導覽內容尚待兵役課審核。

## 臺北市 12 區公所兵役資料

網頁問答、`/api/search` 與 `/mcp` 共用區公所資料。原有中央與市府知識庫維持混合搜尋，區公所資料另以 BM25 查詢，一般流程會合併候選段落再交由問答模型重排。可直接問「內湖區役男短期出境要準備哪些文件？」或「中山區兵役課出境分機？」。

- `search_military_service` 傳入 `{"district":"內湖區","query":"短期出境","top_k":3}` 限定行政區。查附件可以加 `"kind":"手冊與附件"`。一般全市或中央問題可省略 district。
- `get_contacts` 傳入 `{"keyword":"大安區出境"}` 查總機、地址及業務分機。`get_document` 依結果 id 讀取段落，`list_sources` 列出來源及段落數。
- `sources/districts.json` 整理兵役課職掌及[民政局名錄](https://ca.gov.taipei/News_Content.aspx?n=F7C41990071743BC&s=427BB544162F94D8&sms=865FB21C5D480703)。大同區職掌 PDF 更新時需人工核對摘要與 SHA-256。
- `sources/office-pages.json` 保存官網兵役專區、常見問答、申辦頁、公告、外部入口及附件。相同內文以 SHA-256 共用，保留各區各自的標題與網址。臺北新訊依發布機關歸區。歷史公告供按年查詢，非現行申辦依據。外部服務只記錄連結，沒有填表或讀取登入後資料。
- 在 app 下執行 `node scripts/districts.mjs` 和 `node scripts/crawl-offices.mjs`，加 `--dry` 可只檢查。需要 Node 22、pdftotext 及 unzip。再執行 `npm run build:kb && npm run typecheck && npm test`。不完整的擷取會保留原快照。每週更新時沿用雜湊相同的 OCR 文字，新掃描件暫以連結收錄並在 Actions 提醒。人工核對後可將 UTF-8 辨識稿存成 `<檔案SHA256>.pdf.txt`，指定 `OFFICE_OCR` 目錄再執行。所有掃描轉錄均應核對原檔。
- 僅涵蓋爬取時可公開讀取且能由網站導覽、專區、索引或已知列表找到的資料。無法保證涵蓋下架、未連結或只出現在圖像中的資訊。

## 架構

```
Cloudflare Worker（military-service-qa）
 ├─ /            聊天網頁（Static Assets）
 ├─ /api/chat    檢索 → Workers AI 生成回答（附出處）；AI 失敗時退回列出原文段落
 ├─ /api/search  直接搜尋知識庫
 └─ /mcp         MCP Streamable HTTP（無狀態、唯讀），4 個工具：
                 search_military_service / get_document / list_sources / get_contacts
```

- 檢索：混合搜尋。BM25（中文字元 bigram + 口語同義詞展開，當兵→入營、出國→出境…）抓精確用詞，
  OpenAI `text-embedding-3-small`（512 維）抓語意，兩者用 reciprocal rank fusion 合併。
  段落向量在知識庫重建後的第一次查詢時計算，存進 KV（`EMB`），之後直接讀取；沒有 OpenAI 金鑰時只用 BM25。
  各區的職掌與公告另外查詢本地索引，保留官方來源。
- 聊天（`/api/chat`）另外有三道工序（參考北大 AIA，程式在 `src/retrieve.ts`）：
  - **快速查詢**：首次中文提問若未選情境、未含個資，且符合已知問句或單一主題詞彙，優先用本機 BM25 搜尋及標題篩選。通過證據檢查才直接串流生成，回傳 `retrieval.direct=true`。其他問題走以下完整流程。
  1. **查詢改寫 + HyDE**：一次 LLM 呼叫把問題（任何語言、口語）改寫成 2–3 句繁中公文用語，並寫一段假設答案；
  2. **混合搜尋**：每句改寫各跑 BM25 與 embedding，假設答案也跑 embedding，全部用 RRF 合併取前 15 段；
  3. **LLM 重新排序**：從 15 段挑出最能回答問題的 6 段（特別區分第一次出境／再出境、國外／大陸、短期出境／出境就學）。
  輔助步驟用 `OPENAI_FAST_MODEL`（預設 `gpt-6-luna`），回答用 `OPENAI_MODEL`。任一步失敗就略過，退回較簡單的做法。
  `retrieval.ms.firstDelta` 記錄從開始處理到第一段回答的毫秒數，`answer` 記錄生成階段完整耗時。串流模型首段等待每次最多 8 秒，Workers AI 每次最多等待 8.5 秒，串流生成階段啟動後 22 秒停止等待 Workers AI 備援。已開始輸出而中斷時會提示重試。
  回應裡的 `retrieval` 欄位列出改寫後的查詢、是否有重新排序、各步驟耗時，方便除錯。
- 知識庫：`sources/` 經 `npm run build:kb` 切成段落，打包進 Worker（`src/kb.json`）。
- LLM：主要用 OpenAI（`OPENAI_MODEL`，預設 `gpt-6.1-terra`；金鑰存在 Cloudflare secret `OPENAI_API_KEY`）。
  外語問題先用中文回答，再另外翻譯成提問的語言（同時回傳中文原文）；直接要求外語作答時，模型容易被中文資料拉回中文。
  主模型在第一段文字前失敗，會改試不同的快速模型並保留串流。身分驗證或限流錯誤直接切換供應商。前置分析或重排逾時則略過該步驟。
  OpenAI 不可用或沒設金鑰時，改用 Workers AI `@cf/zai-org/glm-4.7-flash`，再不行用 `llama-3.3-70b`；全部失敗時列出原文段落並提供轉介窗口。
- 多語言：用什麼語言問就用什麼語言答（英文、越南文等）。外語問題會先由 LLM 轉成中文關鍵字再檢索，
  回答附中文機關／文件名稱，並註明「譯文由 AI 產生，以中文官方資料為準」（對應系統分析 FR-10、AC-10）。
  網頁介面提供中文／English／Tiếng Việt 切換，每則回答標示「由 AI 產生」及模型名稱（FR-16）。

## 對話流程與防護（照北大 AIA 的做法移植）

每個問題依序經過：

1. **個資遮蔽**（`src/guard.ts`，FR-11／NFR-02）：身分證、居留證、護照、手機、Email、長串數字先遮蔽再送出，並在回答前提醒使用者。
2. **規則式防護**：明顯的 prompt injection（「忽略之前的指示」）與明顯無關主題（天氣、美食、股票、寫程式、政治）直接婉拒，不呼叫 AI。
3. **SYSTEM FAQ**（`src/system_content.json`）：問系統本身（能問什麼、資料來源、正確性、隱私、語言、找真人、更新、你是誰）回固定的審核過答案，不由 AI 生成。
4. **前置分析器**（`analyze()`，一次 gpt-6-luna 呼叫，等同 AIA 的 resolver＋scope guardrail＋injection 檢查＋查詢改寫/HyDE 合併分類器）：
   追問改寫成完整問題（「那大陸呢？」）、判斷意圖（兵役／SYSTEM／寒暄／範圍外）、偵測 injection、產生搜尋句與假設答案。
5. **檢索**：混合搜尋 + LLM 重新排序（見上）。
6. **證據門檻**（AIA `check_evidence_sufficiency`）：檢索段落與問題關鍵詞交集不足時不讓 AI 回答，改提供轉介窗口。
7. **回答**：串流輸出（`POST /api/chat/stream`，SSE：`meta` → `delta`… → `done`）；外語先中文作答再串流翻譯。
   `POST /api/chat` 保留一次回傳完整 JSON 的版本，方便測試與串接。

其他：

- **限流**：`/api/chat*` 與 `/mcp` 每個 IP 每 60 秒最多 15 次（同 AIA），用每個 IP 一個 Durable Object 精確計數，超過回 429 與 `retry-after`。
- **安全標頭**：`public/_headers` 設定嚴格 CSP（不允許 inline script/style，所以前端拆成 `app.js`、`app.css`）、HSTS、`X-Frame-Options: DENY` 等。
- 回應的 `type` 欄位：`answer`／`system`／`refusal`／`referral`／`degraded`；`pii` 列出被遮蔽的個資類型。

## 對話接續與隱私

伺服器不保存對話（DEC-15）。對話紀錄只存在使用者瀏覽器分頁的 sessionStorage（DEC-18），每次提問時把最近 6 則一起送出，
所以追問（例如系統問「你是一般役男還是僑民役男？」，使用者回「我是役男」）會由前置分析器結合前文改寫成完整問題。
重新整理頁面仍保留；關閉分頁或按「開新對話」即清除。

## 情境、觀念澄清、申辦導覽、問答摘要

- **FR-01／AC-01 情境分類**：頁面上方「你的情況（選填）」用下拉選單選身分（一般役男／出境就學國外／大陸地區／僑民役男／家屬）、
  所在地（國內／國外）、辦理階段。只有選項、不收文字與個資；存在分頁的 sessionStorage，隨問題送出。伺服器只接受白名單選項
  （`src/content.ts`），把它交給前置分析器（補足問題沒講的條件）與回答模型。沒選且答案因情境而異時，回答會分情況列出並請使用者選擇。
- **FR-03／AC-03 基礎觀念澄清**：`sources/concepts.json` 7 張卡（除戶與國籍 3、雙重國籍與僑民資格 3、僑民資格申請方式 1），
  每張有「常見誤解／正確觀念／應洽機關／官方出處」。從「常見誤解澄清」選單點選時直接顯示固定內容（外語只做翻譯）；
  自由提問時卡片也會被搜尋到，回答模型會用三段格式回答。
- **FR-04／AC-04 申辦路徑導覽**：`sources/guides.json`，第 1 階段做僑民役男 2 條路徑：役齡返國後申請出境（4 步驟）、
  兵籍調查與僑民身分列管。每步列辦理地點、時間、應備文件、說明，附官方入口與出處。
- **FR-17／AC-41 問答摘要**：頁首「問答摘要」在瀏覽器把本次問答（含情境、來源、免責說明）整理成文字，可複製、下載 .txt、列印；
  伺服器不參與、不保存。
- 卡片與導覽目前標記 `reviewed: false`，上線前要請兵役課逐條確認（尤其是僑民役男兵籍調查的其他應備資料）。
- `GET /api/content` 回傳選單（情境選項、卡片與導覽標題）。

## 錯誤回報（FR-12、DR-03、AC-12）

- 每則回答下方有 👍／👎。👎 可勾選原因（資訊錯誤、過時、答非所問、太籠統、出處有誤、翻譯有誤、其他）並補充說明。
- 只保存使用者主動送出的那一題問題與回答（個資先遮蔽），存在 D1 `military-qa-feedback`。
- 兵役課同仁在 `/admin` 用管理密碼登入，可篩選、標記「處理中／已處理／不處理」並寫處理說明。
- 已處理或不處理滿 1 年的回報，每天凌晨 3 點（臺灣時間）由排程自動刪除。
- 管理密碼設定（只存在 Cloudflare，自己執行）：`npx wrangler secret put ADMIN_TOKEN`（至少 8 個字元）。

## 評估（`eval/`）

- `eval/questions.json`：41 題（含觀念澄清、僑民導覽、情境、選單各類），格式參考 AIA 的 `test_questions`（`question`、`category`、`ground_truth`），
  另加 `expected_type`、`expected_source`、`must_include`、`expected_faq`、`history`（追問）、`context`（情境）、`concept`／`guide`（選單）。
- 執行：`node scripts/eval.mjs`（預設測正式網址；可傳本機網址；`--only E001,E004` 只跑部分）。
  會控制在每分鐘 15 次以內，輸出通過率、來源命中率、關鍵事實命中率、延遲中位數與 P90，詳細結果存成 `eval/results-*.json`。
- 改知識庫、提示詞或模型後都要重跑一次，確認沒有退步。

## 資料來源（`sources/`）

| 資料夾 | 內容 |
|---|---|
| `emails/` | 信義區公所兵役課承辦人回信 3 封（已去識別化：役男姓名、寄件人個資已移除） |
| `email-attachments/` | 信件附件與《役男出境簡介》手冊原檔（不放進 repo；轉錄文字在 `text/`） |
| `text/` | 附件轉文字；掃描檔（手冊 37 頁、僑居加簽、臺商條款、投審會函）為人工轉錄 |
| `web/docms-*` | 臺北市政府兵役局網站 17 個役男相關分類（2026-12-08 抓取） |
| `web/ocac-*` | 僑務委員會「役政用華僑身分證明書專區」：最新消息、申請須知、答客問 4 類、主管機關、僑民役男申請出境流程圖（2026-12-08 抓取） |
| `web/imm-*` | 內政部移民署「赴國外(大陸地區)就學／僑民役男」申辦須知與常見問題 5 頁 |
| `web/law-*` | 全國法規資料庫：歸化我國國籍者及歸國僑民服役辦法全文、國籍法第 12 條 |
| `concepts.json`、`guides.json` | 觀念澄清卡與申辦導覽（只摘錄上列官方文字並附出處） |

未收錄：內政部役政署網站（該站封鎖自動化抓取，見下方「待辦」）。

## 本機開發

```bash
cd app
npm install
npm run build:kb
npx wrangler dev -c wrangler.local.jsonc   # 不連 Workers AI，只測檢索、網頁、MCP
```

## 部署

```bash
cd app
npx wrangler login
npx wrangler secret put OPENAI_API_KEY   # 貼上 OpenAI 金鑰（只存在 Cloudflare，不進程式碼）
npm run deploy
```

部署後：
- 網站：`https://military-service-qa.<你的子網域>.workers.dev`
- MCP：`https://military-service-qa.<你的子網域>.workers.dev/mcp`
  （Claude Desktop／Claude Code 可用「新增自訂連接器」或 `claude mcp add --transport http military https://…/mcp`）

## 待辦

1. **定期更新**：把兵役局爬蟲改寫成 Cron Worker，每天抓「最新消息」並寫入 D1，取代打包的靜態 kb.json。
2. **內政部役政署資料**：該站擋程式抓取，請改用政府開放資料平台（data.gov.tw）上的資料集，或向役政署申請授權；不要用偽裝瀏覽器的方式繞過。

## 定期更新

每週一 03:00（臺灣時間）GitHub Actions 會執行 `.github/workflows/update-kb.yml`：用 `app/scripts/crawl.mjs` 重新抓取兵役局、僑委會、移民署、全國法規資料庫的頁面，官方資料有變動才提交到 repo 並重新部署。抓取失敗或內容異常變短的頁面會保留舊內容；全部抓不到時排程會標示失敗並寄信通知。也可以在 Actions 頁面手動執行。

需要的 GitHub Secrets：`CLOUDFLARE_API_TOKEN`（Cloudflare「Edit Cloudflare Workers」範本建立）、`CLOUDFLARE_ACCOUNT_ID`。

## 作者與著作權

本專案由 **盧信廷（Lu Bob，GitHub [@luboblu](https://github.com/luboblu)）** 設計與開發。

© 2026 盧信廷 Lu Bob. All rights reserved.

本專案之程式碼、系統設計、文件，以及知識庫的整理、編排與觀念卡、申辦導覽等內容，著作權及其他智慧財產權均屬作者所有，受中華民國著作權法及相關法律保護。未經作者書面同意，不得重製、改作、散布、公開傳輸或作商業使用。詳見 [LICENSE](LICENSE)。

引用之官方資料（臺北市政府兵役局、內政部、內政部移民署、僑務委員會、全國法規資料庫等）之權利屬原機關所有，依各機關規定使用；法令條文依著作權法第 9 條不屬著作權保護標的。
