# 系統架構

Triangle 是線上英文課程平台，有學生、老師、管理員三種角色。同一套前端可以用兩種方式執行：

| | 靜態版 | 資料庫版 |
|---|---|---|
| 用途 | [線上示範](https://rochelwang1205.github.io/TRIANGLER/)，不需要伺服器 | 本機執行的完整前後端 |
| 資料 | `public/data/db.json`，變更存在瀏覽器的 localStorage | PostgreSQL |
| 登入 | 只在瀏覽器內模擬 | 伺服器驗證，HttpOnly cookie |
| 啟動 | `npm run dev` | `npm run db:up`、`npm run dev:all` |

## 整體結構

```mermaid
flowchart LR
  subgraph Browser["瀏覽器"]
    UI["React 頁面"] --> Query["React Query"] --> Api["api.js"]
    Api -->|靜態版| Static["staticApi.js"]
    Api -->|資料庫版| Client["serverApi.js"]
    Static --> Storage[("localStorage")]
  end
  subgraph Server["Express"]
    Routes["server.js"] --> Store["db/store.js"]
  end
  Client -->|HTTP /api| Routes
  Store --> DB[("PostgreSQL")]
  Services["services：共用規則"]
  Static --> Services
  Routes --> Services
```

`src/lib/api/services` 是整個專案的核心：定價、優惠碼、審核、學習進度等規則只寫一次，兩個版本共用。這些函式不處理 HTTP、瀏覽器或 SQL，只透過 `store` 讀寫資料，因此可以直接用記憶體資料做單元測試。

## 一次結帳的流程（資料庫版）

```mermaid
sequenceDiagram
  participant P as 付款頁
  participant E as Express
  participant S as services/orders
  participant D as PostgreSQL
  P->>E: POST /api/purchase（付款方式、優惠碼）
  E->>D: 開始交易，讀取登入狀態與需要的資料
  E->>S: createOrder
  S->>S: 檢查課程、優惠碼、付款方式並計算金額
  S-->>E: 訂單
  E->>D: 寫入訂單、明細與我的課程，清空購物車
  E->>D: 完成交易
  E-->>P: 201 訂單
```

前端只送出選擇，不送金額。任何一步失敗，整筆交易都會還原。

## 目錄

| 位置 | 內容 |
|------|------|
| `src/features/*` | 依功能分類的頁面、元件與 React Query hooks |
| `src/components` | 跨功能共用的元件 |
| `src/lib/api/services` | 兩個版本共用的規則與單元測試 |
| `src/lib/api/staticApi.js`、`serverApi.js` | 兩個版本的 API，提供相同的方法 |
| `server/server.js` | API 路由 |
| `server/session.js` | 登入 cookie |
| `server/db` | 資料表結構、示範資料、讀寫資料庫 |
| `server/swagger.yaml` | API 文件，啟動後在 `/docs` 查看 |
| `e2e` | 瀏覽器測試 |

## 主要決定

| 決定 | 原因 | 代價 |
|------|------|------|
| 保留靜態版 | 看作品的人不需要安裝或等待伺服器啟動 | 每個 API 方法要有兩種實作；規則放在 services 以避免重複 |
| 直接使用 SQL，不用 ORM | 資料表與限制條件清楚可讀，套件較少 | 欄位對應要自己寫在 `collections.js` |
| 讀取整張資料表後在程式內處理 | 規則可以同時用在瀏覽器與伺服器 | 只適合示範規模；資料變多時要改成針對單筆資料的查詢 |
| 寫入請求依序執行 | 避免同時搶用編號或重複使用優惠碼 | 同一時間只能處理一個寫入 |
| 登入用資料庫的 session，不用 JWT | 登出與改密碼可以立即生效 | 每個請求多一次查詢 |
| 付款、寄信、快速登入只模擬 | 作品集不需要付費服務或正式帳號 | 不能直接用於營運 |

## 測試與部署

| 層級 | 工具 | 檢查 |
|------|------|------|
| 規則與元件 | Vitest | 金額、權限、狀態轉換、表單 |
| API | `scripts/test-api.js` | 實際的資料庫與登入、每個端點的權限 |
| 畫面 | Playwright | 所有頁面與主要流程；桌機、手機；兩個版本 |

每個 PR 都會在 GitHub Actions 執行全部測試，資料庫版在 Docker 內啟動。合併到 `main` 後，測試通過才會部署到 GitHub Pages。

## 相關文件

- [資料庫設計](database.md)
- [資安設計](security.md)
