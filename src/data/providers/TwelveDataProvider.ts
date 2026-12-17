import type { Timeframe } from "@/engine/core/types";
import { tfSeconds } from "../sampleGenerator";
import type { DataProvider, OnCandle, OnError } from "./types";
import { proxyBars, twelveSymbols } from "./network";

export class TwelveDataProvider implements DataProvider {
  id = "twelvedata";
  symbols = twelveSymbols;

  async getHistory(symbol: string, tf: Timeframe, from: number, to: number, signal?: AbortSignal) {
    const started = Date.now() / 1000;
    const bars = await proxyBars("/api/twelvedata", symbol, tf, from, to, signal);
    return bars.filter((c) => c.time + tfSeconds[tf] <= started);
  }

  subscribe(symbol: string, tf: Timeframe, emit: OnCandle, report?: OnError) {
    const controller = new AbortController();
    const { signal } = controller;
    const seconds = tfSeconds[tf];
    let timer: ReturnType<typeof setTimeout>;
    let from = Math.floor(Date.now() / 1000 / seconds) * seconds;
    async function poll() {
      if (signal.aborted) return;
      const now = Math.floor(Date.now() / 1000);
      let delay = 15000;
      try {
        const bars = await proxyBars("/api/twelvedata", symbol, tf, from, now, signal);
        if (signal.aborted) return;
        for (const bar of bars) {
          const closed = bar.time + seconds <= now;
          emit(bar, closed);
          from = closed ? bar.time + seconds : bar.time;
        }
      } catch (error) {
        if (signal.aborted) return;
        report?.(error instanceof Error ? error : new Error("Twelve Data"));
        delay = 60000;
      }
      timer = setTimeout(poll, delay);
    }
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }
}
