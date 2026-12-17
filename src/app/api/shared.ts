import { tfSeconds } from "@/data/sampleGenerator";
import type { Timeframe } from "@/engine/core/types";

export function apiError(message: string, status = 502) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export function historyParams(request: Request, symbols: string[]) {
  const params = new URL(request.url).searchParams;
  const symbol = params.get("symbol") ?? "";
  const tf = params.get("tf") as Timeframe;
  if (!symbols.includes(symbol) || !Object.hasOwn(tfSeconds, tf)) return;
  const from = Number(params.get("from")),
    to = Number(params.get("to"));
  if (
    !Number.isSafeInteger(from) ||
    !Number.isSafeInteger(to) ||
    from <= 0 ||
    to < from ||
    to - from > tfSeconds[tf] * 4800 ||
    to > Math.floor(Date.now() / 1000) + 60
  )
    return;
  return { symbol, tf, from, to };
}

export function timeout(request: Request, ms = 15000) {
  return AbortSignal.any([request.signal, AbortSignal.timeout(ms)]);
}

export function oandaConfig() {
  const token = process.env.OANDA_API_KEY?.trim();
  const account = process.env.OANDA_ACCOUNT_ID?.trim();
  if (!token || !account) return;
  return {
    account: encodeURIComponent(account),
    headers: { Authorization: "Bearer " + token },
  };
}
