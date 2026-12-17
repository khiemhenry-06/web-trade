import type { Candle } from "../core/types";
import { L, method, num, purple, gray } from "../core/utils";
import { distance } from "../core/zones";
import { clamp } from "../core/math";
export function gapAt(c: Candle[], i: number) {
  if (i < 2 || i >= c.length) return;
  const bull = c[i].low > c[i - 2].high;
  if (!bull && c[i].high >= c[i - 2].low) return;
  const low = bull ? c[i - 2].high : c[i].high,
    high = bull ? c[i].low : c[i - 2].low;
  let fill = 0,
    updated = i,
    firstTouch = -1;
  for (let j = i + 1; j < c.length; j++) {
    const f = clamp((bull ? high - c[j].low : c[j].high - low) / (high - low));
    if (f > 0 && firstTouch < 0) firstTouch = j;
    if (f > fill) {
      fill = f;
      updated = j;
    }
    if (fill >= 1) break;
  }
  return { low, high, bull, fill, updated, firstTouch };
}
export const fvg = method(
  "fvg",
  "C",
  L("Khoảng trống FVG", "Fair value gaps"),
  "advanced",
  [
    num("minimum", "Độ rộng tối thiểu × ATR", "Min width × ATR", 0.05, 0, 1, 0.05),
    num("bars", "Hiệu lực (nến)", "Valid bars", 5, 1, 60),
  ],
  (x) => {
    let open = 0,
      filled = 0;
    for (let i = x.i; i >= Math.max(2, x.i - 120); i--) {
      const g = gapAt(x.candles, i);
      if (!g || g.high - g.low < x.a * x.val("minimum")) continue;
      const { low, high, fill, bull, updated } = g,
        side = bull ? "BUY" : "SELL";
      const done = fill >= 1,
        pct = done ? 100 : Math.floor(fill * 100);
      const label = L("FVG " + pct + "%");
      const detail = L(
        "Râu nến đầu và nến thứ ba không giao nhau. Giá đã lấp " +
          pct +
          "% khoảng trống " +
          (bull ? "tăng." : "giảm."),
        "The first and third wicks did not overlap. Price has filled " +
          pct +
          "% of the " +
          (bull ? "bullish" : "bearish") +
          " gap.",
      );
      if (updated === x.i)
        x.event(i === x.i ? "fvg.new" : done ? "fvg.filled" : "fvg.partial", detail, side, {
          low,
          high,
          percent: pct,
        });
      if (done ? filled++ < 2 : open++ < 5)
        x.zone(
          i - 2,
          low,
          high,
          label,
          done ? gray : purple,
          detail,
          { strength: 1 - fill },
          done ? updated : x.i,
        );
      if (done) continue;
      if (distance(x.close, g) < x.a * 0.5) x.watch(side, low, high, label, detail);
      if (x.i - updated < x.val("bars") && !x.r.signals.some((s) => s.side === side))
        x.signal(side, fill > 0 ? 0.82 : 0.64, label, detail, bull ? low : high);
    }
  },
);
