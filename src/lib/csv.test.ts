import { expect, it } from "vitest";
import { toCsv } from "./csv";

it("toCsv：加 BOM、處理逗號引號、擋掉公式、數字保持數字", () => {
  expect(toCsv([["項目", "金額"], ['腮紅, "眼線筆"', 1815], ["=1+1", -5]])).toBe(
    '\uFEFF項目,金額\r\n"腮紅, ""眼線筆""",1815\r\n\'=1+1,-5\r\n',
  );
});
