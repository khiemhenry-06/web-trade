import type { Candle } from "../core/types";
import { L, method, num, last, gold, fmt } from "../core/utils";
export function sarValues(c: Candle[], step = 0.02, max = 0.2) {
  const values = c.map(() => NaN),
    trend = c.map(() => 0);
  if (c.length < 2) return { values, trend };
  let up = c[1].close >= c[0].close;
  let sar = up ? Math.min(c[0].low, c[1].low) : Math.max(c[0].high, c[1].high);
  let extreme = up ? Math.max(c[0].high, c[1].high) : Math.min(c[0].low, c[1].low),
    factor = step;
  values[1] = sar;
  trend[1] = up ? 1 : -1;
  for (let i = 2; i < c.length; i++) {
    const next = sar + factor * (extreme - sar);
    sar = up ? Math.min(next, c[i - 1].low, c[i - 2].low) : Math.max(next, c[i - 1].high, c[i - 2].high);
    if (up ? c[i].low < sar : c[i].high > sar) {
      sar = up ? Math.max(extreme, c[i].high) : Math.min(extreme, c[i].low);
      up = !up;
      factor = step;
      extreme = up ? c[i].high : c[i].low;
    } else if (up ? c[i].high > extreme : c[i].low < extreme) {
      extreme = up ? c[i].high : c[i].low;
      factor = Math.min(max, factor + step);
    }
    values[i] = sar;
    trend[i] = up ? 1 : -1;
  }
  return { values, trend };
}
export const parabolicSar = method(
  "parabolicSar",
  "F",
  L("Parabolic SAR"),
  "intermediate",
  [
    num("step", "Bước gia tốc", "Acceleration step", 0.02, 0.005, 0.1, 0.005),
    num("max", "Trần gia tốc", "Max acceleration", 0.2, 0.1, 0.5, 0.01),
  ],
  (x) => {
    const { values, trend } = sarValues(x.candles, x.val("step"), x.val("max"));
    if (!last(trend)) return;
    const side = last(trend) > 0 ? "BUY" : "SELL";
    const text = L(
      "SAR tại " + fmt(last(values)) + " tiến gần cực trị khi xu hướng kéo dài.",
      "SAR at " + fmt(last(values)) + " accelerates toward the extreme as a trend persists.",
    );
    x.series(values, "PSAR", gold, text);
    if (last(trend) * last(trend, 1) < 0) x.event("sar.flip", text, side, { level: last(values) });
    x.signal(side, 0.6, L("Parabolic SAR"), text, last(values));
  },
);
