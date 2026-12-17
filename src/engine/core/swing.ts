import type { Candle, Swing } from "./types";

// A pivot at i only becomes known once i + right is closed. Ties select
// the first bar on a plateau. Outside bars with both extrema are ambiguous.
export function swings(candles: Candle[], left = 3, right = 3): Swing[] {
  const result: Swing[] = [];
  for (let i = left; i + right < candles.length; i++) {
    const c = candles[i];
    let high = true,
      low = true;
    for (let k = i - left; k <= i + right && (high || low); k++) {
      if (k === i) continue;
      if (k < i ? candles[k].high >= c.high : candles[k].high > c.high) high = false;
      if (k < i ? candles[k].low <= c.low : candles[k].low < c.low) low = false;
    }
    if (high !== low)
      result.push({
        index: i,
        time: c.time,
        kind: high ? "high" : "low",
        price: high ? c.high : c.low,
        confirmed: i + right,
      });
  }
  return result;
}
export function trend(points: Swing[]): "up" | "down" | "sideways" {
  const hi = points.filter((s) => s.kind === "high"),
    lo = points.filter((s) => s.kind === "low");
  if (hi.length < 2 || lo.length < 2) return "sideways";
  const delta = (list: Swing[]) => list[list.length - 1].price - list[list.length - 2].price;
  return delta(hi) > 0 && delta(lo) > 0 ? "up" : delta(hi) < 0 && delta(lo) < 0 ? "down" : "sideways";
}
export function zigzag(raw: Swing[]) {
  const points: Swing[] = [];
  for (const s of raw) {
    const last = points[points.length - 1];
    if (!last || last.kind !== s.kind) points.push(s);
    else if (s.kind === "high" ? s.price > last.price : s.price < last.price)
      points[points.length - 1] = s;
  }
  return points;
}
