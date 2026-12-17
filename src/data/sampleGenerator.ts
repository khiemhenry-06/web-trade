import type { Candle, Timeframe } from "@/engine/core/types";

export const tfSeconds: Record<Timeframe, number> = {
  M1: 60,
  M5: 300,
  M15: 900,
  M30: 1800,
  H1: 3600,
  H4: 14400,
  D1: 86400,
};

const maxBars: Record<Timeframe, number> = {
  M1: 24000,
  M5: 16000,
  M15: 12000,
  M30: 12000,
  H1: 12000,
  H4: 3000,
  D1: 500,
};
const cache = new Map<Timeframe, Candle[]>();
const firstDay = Date.UTC(2025, 0, 6) / 1000; // Monday
const days = 99 * 5;

/** Deterministic xorshift32. No Date.now or Math.random in replay data. */
export function seeded(seed: number) {
  let x = seed || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

/**
 * All resolutions use the exact same minute stream. Keep only the requested
 * suffix, accumulating in integer cents so aggregation is lossless. Regime
 * changes and intraday volatility are illustrative, not historical quotes.
 */
export function getSample(tf: Timeframe): Candle[] {
  const saved = cache.get(tf);
  if (saved) return saved;
  const minutes = tfSeconds[tf] / 60;
  const firstMinute = Math.max(0, days * 1440 - maxBars[tf] * minutes);
  const rand = seeded(0xa1172026);
  const bars: Candle[] = [];
  let price = 234550,
    anchor = price,
    drift = 0,
    regimeEnds = 0;
  let open = 0,
    high = 0,
    low = 0,
    volume = 0;
  for (let day = 0; day < days; day++) {
    const midnight = firstDay + (day + 2 * Math.floor(day / 5)) * 86400;
    for (let j = 0; j < 1440; j++) {
      const index = day * 1440 + j;
      if (index >= regimeEnds) {
        regimeEnds = index + 140 + Math.floor(rand() * 500);
        anchor = price;
        drift = rand() < 0.38 ? 0 : (rand() > 0.5 ? 1 : -1) * (4 + rand() * 9);
      }
      const sigma = j < 420 ? 52 : j < 720 ? 78 : j < 990 ? 101 : j < 1260 ? 76 : 44;
      const noise = (rand() + rand() + rand() - 1.5) * 2 * sigma;
      const pull = (234500 - price) * 0.00022 + (drift === 0 ? (anchor - price) * 0.022 : 0);
      const next = Math.max(200200, Math.min(269800, Math.round(price + drift + noise + pull)));
      const up = Math.round(rand() * 0.68 * sigma),
        down = Math.round(rand() * 0.68 * sigma);
      const count = Math.floor(15 + rand() * sigma * 2 + Math.abs(next - price));
      if (index >= firstMinute) {
        if (j % minutes === 0) {
          open = high = low = price;
          volume = 0;
        }
        high = Math.max(high, Math.max(price, next) + up);
        low = Math.min(low, Math.min(price, next) - down);
        volume += count;
        if ((j + 1) % minutes === 0) {
          bars.push({
            time: midnight + (j + 1 - minutes) * 60,
            open: open / 100,
            high: high / 100,
            low: low / 100,
            close: next / 100,
            volume,
          });
        }
      }
      price = next;
    }
  }
  cache.set(tf, bars);
  return bars;
}
