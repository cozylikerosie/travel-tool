// Supabase Edge Function：把收據照片交給 Gemini，讀出金額、幣別、日期、店名。
// Gemini 金鑰存在 Supabase 的 Secrets（GEMINI_API_KEY），不會出現在網頁裡。
// 部署：supabase functions deploy read-receipt
// 預設會檢查登入（JWT），沒登入的人呼叫不到，避免金鑰額度被別人用掉。

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PROMPT = `You read a photo of a receipt or invoice from any country.
Return ONLY JSON with these keys:
- amount: number, the final total actually paid (including tax), no thousands separators. null if unreadable.
- currency: ISO 4217 code (e.g. TWD, JPY, KRW, USD, EUR). Infer from symbols, language and country. null if unsure.
- date: "YYYY-MM-DD" or null. Convert Japanese era (令和) or ROC (民國) years to Gregorian.
- time: "HH:mm" 24h or null.
- merchant: store name as printed, or null.
- category: one of "food","transport","lodging","shopping","ticket","other".`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return json({ error: "GEMINI_API_KEY not set" }, 500);
    // Google 會汰換舊模型：依序嘗試，遇到「模型不存在」(404) 就換下一個。
    // 想指定模型可在 Supabase Secrets 設 GEMINI_MODEL。
    const custom = Deno.env.get("GEMINI_MODEL");
    const models = custom ? [custom] : ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];

    const { image, mimeType } = (await req.json()) as { image?: string; mimeType?: string };
    if (!image) return json({ error: "image required" }, 400);
    if (image.length > 8_000_000) return json({ error: "image too large" }, 413);

    const body = JSON.stringify({
      contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: mimeType ?? "image/jpeg", data: image } }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0 },
    });
    let res: Response | null = null;
    for (const model of models) {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
      });
      if (res.status !== 404) break;
    }
    if (!res || !res.ok) return json({ error: `gemini ${res?.status}: ${await res?.text()}` }, 502);

    const data = await res.json();
    const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(text);
    return json({
      amount: typeof parsed.amount === "number" ? parsed.amount : null,
      currency: typeof parsed.currency === "string" ? parsed.currency.toUpperCase() : null,
      date: typeof parsed.date === "string" ? parsed.date : null,
      time: typeof parsed.time === "string" ? parsed.time : null,
      merchant: typeof parsed.merchant === "string" ? parsed.merchant : null,
      category: typeof parsed.category === "string" ? parsed.category : null,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
