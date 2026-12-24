# Triangle English

## Screenshot


## Table of contents

- [Overview](#overview)
  - [Links](#links)
  - [Demo Accounts](#demo-accounts)
- [My process](#my-process)
  - [Built with](#built-with)
  - [Features by Role](#features-by-role)
  - [The following goals](#the-following-goals)
  - [Documentation](#documentation)
  - [Deploy & Demo Notes](#deploy--demo-notes)
  - [Useful resources](#useful-resources)
- [Author](#author)

## Overview
- 在當代的數位化浪潮下，線上課程已經成為現代學習者追求專業知識和技能的重要渠道。PressPlay Academy問卷調查結果發現，線上影音課程是熱門學習媒介前三名，且每週至少投入1至3小時進行線上學習的學習者佔47%，學習時間則是在學校課後、工作結束或假日，而語言學習是各年齡層主要學習的焦點。這個線上英文學習平台主要面向想要在工作後、課後等閒暇時間精進英語能力的學習者，他們有不同的英文學習程度、可投入時間和想要學習的面向。因此平台設計目標是讓使用者能夠快速評估各階段課程內容、根據學習需求規劃個人學習進度。這個介面包括清晰的課程內容和評價概覽，還包括進度追蹤介面，讓學習者能瞭解自己的學習進度和模式。

平台支援三種角色：**學生**、**老師**、**管理員**，涵蓋瀏覽選課、課程上架審核、平台營運管理等完整流程。

### Links

- Solution URL: [repo](https://github.com/rochelwang1205/TRIANGLER)
- Live Site URL: [pages](https://rochelwang1205.github.io/TRIANGLER/)

### Demo Accounts

| 角色 | 帳號 | 密碼 | 登入後導向 |
|------|------|------|-----------|
| 學生 | `demo_user` | `TriangleDemo2026` | `/profile` |
| 老師 | `teacher_sarah` | `TriangleDemo2026` | `/teacher` |
| 管理員 | `admin` | `TriangleDemo2026` | `/admin` |

## My process

專案採 **feature-based 目錄結構**（`features/auth`、`courses`、`cart`、`teacher`、`admin` 等）搭配共用 `components/`、`lib/` 分層，API 層以 `static` / `server` 雙模式運作：本機可用 Docker 啟動 PostgreSQL 與 Express API，GitHub Pages 部署則讀取靜態 `db.json` + localStorage。前端資料流使用 **TanStack React Query** 管理 server state，表單驗證以 **react-hook-form + Zod** 集中定義 schema，並以 **Vitest** 覆蓋核心 utils 與驗證邏輯。

### Built with

**Frontend**
- React 18、Vite 6、React Router 7
- Bootstrap 5、SASS/SCSS（自訂 BEM 元件樣式）
- TanStack React Query、react-hook-form、Zod
- react-icons

**API & Database**
- Express + PostgreSQL（Docker Compose）
- OpenAPI 3.0（Swagger UI）
- 靜態 API 模式（GitHub Pages 部署用）

**Testing & Tooling**
- Vitest、Testing Library
- Playwright（所有頁面與主要流程）、API smoke test
- gh-pages 部署至 GitHub Pages

**Architecture**
- Feature modules（auth / courses / cart / profile / recommend / teacher / admin / settings / notifications）
- RBAC 角色路由守衛（ProtectedRoute）
- Error Boundary 全域錯誤處理
- Git、Node.js

### Features by Role

**學生**
- 首頁、尋找課程（篩選/排序）、課程詳情、推薦測驗
- 購物車、優惠碼、結帳、個人帳戶（學習成就、我的課程、收藏、訂單）
- 課程學習頁 `/learn/:courseId`：單元影片、學習進度、課程評價、討論區

**老師**
- 老師中心 `/teacher`：帳戶資料、課程管理列表
- 建立/編輯課程（封面、預覽影片、章節影片）、提交審核、查看學生名單與進度
- 查看課程評價、在討論區回覆學生留言

**管理員**
- 管理後台 `/admin`：近 30 天 KPI、平台管理入口、近期訂單
- 課程審核（核准/退回、上架時間、分類標籤、預覽）、訂單管理、優惠碼管理、用戶管理、廣告管理（顯示於首頁）
- 支付系統管理、編輯標籤、編輯平台通知（草稿/發布）

**共用**
- 註冊（含生日）、快速登入（示範流程，未串接 Google / Facebook / Apple）
- 忘記密碼：重設信連結單次使用、30 分鐘有效（示範站直接顯示信件內容）
- 設定頁（姓名、Email、生日、密碼）
- 通知中心（未讀 badge、全部標為已讀）

### The following goals

- ✅ 2026/12/24 自動化測試、資安檢查與技術文件
- ✅ 2026/12/24 學習時數紀錄、優惠碼、訂單明細
- ✅ 2026/12/24 安全登入：HttpOnly cookie、登入紀錄可撤銷、密碼錯誤次數限制
- ✅ 2026/12/24 PostgreSQL 資料庫（Docker）：取代 json-server
- ✅ 2026/12/22 登入註冊：快速登入示範、密碼重設信、生日欄位（1B）
- ✅ 2026/12/22 管理員端：支付系統、標籤、平台通知、上架時間與標籤、首頁廣告（2B-3）
- ✅ 2026/12/22 老師端：上傳封面與章節影片、回覆留言、查看課程評價（2C-3、2C-4）
- ✅ 2026/12/22 學生端：單元影片學習頁、課程評價、討論區（2A-7-1）
- ✅ 2026/08/01 多角色 RBAC（student / teacher / admin）+ ProtectedRoute + 角色導向登入
- ✅ 2026/08/01 老師端：課程建立/編輯/提交審核、學生名單（2C wireframe）
- ✅ 2026/08/01 管理員端：KPI、課程審核、訂單/用戶/廣告管理（2B wireframe）
- ✅ 2026/08/01 共用功能：設定頁、通知系統、AccountHeader 元件
- ✅ 2026/08/01 Bootstrap 4 → 5 遷移、Vitest 單元測試、Error Boundary
- ✅ 2026/08/01 Feature 目錄重構、React Query 整合、表單驗證
- ✅ 2026/08/01 Explore 進階篩選串接、GitHub Pages base path 對齊
- ✅ 2026/07/30 收藏 API、結帳訂單、課程詳情獨立資料、Swagger 補齊
- ✅ 2026/07/17 CRA → Vite 遷移、靜態/伺服器雙模式 API
- 🖋️ 2025/01/18 layout — navbar、footer、login modal（4hrs）
- 🔥 2024/12/28 本機 client + server 測試、BrowserRouter（3.5hrs）
- ⛓️ 2024/12/25 環境建置 — Swagger mock API
- 🎈 2024/11/29 專案環境初始化

### Documentation

- [系統架構](docs/architecture.md)：兩種執行方式、結帳流程、主要決定與取捨
- [資料庫設計](docs/database.md)：資料表與關聯圖
- [資安設計](docs/security.md)：防護方式與已知限制
- API 文件：啟動 API 後開啟 http://localhost:3001/docs

### Deploy & Demo Notes

GitHub Pages 使用 **static 模式**，不需額外後端或資料庫即可 demo 三角色完整流程。

合併到 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會自動跑測試、建置並部署到 `gh-pages`。需要手動部署時：

```bash
npm run deploy   # build + 同步 db.json + 部署至 gh-pages
```

### Database (Docker)

需要先安裝 [Docker Desktop](https://www.docker.com/products/docker-desktop/)。

```bash
npm install
npm run db:up     # 啟動 PostgreSQL 與 Adminer
npm run dev:all   # 啟動前端與 API，第一次會自動建表並寫入示範資料
```

| 服務 | 網址 |
|------|------|
| 網站 | http://localhost:3000/TRIANGLER/ |
| API 文件（Swagger） | http://localhost:3001/docs |
| 資料庫管理（Adminer） | http://localhost:8080 |

Adminer 登入：系統選 PostgreSQL，伺服器 `db`，帳號 `triangle`，密碼 `triangle_dev`，資料庫 `triangle`。

- `npm run db:reset`：刪除所有資料，重建資料表與示範資料；更新程式後如果出現「資料表結構已經更新」，也執行這個指令
- `npm run db:down`：停止容器，資料會保留
- `docker compose up -d --build`：連同 API 一起在 Docker 執行，再用 `npm run dev:server` 啟動前端


### Tests

| 指令 | 內容 | 執行前 |
|------|------|--------|
| `npm test` | 共用規則、表單驗證與元件 | |
| `npm run test:e2e` | 靜態版：所有頁面與主要流程，桌機與手機 | `npm run build` |
| `npm run test:e2e:server` | 資料庫版：同一套測試 | `npm run db:up` |
| `npm run test:api` | API 與登入安全；會故意輸入錯誤密碼，之後 15 分鐘無法登入 | `npm run db:up`、`npm run server` |

第一次執行瀏覽器測試前，先執行 `npx playwright install chromium`。每個 PR 都會自動執行全部測試，通過後才會部署。

### Tests

| 指令 | 內容 | 執行前 |
|------|------|--------|
| `npm test` | 共用規則、表單驗證與元件 | |
| `npm run test:e2e` | 靜態版：所有頁面與主要流程，桌機與手機 | `npm run build` |
| `npm run test:e2e:server` | 資料庫版：同一套測試 | `npm run db:up` |
| `npm run test:api` | API 與登入安全；會故意輸入錯誤密碼，之後 15 分鐘無法登入 | `npm run db:up`、`npm run server` |

第一次執行瀏覽器測試前，先執行 `npx playwright install chromium`。每個 PR 都會自動執行全部測試，通過後才會部署。

### Course videos

- static 模式：老師上傳的影片存在瀏覽器的 IndexedDB，只有同一台裝置看得到
- server 模式：影片存在 `server/uploads/`（不進版控）；API 在 Docker 執行時存在 `uploads` volume

### Images

原始素材放在 `src/assets/material`，網站使用的是 `src/assets/optimized` 內的 WebP。新增或更換素材後執行 `npm run images` 重新產生。

### Useful resources
好用的資源：


## Author
- Website - [Rochel Wang](https://github.com/rochelwang1205)
- Frontend Mentor - [@Rochel Wang](https://www.frontendmentor.io/profile/rochelwang1205)
- Twitter - [@RochelWang4](https://twitter.com/RochelWang4)

## run up in local commend
- client (static API mode)
`npm run dev`
- client + API（需先執行 `npm run db:up`）
`npm run dev:all`
- API only
`npm run server`
- deploy GitHub Pages
`npm run deploy`
