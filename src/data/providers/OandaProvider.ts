import type { Candle, Timeframe } from "@/engine/core/types";
import { tfSeconds } from "../sampleGenerator";
import { oandaSymbols, proxyBars } from "./network";
import type { DataProvider, OnCandle, OnError } from "./types";

export class OandaProvider implements DataProvider {
  id = "oanda";
  symbols = oandaSymbols;
  private partial = new Map<string, Candle>();

  async getHistory(symbol: string, tf: Timeframe, from: number, to: number, signal?: AbortSignal) {
    const started = Date.now() / 1000;
    const bars = await proxyBars("/api/oanda/history", symbol, tf, from, to, signal);
    const last = bars.at(-1);
    if (last && last.time + tfSeconds[tf] > started) {
      this.partial.set(symbol + tf, last);
      bars.pop();
    } else if (to >= Math.floor(started) - 1) {
      this.partial.delete(symbol + tf);
    }
    return bars;
  }

  subscribe(symbol: string, tf: Timeframe, emit: OnCandle, report?: OnError) {
    const source = new EventSource("/api/oanda/stream?" + new URLSearchParams({ symbol }));
    const seconds = tfSeconds[tf];
    let bar = this.partial.get(symbol + tf);
    let lastClosed = 0;
    let stopped = false;
    const close = () => {
      if (!bar) return;
      lastClosed = bar.time;
      emit(bar, true);
      bar = undefined;
      this.partial.delete(symbol + tf);
    };
    source.onmessage = (event) => {
      if (stopped) return;
      let tick: { time: number; price?: number };
      try {
        tick = JSON.parse(event.data);
        if (!tick || !Number.isFinite(tick.time)) throw new Error();
      } catch {
        report?.(new Error("Invalid OANDA stream data"));
        return;
      }
      const time = Math.floor(tick.time / seconds) * seconds;
      if (!Number.isFinite(time) || time <= lastClosed || (bar && time < bar.time)) return;
      if (bar && bar.time < time) close();
      const price = tick.price;
      if (!price || !Number.isFinite(price) || price < 0) return; // heartbeat
      bar = bar
        ? {
            ...bar,
            high: Math.max(price, bar.high),
            low: Math.min(price, bar.low),
            close: price,
            volume: bar.volume + 1,
          }
        : {
            time,
            open: price,
            high: price,
            low: price,
            close: price,
            volume: 1,
          };
      this.partial.set(symbol + tf, bar);
      emit(bar, false);
    };
    source.onerror = () => {
      if (!stopped)
        report?.(
          new Error(
            source.readyState === 2
              ? "OANDA • Stream unavailable"
              : "OANDA • Đang kết nối lại / Reconnecting",
          ),
        );
    };
    return () => {
      stopped = true;
      source.close();
    };
  }
}
