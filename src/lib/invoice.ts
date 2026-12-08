import jsQR from "jsqr";

export interface InvoiceData {
  number: string;
  date: string; // YYYY-MM-DD
  amount: number; // 含稅總計
}

/**
 * 解析台灣電子發票左邊的 QR code。
 * 格式：發票字軌 10 碼、民國年月日 7 碼、隨機碼 4 碼、銷售額 8 碼(16 進位)、總計額 8 碼(16 進位)…
 * 右邊的 QR code 以 "**" 開頭，只有品項，沒有金額。
 */
export function parseInvoiceQr(text: string): InvoiceData | null {
  const m = /^([A-Z]{2}\d{8})(\d{3})(\d{2})(\d{2})\d{4}[0-9a-fA-F]{8}([0-9a-fA-F]{8})/.exec(text);
  if (!m) return null;
  const year = Number(m[2]) + 1911;
  const amount = parseInt(m[5]!, 16);
  if (!Number.isFinite(amount)) return null;
  return { number: m[1]!, date: `${year}-${m[3]}-${m[4]}`, amount };
}

/** 在照片裡找電子發票的 QR code。一張照片通常有左右兩個，jsQR 一次只讀一個，所以也分別試左半、右半。 */
export async function findInvoiceInImage(blob: Blob): Promise<InvoiceData | null> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const regions: [number, number, number, number][] = [
    [0, 0, w, h],
    [0, 0, Math.ceil(w / 2), h],
    [Math.floor(w / 2), 0, Math.ceil(w / 2), h],
    [0, 0, w, Math.ceil(h / 2)],
    [0, Math.floor(h / 2), w, Math.ceil(h / 2)],
  ];
  for (const [x, y, rw, rh] of regions) {
    const img = ctx.getImageData(x, y, rw, rh);
    const code = jsQR(img.data, rw, rh, { inversionAttempts: "dontInvert" });
    const parsed = code && parseInvoiceQr(code.data);
    if (parsed) return parsed;
  }
  return null;
}
