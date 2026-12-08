# 設定教學：Supabase、Google 登入、Gemini 收據辨識

不做這些設定，App 也能當「單純的記帳工具」用（資料只存在瀏覽器）。
要用 **登入、旅程、照片同步、AI 讀收據**，照下面步驟做一次，大約 20 分鐘。

---

## 1. 建立 Supabase 專案（約 3 分鐘）

1. 到 <https://supabase.com> 註冊／登入 → **New project**。
2. 名稱隨意（例如 `travel-tool`），區域選 **Northeast Asia (Tokyo)**，設定資料庫密碼（自己記好）。
3. 建好後，到 **Project Settings → API**，複製：
   - **Project URL**
   - **anon / publishable key**（這把可以放在網頁裡，安全靠下一步的權限規則）
4. 在專案根目錄建立 `.env.local`（複製 `.env.example` 改名），填入上面兩個值。

## 2. 建立資料表（約 1 分鐘）

1. Supabase 後台左側 **SQL Editor → New query**。
2. 把 [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) 整份貼上 → **Run**。
3. 這會建立旅程、花費、回憶、分類四張表，和私人照片空間 `photos`，並設定「每個人只能讀寫自己的資料」。

## 3. 開啟 Google 登入（約 10 分鐘）

**3-1. Google Cloud 端**

1. 到 <https://console.cloud.google.com> → 建立一個專案。
2. **APIs & Services → OAuth consent screen**：User type 選 External，填 App 名稱和你的 email，存檔。
   自己用的話維持「Testing」狀態，並把自己的 Google 帳號加到 **Test users**。
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**：
   - Application type：**Web application**
   - Authorized redirect URIs：填 Supabase 給你的網址（下一步會看到，格式是 `https://<專案代碼>.supabase.co/auth/v1/callback`）
4. 建好後複製 **Client ID** 和 **Client secret**。

**3-2. Supabase 端**

1. **Authentication → Sign In / Providers → Google**：開啟，貼上 Client ID、Client secret，存檔。
   （這個畫面也會顯示上面要填的 Callback URL）
2. **Authentication → URL Configuration**：
   - **Site URL**：正式網址，例如 `https://<你的帳號>.github.io/travel-tool/`
   - **Redirect URLs** 加入：
     - `http://localhost:5180/`（本機開發）
     - `https://<你的帳號>.github.io/travel-tool/`（正式網址）

## 4. Gemini 讀收據（約 5 分鐘）

1. 到 <https://aistudio.google.com/apikey> 建立 API key（免費版即可）。
2. 安裝 Supabase CLI 並登入（macOS）：
   ```bash
   brew install supabase/tap/supabase
   supabase login
   supabase link --project-ref <專案代碼>
   ```
3. 把金鑰存成 Supabase 的秘密設定（**不要**放進 `.env.local` 或程式碼）：
   ```bash
   supabase secrets set GEMINI_API_KEY=<你的金鑰>
   ```
4. 部署辨識函式：
   ```bash
   supabase functions deploy read-receipt
   ```
5. 預設依序嘗試 `gemini-3.5-flash`、`gemini-3.5-flash-lite`、`gemini-flash-latest`（舊模型被 Google 汰換時會自動換下一個）。想指定模型可以設：
   ```bash
   supabase secrets set GEMINI_MODEL=<模型名稱>
   ```

> 免費版有每分鐘／每天的次數上限，自己旅行用足夠；
> 免費版的輸入內容可能被 Google 用來改進產品，介意的話可改用付費版。

## 5. 本機執行

```bash
npm install
npm run dev -- --port 5180
```

## 6. 放上 GitHub Pages

1. 把專案 push 到 GitHub 的 `travel-tool` repo（舊版的程式碼會留在 git 歷史裡）。
2. repo **Settings → Pages → Source** 選 **GitHub Actions**。
3. repo **Settings → Secrets and variables → Actions → Variables** 新增：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. push 到 `main` 就會自動部署。手機打開網址後，Safari「分享 → 加入主畫面」即可像 App 一樣使用。

> GPS 定位與相機只在 HTTPS（GitHub Pages）或 localhost 下可用。
