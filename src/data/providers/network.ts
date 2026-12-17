import type { Candle, Timeframe } from "@/engine/core/types";
import { tfSeconds } from "../sampleGenerator";

export const oandaSymbols = ["XAU_USD", "EUR_USD", "GBP_USD", "USD_JPY"];
export const twelveSymbols = ["XAU/USD", "EUR/USD", "GBP/USD", "USD/JPY"];
export const binanceIntervals: Record<Timeframe, string> = {
  M1: "1m",
  M5: "5m",
  M15: "15m",
  M30: "30m",
  H1: "1h",
  H4: "4h",
  D1: "1d",
};
export const twelveIntervals: Record<Timeframe, string> = {
  M1: "1min",
  M5: "5min",
  M15: "15min",
  M30: "30min",
  H1: "1h",
  H4: "4h",
  D1: "1day",
};

export function validCandle(c: Candle): boolean {
  return (
    [c.open, c.high, c.low, c.close, c.volume].every(Number.isFinite) &&
    Number.isSafeInteger(c.time) &&
    c.time > 0 &&
    c.low > 0 &&
    c.volume >= 0 &&
    c.low <= Math.min(c.open, c.close) &&
    c.high >= Math.max(c.open, c.close)
  );
}

export async function loadJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(18000);
  const response = await fetch(url, {
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error("Market data HTTP " + response.status);
  return response.json();
}

/** Split windows below provider limits and retain open bars for live subscriptions. */
export async function proxyBars(
  path: string,
  symbol: string,
  tf: Timeframe,
  from: number,
  to: number,
  signal?: AbortSignal,
): Promise<Candle[]> {
  const result: Candle[] = [];
  const seconds = tfSeconds[tf];
  const end = Math.floor(Math.min(to, Date.now() / 1000));
  if (!Number.isSafeInteger(Math.ceil(from)) || !Number.isSafeInteger(end) || from < 0)
    throw new Error("Invalid range");
  for (let cursor = Math.ceil(from / seconds) * seconds; cursor <= end;) {
    const until = Math.min(end, cursor + 4800 * seconds - 1);
    const query = new URLSearchParams({
      symbol,
      tf,
      from: String(cursor),
      to: String(until),
    });
    const rows = await loadJson(path + "?" + query, signal);
    if (!Array.isArray(rows) || !rows.every(validCandle)) throw new Error("Invalid market data");
    for (const c of rows)
      if (c.time >= cursor && c.time <= until && c.time > (result.at(-1)?.time ?? 0)) result.push(c);
    cursor += 4800 * seconds;
  }
  return result;
}
