# 旅帳 Travel Tool

旅遊記帳網頁 App（可加到手機主畫面）。

- **不用登入**：單純記帳。分類（可自訂）、付款方式、幣別、備註；圓餅圖看花費，期間可選本月／上月／本週／上週／自訂。
- **Google 登入後**：建立旅程，記錄在哪裡（自動 GPS）花了多少；回憶時間軸（一張照片＋文字）；資料同步到雲端，沒登入時記的帳也會一起上傳。
- **拍發票記帳**：台灣電子發票掃 QR code 直接帶入金額日期；其他收據（含國外）登入後由 Gemini 辨識。
- 介面：中文／日本語／English。

設定步驟見 [docs/SETUP.md](docs/SETUP.md)。

## 架構

| 部分 | 位置 |
|---|---|
| 本機資料庫（IndexedDB / Dexie） | `src/data/db.ts` |
| 同步到 Supabase | `src/data/sync.ts` |
| 資料表與權限 | `supabase/migrations/0001_init.sql` |
| 收據 AI 辨識（Edge Function） | `supabase/functions/read-receipt/` |
| 電子發票 QR 解析 | `src/lib/invoice.ts` |
| 三語字典 | `src/i18n.tsx` |
| 視覺風格（顏色、字型） | `src/styles.css` 的 `@theme` |

資料一律先存本機，所以出國沒網路也能記帳，有網路時自動同步。
