# 資料庫設計

PostgreSQL 17，共 32 張資料表。結構在 [`server/db/schema.sql`](../server/db/schema.sql)，示範資料來自 `server/db.json`，由 [`server/db/seed.js`](../server/db/seed.js) 寫入。

## 關聯圖

```mermaid
erDiagram
  users ||--o{ sessions : "登入狀態"
  users ||--o{ password_resets : "重設密碼"
  users ||--o{ courses : "老師開課"
  users ||--o{ enrollments : "我的課程"
  courses ||--o{ enrollments : ""
  enrollments ||--o{ lesson_completions : "完成章節"
  users ||--o{ study_logs : "學習時間"
  courses ||--o{ study_logs : ""
  users ||--o{ favorites : "收藏"
  courses ||--o{ favorites : ""
  users |o--o{ cart_items : "購物車"
  courses ||--o{ cart_items : ""
  users ||--o{ orders : "訂單"
  coupons |o--o{ orders : "優惠碼"
  orders ||--|{ order_items : "訂單明細"
  courses ||--o{ order_items : ""
  courses ||--o| course_details : "課程介紹"
  courses ||--o{ course_units : "單元"
  courses ||--o{ course_tags : ""
  tags ||--o{ course_tags : "標籤"
  courses ||--o{ testimonials : "示範好評"
  users ||--o{ reviews : "評價"
  courses ||--o{ reviews : ""
  users ||--o{ discussions : "提問"
  courses ||--o{ discussions : ""
  discussions ||--o{ discussion_replies : "回覆"
  users ||--o{ discussion_replies : ""
  users ||--o{ notifications : "通知"
  faq_categories ||--o{ faq_items : "問答"
```

沒有關聯的資料表：`payment_methods`、`announcements`、`ads`、`inquiries`、`emails`、`platform_stats`、`quiz_questions`、`themes`、`popular_searches`。

## 設計重點

- **密碼**以 scrypt 雜湊儲存在 `users.password_hash`。快速登入的示範帳號沒有密碼。
- **登入**以 HttpOnly、SameSite=Strict 的 cookie 記錄，`sessions` 只存 token 的 SHA-256 雜湊，7 天有效。改密碼會登出其他裝置。
- **訂單**保留下單當時的課程名稱、價格與付款方式，之後修改課程不影響舊訂單。一次結帳一筆訂單，每門課是一列 `order_items`。
- **優惠碼**可以是折扣百分比或折抵金額，並設定最低消費與到期日。每位會員限用一次，以 `orders.coupon_code` 判斷，退款後可以再次使用。金額由伺服器在結帳時重新計算。
- **學習成就**不另外儲存，由 `study_logs`（每天每門課的秒數）與課程進度計算。學習頁顯示在畫面上時，每 30 秒記錄一次。
- **購物車**屬於會員或訪客（各瀏覽器有自己的 `guest_id`），只存課程編號，名稱與價格以課程目前的資料為準。
- **課程單元**的 `is_template` 區分示範大綱與老師建立的章節，後者優先顯示。
- **評價**限制每人每課一則（`UNIQUE (course_id, user_id)`）。`testimonials` 是沒有對應會員的示範好評。
- **信件**沒有真的寄出，重設密碼信存在 `emails`，可以在 Adminer 查看。

## API 如何存取資料

評價、審核、討論區等規則放在 `src/lib/api/services`，GitHub Pages 的靜態版與 API 共用。`server/db/store.js` 把每個請求包成一筆交易：讀進需要的資料、執行規則、只寫回有變動的資料，任何一步失敗就全部還原。

寫入請求會依序執行，並且會整批讀取用到的資料表。這個做法適合示範規模的資料量，資料很多時要改成針對單筆資料的查詢。

## 修改資料表

1. 修改 `server/db/schema.sql`，以及 `server/db/collections.js` 內對應的欄位
2. 執行 `npm run db:reset` 重建（會刪除現有資料）
