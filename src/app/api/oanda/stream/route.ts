import { apiError, oandaConfig } from "../../shared";
import { oandaSymbols } from "@/data/providers/network";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Translate OANDA NDJSON into price/clock events, never forwarding account data. */
export async function GET(request: Request) {
  const config = oandaConfig();
  if (!config) return apiError("OANDA is not configured", 503);
  const symbol = new URL(request.url).searchParams.get("symbol") ?? "";
  if (!oandaSymbols.includes(symbol)) return apiError("Invalid instrument", 400);
  const url =
    "https://stream-fxpractice.oanda.com/v3/accounts/" +
    config.account +
    "/pricing/stream?instruments=" +
    symbol;
  const upstream = new AbortController();
  const signal = AbortSignal.any([upstream.signal, request.signal]);
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => upstream.abort(), 20000);
  };
  arm();
  try {
    const response = await fetch(url, {
      headers: config.headers,
      signal,
      cache: "no-store",
    });
    if (!response.ok || !response.body) {
      clearTimeout(watchdog);
      upstream.abort();
      return apiError("OANDA stream HTTP " + response.status, response.status === 429 ? 429 : 502);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode("retry: 3000\n\n"));
        let pending = "";
        try {
          while (!signal.aborted) {
            const { value, done } = await reader.read();
            if (done) break;
            arm();
            const lines = (pending + decoder.decode(value, { stream: true })).split("\n");
            pending = lines.pop() ?? "";
            for (const line of lines) {
              if (!line.trim()) continue;
              const quote = JSON.parse(line);
              const time = Math.floor(Date.parse(quote.time) / 1000);
              if (!Number.isFinite(time)) continue;
              if (quote.type === "HEARTBEAT") {
                controller.enqueue(encoder.encode("data: " + JSON.stringify({ time }) + "\n\n"));
              } else if (
                quote.type === "PRICE" &&
                quote.instrument === symbol &&
                quote.tradeable !== false
              ) {
                const bid = Number(quote.bids?.[0]?.price),
                  ask = Number(quote.asks?.[0]?.price);
                if (!Number.isFinite(ask) || !Number.isFinite(bid) || bid <= 0 || ask < bid) continue;
                const price = Number(((ask + bid) / 2).toFixed(7));
                controller.enqueue(encoder.encode("data: " + JSON.stringify({ time, price }) + "\n\n"));
              }
            }
          }
          controller.close();
        } catch (err) {
          if (!request.signal.aborted) controller.error(err);
        } finally {
          clearTimeout(watchdog);
          upstream.abort();
          reader.releaseLock();
        }
      },
      cancel() {
        clearTimeout(watchdog);
        upstream.abort();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    clearTimeout(watchdog);
    upstream.abort();
    return apiError("OANDA stream unavailable");
  }
}
