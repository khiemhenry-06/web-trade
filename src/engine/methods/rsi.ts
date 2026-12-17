import { L, method, num, last, purple, fmt } from "../core/utils";
import { rsiSeries } from "../core/math";
import { addDivergence, period, divergenceSettings } from "../core/momentum";
export const rsi = method(
  "rsi",
  "F",
  L("RSI & phân kỳ", "RSI & divergence"),
  "basic",
  [
    period(),
    num("low", "Quá bán", "Oversold", 30, 1, 49),
    num("high", "Quá mua", "Overbought", 70, 51, 99),
    ...divergenceSettings,
  ],
  (x) => {
    const values = rsiSeries(x.closes, x.val("period")),
      v = last(values),
      lo = x.val("low"),
      hi = x.val("high");
    if (!Number.isFinite(v)) return;
    const below = v <= lo;
    const detail = L(
      "RSI " +
        fmt(v, 2) +
        (below ? " ở vùng quá bán" : v >= hi ? " ở vùng quá mua" : " giữa hai ngưỡng") +
        ". Đo tương quan mức tăng và giảm gần đây.",
      "RSI " +
        fmt(v, 2) +
        (below ? " is oversold" : v >= hi ? " is overbought" : " is between thresholds") +
        ". It compares recent gains with losses.",
    );
    x.series(values, "RSI " + x.val("period"), purple, detail, "RSI", [lo, hi]);
    const div = addDivergence(x, "rsi", "RSI", values);
    if (!below && v < hi) return;
    const side = below ? "BUY" : "SELL";
    if (!(below ? last(values, 1) <= lo : last(values, 1) >= hi))
      x.event(below ? "rsi.low" : "rsi.high", detail, side, { value: v });
    if (x.values.mode !== "divergence" && !div) x.signal(side, 0.58, L("RSI"), detail);
  },
);
