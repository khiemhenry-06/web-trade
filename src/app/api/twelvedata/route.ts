import { apiError, historyParams, timeout } from "../shared";
import { twelveIntervals, twelveSymbols, validCandle } from "@/data/providers/network";

type TwelveValue = {
  datetime: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume?: string;
};

export async function GET(request: Request) {
  const key = process.env.TWELVEDATA_API_KEY?.trim();
  if (!key) return apiError("Twelve Data is not configured", 503);
  const params = historyParams(request, twelveSymbols);
  if (!params) return apiError("Invalid history request", 400);
  const { symbol, tf, from, to } = params;
  const query = new URLSearchParams({
    symbol,
    interval: twelveIntervals[tf],
    timezone: "UTC",
    order: "asc",
    start_date: new Date(from * 1000).toISOString().slice(0, 19),
    end_date: new Date((to + 1) * 1000).toISOString().slice(0, 19),
  });
  try {
    const res = await fetch("https://api.twelvedata.com/time_series?" + query, {
      headers: { Authorization: "apikey " + key },
      signal: timeout(request),
      cache: "no-store",
    });
    if (!res.ok) return apiError("Twelve Data HTTP " + res.status, res.status === 429 ? 429 : 502);
    const data: { values?: TwelveValue[]; code?: number; message?: string } = await res.json();
    if (!data.values) {
      // Empty intervals can occur between sessions.
      if (data.code === 400 && /no data|out of range/i.test(data.message ?? ""))
        return Response.json([]);
      return apiError("Twelve Data unavailable", data.code === 429 ? 429 : 502);
    }
    const bars = data.values.map((row) => ({
      time:
        Date.parse(row.datetime.replace(" ", "T") + (row.datetime.length === 10 ? "T00:00:00Z" : "Z")) /
        1000,
      open: +row.open,
      high: +row.high,
      low: +row.low,
      close: +row.close,
      volume: Number(row.volume ?? 0),
    }));
    if (!bars.every(validCandle)) return apiError("Invalid Twelve Data result");
    return Response.json(
      bars.filter((c) => c.time >= from && c.time <= to).sort((a, b) => a.time - b.time),
    );
  } catch {
    return apiError("Twelve Data unavailable");
  }
}
