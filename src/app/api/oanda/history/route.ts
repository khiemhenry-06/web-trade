import { apiError, historyParams, oandaConfig, timeout } from "../../shared";
import { oandaSymbols, validCandle } from "@/data/providers/network";

type PriceCandle = {
  time: string;
  volume: number;
  mid: { o: string; h: string; l: string; c: string };
};

export async function GET(request: Request) {
  const config = oandaConfig();
  if (!config) return apiError("OANDA is not configured", 503);
  const params = historyParams(request, oandaSymbols);
  if (!params) return apiError("Invalid history request", 400);
  const { symbol, tf, from, to } = params;
  const query = new URLSearchParams({
    granularity: tf === "D1" ? "D" : tf,
    price: "M",
    from: new Date(from * 1000).toISOString(),
    alignmentTimezone: "UTC",
    dailyAlignment: "0",
  });
  if ((to + 1) * 1000 < Date.now()) query.set("to", new Date((to + 1) * 1000).toISOString());
  else query.set("count", "5000");
  const url =
    "https://api-fxpractice.oanda.com/v3/accounts/" +
    config.account +
    "/instruments/" +
    symbol +
    "/candles?" +
    query;
  try {
    const res = await fetch(url, {
      headers: config.headers,
      cache: "no-store",
      signal: timeout(request),
    });
    if (!res.ok) return apiError("OANDA HTTP " + res.status, res.status === 429 ? 429 : 502);
    const data: { candles: PriceCandle[] } = await res.json();
    const bars = data.candles.map(({ time, mid, volume }) => ({
      time: Date.parse(time) / 1000,
      open: +mid.o,
      high: +mid.h,
      low: +mid.l,
      close: +mid.c,
      volume: +volume,
    }));
    if (!bars.every(validCandle)) return apiError("Invalid OANDA data");
    return Response.json(bars.filter((c) => c.time >= from && c.time <= to));
  } catch {
    return apiError("OANDA history unavailable");
  }
}
