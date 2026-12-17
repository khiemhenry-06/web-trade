import { L, method, num, last, gold, green, red, fmt } from "../core/utils";
import { trueRange } from "../core/atr";
import { wilder, cross } from "../core/math";
import { period } from "../core/momentum";
import type { Candle } from "../core/types";
export function directional(c: Candle[], n = 14) {
  const tr = wilder(
    c.map((b, i) => (i ? trueRange(b, c[i - 1].close) : NaN)),
    n,
  );
  const di = (positive: boolean) =>
    wilder(
      c.map((b, i) => {
        if (!i) return NaN;
        const up = b.high - c[i - 1].high,
          down = c[i - 1].low - b.low;
        return positive ? (up > down && up > 0 ? up : 0) : down > up && down > 0 ? down : 0;
      }),
      n,
    ).map((v, i) => (tr[i] === 0 ? 0 : (100 * v) / tr[i]));
  const plus = di(true),
    minus = di(false);
  const dx = plus.map((v, i) =>
    v + minus[i] === 0 ? 0 : (100 * Math.abs(v - minus[i])) / (v + minus[i]),
  );
  return { plus, minus, values: wilder(dx, n) };
}
export const adx = method(
  "adx",
  "F",
  L("ADX / DMI"),
  "intermediate",
  [period(), num("threshold", "Ngưỡng xu hướng", "Trend threshold", 25, 10, 70)],
  (x) => {
    const { plus, minus, values } = directional(x.candles, x.val("period"));
    const cut = x.val("threshold"),
      v = last(values),
      up = last(plus) > last(minus);
    if (!Number.isFinite(v)) return;
    const detail = L(
      "ADX " + fmt(v, 2) + " đo sức mạnh. " + (up ? "+DI" : "−DI") + " cao hơn, cho biết hướng trội.",
      "ADX " +
        fmt(v, 2) +
        " measures strength. " +
        (up ? "+DI" : "−DI") +
        " leads and supplies direction.",
    );
    x.series(values, "ADX", gold, detail, "ADX", [cut]);
    x.series(plus, "+DI", green, detail, "ADX");
    x.series(minus, "−DI", red, detail, "ADX");
    if (cross(values, cut) || cross(plus, minus))
      x.event(
        v >= cut ? "adx.trend" : "adx.range",
        detail,
        v >= cut ? (up ? "BUY" : "SELL") : undefined,
        { value: v },
      );
    if (v >= cut && last(plus) !== last(minus))
      x.signal(up ? "BUY" : "SELL", 0.7, L("ADX / DMI"), detail);
  },
);
