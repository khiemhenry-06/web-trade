import { L, method, num } from "../core/utils";
import { applyVwap } from "./vwap";
export const anchoredVwap = method(
  "anchoredVwap",
  "F",
  L("VWAP neo mốc", "Anchored VWAP"),
  "intermediate",
  [
    num(
      "anchor",
      "Mốc UTC (giây, 0 = theo số nến)",
      "UTC timestamp (seconds, 0 = bars)",
      0,
      0,
      4102444800,
    ),
    num("bars", "Số nến lùi", "Bars back", 75, 1, 399),
  ],
  (x) => {
    const t = x.val("anchor");
    const start = t > 0 ? x.candles.findIndex((c) => c.time >= t) : Math.max(0, x.i - x.val("bars"));
    if (start >= 0) applyVwap(x, start);
  },
);
