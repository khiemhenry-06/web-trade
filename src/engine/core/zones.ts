import type { AnalysisContext, Candle, Swing, Timeframe, Zone } from "./types";
import { atrSeries } from "./atr";
import { clamp } from "./math";
import { swings } from "./swing";

export const touches = (c: Candle, z: { low: number; high: number }) =>
  c.low <= z.high && c.high >= z.low;
export const distance = (price: number, z: { low: number; high: number }) =>
  Math.max(0, price - z.high, z.low - price);
export function zoneScore(z: Zone, end: number, tf: Timeframe) {
  const weight = { M1: 0.2, M5: 0.3, M15: 0.5, M30: 0.6, H1: 0.75, H4: 0.9, D1: 1 }[tf];
  return z.touches
    ? 0.4 * clamp(z.touches / 3) +
        0.3 * clamp(z.reaction / z.touches / 2) +
        0.2 * clamp(1 - (end - z.last) / 200) +
        0.1 * weight
    : 0;
}

// Walk forward once. Neither subsequent pivots nor volatility can move the
// original boundaries. A close through the buffer retires the old role until
// an independent retest closes back outside the zone on its new side.
export function buildZones(c: Candle[], points: Swing[], tf: Timeframe, width = 0.5) {
  const volatility = atrSeries(c),
    zones: Zone[] = [];
  let next = 0;
  for (let i = 0; i < c.length; i++) {
    const bar = c[i],
      v = volatility[i - 1];
    for (const z of zones) {
      const support = z.role === "support";
      if (z.broken !== undefined) {
        if (i - z.broken > 20) continue;
        if (support ? bar.close > z.high : bar.close < z.low) {
          z.broken = -Infinity;
          continue;
        }
        if (touches(bar, z) && (support ? bar.close < z.low : bar.close > z.high)) {
          z.role = support ? "resistance" : "support";
          z.start = z.last = z.flip = i;
          z.broken = undefined;
          z.touches = 0;
          z.reaction = 0;
        }
      } else if (support ? bar.close < z.low - 0.25 * v : bar.close > z.high + 0.25 * v) z.broken = i;
    }
    const s = points[next];
    if (!s || s.confirmed !== i) continue;
    next++;
    const a = volatility[s.index];
    if (!(a > 0)) continue;
    const role = s.kind === "high" ? "resistance" : "support";
    let best: Zone | undefined,
      nearest = Infinity;
    for (const z of zones) {
      if (z.role !== role || z.broken !== undefined || s.price < z.low || s.price > z.high) continue;
      const d = Math.abs(s.price - (z.high + z.low) / 2);
      if (d < nearest) {
        nearest = d;
        best = z;
      }
    }
    if (!best) {
      best = {
        low: s.price - (width * a) / 2,
        high: s.price + (width * a) / 2,
        role,
        start: i,
        last: i,
        touches: 0,
        reaction: 0,
        score: 0,
      };
      zones.push(best);
    } else {
      if (s.index < best.start) continue;
      if (best.touches) {
        const previousPivot = best.last - (s.confirmed - s.index);
        if (s.index - previousPivot < 4) continue;
        let left = false;
        for (let j = previousPivot + 1; j < s.index; j++) {
          if (role === "support" ? c[j].close > best.high : c[j].close < best.low) {
            left = true;
            break;
          }
        }
        if (!left) continue;
      }
    }
    let reaction = 0;
    for (let j = s.index + 1; j <= i; j++)
      reaction = Math.max(reaction, role === "support" ? c[j].high - s.price : s.price - c[j].low);
    best.reaction += reaction / a;
    best.touches++;
    best.last = i;
  }
  return zones
    .filter((z) => z.broken === undefined || z.broken === c.length - 1)
    .map((z) => {
      z.score = zoneScore(z, c.length - 1, tf);
      return z;
    });
}

export function shared(c: Candle[], ctx: AnalysisContext, method = "") {
  const sp = method === "swing" ? ctx.params : ctx.allParams?.swing;
  const sr = method === "supportResistance" ? ctx.params : ctx.allParams?.supportResistance;
  const bars = (x?: string | number) => Math.floor(clamp(Number(x) || 3, 1, 25));
  const left = bars(sp?.left),
    right = bars(sp?.right),
    width = clamp(Number(sr?.width) || 0.5, 0.1, 3);
  const cached = ctx.cache;
  if (cached?.candles === c && cached.left === left && cached.right === right && cached.width === width)
    return cached;
  const pts = swings(c, left, right);
  return {
    candles: c,
    left,
    right,
    width,
    swings: pts,
    zones: buildZones(c, pts, ctx.timeframe, width),
  };
}
export function prepareContext(c: Candle[], ctx: AnalysisContext): AnalysisContext {
  return { ...ctx, cache: shared(c, ctx) };
}
