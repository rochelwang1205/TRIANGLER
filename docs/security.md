# 資安設計

適用於資料庫版。靜態版的資料只在使用者自己的瀏覽器，登入是模擬的，沒有需要保護的伺服器資料。

## 防護

| 風險 | 做法 | 位置 |
|------|------|------|
| 密碼外洩 | scrypt 雜湊，每個密碼有自己的 salt | `server/db/password.js` |
| 登入憑證被程式讀取 | HttpOnly cookie；資料庫只存 token 的雜湊 | `server/session.js` |
| 從其他網站冒用登入（CSRF） | `SameSite=Strict`，沒有開放跨網域請求 | `server/session.js` |
| 猜密碼 | 15 分鐘內失敗 10 次就暫停 | `server/server.js` |
| 查詢帳號是否存在 | 登入錯誤與忘記密碼使用固定訊息，登入時間也相同 | `services/auth.js` |
| 遺失裝置 | 改密碼登出其他裝置，重設密碼登出所有裝置 | `server/session.js` |
| 越權存取 | 每個操作都在伺服器檢查登入、角色與資料擁有者 | `services/*` |
| 竄改金額 | 金額在伺服器重新計算 | `services/orders.js` |
| SQL injection | 所有值都用參數傳入 | `server/db/collections.js` |
| XSS | React 預設跳脫文字；圖片、影片與連結限制格式；線上版加上 Content-Security-Policy | `services/*`、`vite.config.js` |
| 惡意上傳 | 只有老師可以上傳，檢查檔案內容，檔名由伺服器產生，最大 200 MB | `server/server.js` |
| 錯誤訊息洩漏內部資訊 | 對外只顯示一般訊息，細節寫在伺服器紀錄 | `server/server.js` |

`npm run test:api` 會依 Swagger 文件逐一確認：需要登入的端點對訪客回 401，老師與管理員的端點對學生回 403。新增端點但沒有寫進文件時測試會失敗。

## 已知限制

正式營運前需要處理：

- 註冊時會顯示帳號已存在，仍可用來查詢帳號；需要改用 Email 驗證。
- 次數限制存在記憶體，重新啟動會歸零，多台伺服器之間也不共用。
- 資料庫使用開發用的預設密碼，只開放本機連線。正式環境要更換密碼並使用權限較小的帳號。
- 沒有限制每位老師的上傳總量，上傳的影片知道網址就能觀看。
- 密碼只要求 6 個字元，沒有兩步驟驗證。
- 必須使用 HTTPS；`APP_URL` 設為 `https://` 開頭時，cookie 只會透過加密連線傳送。

## 更新套件

執行 `npm audit` 檢查弱點，更新後執行全部測試。
