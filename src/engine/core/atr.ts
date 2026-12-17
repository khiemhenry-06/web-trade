import type { Candle } from "./types";

// Wilder's smoothing seeds with the first full window of true ranges.
export function trueRange(c: Candle, prevClose = c.open) {
  return Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose));
}
export function atrSeries(candles: Candle[], period = 14): number[] {
  const out = Array<number>(candles.length).fill(NaN);
  let acc = 0;
  for (let i = 0; i < candles.length; i++) {
    const tr = trueRange(candles[i], candles[i - 1]?.close);
    if (i < period) {
      acc += tr;
      if (i === period - 1) acc /= period;
    } else acc += (tr - acc) / period;
    if (i >= period - 1) out[i] = acc;
  }
  return out;
}
export function atr(candles: Candle[], period = 14) {
  if (!candles.length) return 0;
  return atrSeries(candles, Math.min(candles.length, period))[candles.length - 1];
}
