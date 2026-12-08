import { describe, expect, it } from "vitest";
import { parseInvoiceQr } from "./invoice";
import { presetRange } from "./dates";

describe("parseInvoiceQr", () => {
  it("讀出發票號碼、日期、含稅總額", () => {
    // 總計額 0x00000064 = 100
    const qr = "AB12345678" + "1151207" + "1234" + "0000005f" + "00000064" + "00000000" + "12345678" + "x".repeat(24) + ":**********:1:1:1:";
    expect(parseInvoiceQr(qr)).toEqual({ number: "AB12345678", date: "2026-12-07", amount: 100 });
  });
  it("右邊的品項 QR code 回傳 null", () => {
    expect(parseInvoiceQr("**:咖啡:1:100")).toBeNull();
  });
});

describe("presetRange", () => {
  const today = new Date(2026, 11, 9); // 2026-12-09 週三
  it("本週、上週以週一開始", () => {
    expect(presetRange("thisWeek", today)).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(presetRange("lastWeek", today)).toEqual({ from: "2026-11-30", to: "2026-12-06" });
  });
  it("本月、上月", () => {
    expect(presetRange("thisMonth", today)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(presetRange("lastMonth", today)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
  });
});
