import { L, method, num, last, sideColor, fmt } from "../core/utils";
import { atrSeries } from "../core/atr";
import { period } from "../core/momentum";
import type { Candle } from "../core/types";
export function supertrendValues(c: Candle[], n = 10, m = 3) {
  const atr = atrSeries(c, n);
  const values = c.map(() => NaN),
    trend = c.map(() => 0);
  let upper = Infinity,
    lower = -Infinity,
    up = false;
  for (let i = n - 1; i < c.length; i++) {
    const middle = (c[i].high + c[i].low) / 2,
      top = middle + m * atr[i],
      bottom = middle - m * atr[i];
    if (top < upper || c[i - 1]?.close > upper) upper = top;
    if (bottom > lower || c[i - 1]?.close < lower) lower = bottom;
    up = up ? c[i].close >= lower : c[i].close > upper;
    values[i] = up ? lower : upper;
    trend[i] = up ? 1 : -1;
  }
  return { values, trend };
}
export const supertrend = method(
  "supertrend",
  "F",
  L("Supertrend"),
  "intermediate",
  [period(10), num("multiplier", "Hệ số ATR", "ATR multiplier", 3, 0.5, 8, 0.25)],
  (x) => {
    const { values, trend } = supertrendValues(x.candles, x.val("period"), x.val("multiplier"));
    if (!last(trend)) return;
    const side = last(trend) > 0 ? "BUY" : "SELL";
    const detail = L(
      "Supertrend tại " +
        fmt(last(values)) +
        " bám theo biên ATR phía " +
        (last(trend) > 0 ? "dưới." : "trên."),
      "Supertrend at " +
        fmt(last(values)) +
        " tracks the " +
        (last(trend) > 0 ? "lower" : "upper") +
        " ATR boundary.",
    );
    if (!x.ctx.fast) {
      let start = x.val("period") - 1;
      for (let i = start + 1; i <= x.n; i++)
        if (i === x.n || trend[i] !== trend[start]) {
          x.draw(
            "series",
            values.slice(start, i).map((price, j) => ({ time: x.candles[start + j].time, price })),
            L("Supertrend"),
            sideColor(trend[start] > 0 ? "BUY" : "SELL"),
            L("Biên ATR động theo xu hướng.", "Trailing ATR band for this trend."),
          );
          start = i;
        }
    }
    if (last(trend) * last(trend, 1) < 0)
      x.event("supertrend.flip", detail, side, { level: last(values) });
    x.signal(side, 0.68, L("Supertrend"), detail, last(values));
  },
);
