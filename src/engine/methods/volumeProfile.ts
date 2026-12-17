import type { Candle } from "../core/types";
import { L, method, num, gold, purple, fmt, last } from "../core/utils";
import { clamp } from "../core/math";
export function profile(c: Candle[], rows: number, area = 0.7) {
  if (!c.length) return;
  let min = Infinity,
    max = -Infinity;
  for (const b of c) {
    min = Math.min(min, b.low);
    max = Math.max(max, b.high);
  }
  const step = (max - min) / rows;
  if (!step) return;
  const bins = Array<number>(rows).fill(0);
  const idx = (price: number) => clamp(Math.floor((price - min) / step), 0, rows - 1);
  // OHLCV has no tick distribution. Apportion each bar's volume according
  // to its price overlap with each bucket, conserving volume including dojis.
  for (const b of c) {
    if (b.high === b.low) {
      bins[idx(b.low)] += b.volume;
      continue;
    }
    for (let j = idx(b.low); j <= idx(b.high); j++) {
      const edge = min + j * step;
      const overlap = Math.max(0, Math.min(b.high, edge + step) - Math.max(b.low, edge));
      bins[j] += (overlap / (b.high - b.low)) * b.volume;
    }
  }
  const peak = Math.max(...bins);
  if (!(peak > 0)) return;
  const center = bins.indexOf(peak),
    threshold = area * bins.reduce((a, b) => a + b, 0);
  let lo = center,
    hi = center,
    volume = peak;
  while (volume < threshold && (lo > 0 || hi < rows - 1)) {
    if (lo === 0 || (hi < rows - 1 && bins[hi + 1] >= bins[lo - 1])) volume += bins[++hi];
    else volume += bins[--lo];
  }
  return {
    bins,
    peak,
    min,
    step,
    volume,
    poc: min + (center + 0.5) * step,
    val: min + lo * step,
    vah: min + (hi + 1) * step,
  };
}
export const volumeProfile = method(
  "volumeProfile",
  "F",
  L("Khối lượng theo giá", "Volume profile"),
  "advanced",
  [
    num("bins", "Số dải giá", "Price buckets", 28, 8, 100),
    num("area", "Vùng giá trị (%)", "Value area (%)", 70, 50, 95),
    num("bars", "Số nến nếu không có khung nhìn", "Bars without viewport", 120, 10, 400),
  ],
  (x) => {
    const range = x.ctx.visible,
      c = range
        ? x.candles.filter((b) => b.time >= range.from && b.time <= range.to)
        : x.candles.slice(-x.val("bars"));
    const data = profile(c, x.val("bins"), x.val("area") / 100);
    if (!data) return;
    const { bins, peak, min, step, poc, val, vah } = data;
    const detail = L(
      "Ước tính khối lượng phân bố đều theo biên độ nến. POC " +
        fmt(poc) +
        ", vùng " +
        x.val("area") +
        "% từ " +
        fmt(val) +
        " đến " +
        fmt(vah) +
        ".",
      "Volume is estimated uniformly over each candle. POC " +
        fmt(poc) +
        ", " +
        x.val("area") +
        "% area from " +
        fmt(val) +
        " to " +
        fmt(vah) +
        ".",
    );
    x.draw(
      "profile",
      bins.map((_, j) => ({ time: last(c).time, price: min + (j + 0.5) * step })),
      L("Volume Profile"),
      purple,
      detail,
      { values: bins.map((v) => v / peak) },
    );
    const start = x.candles.indexOf(c[0]),
      end = x.candles.indexOf(last(c));
    for (const [key, price] of Object.entries({ POC: poc, VAH: vah, VAL: val }))
      x.line(start, price, L(key), key === "POC" ? gold : purple, detail, key !== "POC", end);
    if (end !== x.i) return;
    if ((x.close - poc) * (x.prev.close - poc) <= 0)
      x.event("profile.poc", detail, undefined, { poc, vah, val });
    if ((x.bar.low <= val && x.close > val) || (x.bar.high >= vah && x.close < vah))
      x.indicate("profile.area", x.close < poc ? "BUY" : "SELL", L("Value Area"), detail, 0.52);
  },
);
