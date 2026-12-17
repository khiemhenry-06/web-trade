"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/store/useApp";
import { aggregate } from "./csvImport";
import { getSample, tfSeconds } from "./sampleGenerator";
import { getProviderStatus, providers, ProviderStatus } from "./providers";
import { db } from "@/lib/db";
import type { Candle, Timeframe } from "@/engine/core/types";

export function useProviders() {
  const [status, update] = useState<ProviderStatus>({
    oanda: false,
    twelvedata: false,
    gemini: false,
  });
  useEffect(() => {
    getProviderStatus().then(update);
  }, []);
  const { csvSymbol } = useApp();
  return {
    status,
    sources: [
      { id: "sample", label: "Sample", symbols: ["XAU/USD"] },
      { id: "binance", label: "Binance", symbols: providers.binance.symbols },
      ...(status.oanda ? [{ id: "oanda", label: "OANDA", symbols: providers.oanda.symbols }] : []),
      ...(status.twelvedata
        ? [
            {
              id: "twelvedata",
              label: "Twelve Data",
              symbols: providers.twelvedata.symbols,
            },
          ]
        : []),
      ...(csvSymbol ? [{ id: "csv", label: "CSV", symbols: [csvSymbol] }] : []),
    ],
  };
}
export async function history(
  source: string,
  symbol: string,
  tf: Timeframe,
  abort?: AbortSignal,
  from?: number,
  to = Math.floor(Date.now() / 1000),
) {
  if (source === "sample") return getSample(tf);
  if (source === "csv") {
    const row = await db.imports.get(symbol);
    if (!row) throw Error("Không tìm thấy tệp / CSV not found");
    return aggregate(row.candles, tf);
  }
  return providers[source].getHistory(
    symbol,
    tf,
    from ?? to - tfSeconds[tf] * (source === "twelvedata" ? 900 : 2000),
    to,
    abort,
  );
}

export function useMarket(live: boolean, start?: number) {
  const { provider, symbol, tf } = useApp();
  const [candles, setCandles] = useState<Candle[]>([]),
    [partial, setPartial] = useState<Candle>();
  const [error, setError] = useState(""),
    [attempt, retry] = useState(0),
    [busy, loading] = useState(true);
  useEffect(() => {
    const ctrl = new AbortController();
    let off: (() => void) | undefined;
    setError("");
    loading(true);
    setCandles([]);
    setPartial(undefined);
    const from = !live && start ? start - tfSeconds[tf] * 450 : undefined;
    history(
      provider,
      symbol,
      tf,
      ctrl.signal,
      from,
      from ? Math.min(Date.now() / 1000, from + tfSeconds[tf] * 1800) : undefined,
    )
      .then((bars) => {
        if (ctrl.signal.aborted) return;
        if (!bars.length) throw Error("Không có dữ liệu / Empty history");
        setCandles(bars);
        loading(false);
        if (live && provider !== "csv") {
          off = providers[provider].subscribe(
            symbol,
            tf,
            (c, closed) => {
              if (ctrl.signal.aborted) return;
              setError("");
              if (closed) {
                setPartial((p) => (p && p.time > c.time ? p : undefined));
                setCandles((prev) => {
                  const last = prev.at(-1);
                  if (last && last.time > c.time) return prev;
                  return [...(last?.time === c.time ? prev.slice(0, -1) : prev), c];
                });
              } else setPartial(c);
            },
            (err) => !ctrl.signal.aborted && setError(err.message),
          );
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) {
          loading(false);
          setError(e.message);
        }
      });
    return () => {
      ctrl.abort();
      off?.();
    };
  }, [provider, symbol, tf, live, attempt, start]);
  return {
    candles,
    partial,
    error,
    busy,
    retry: () => retry((i) => i + 1),
  };
}
