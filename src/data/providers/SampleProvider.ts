import type { Candle, Timeframe } from "@/engine/core/types";
import { getSample, seeded, tfSeconds } from "../sampleGenerator";
import type { DataProvider, OnCandle } from "./types";

/** Offline demonstration only. Live mode compresses a candle into 8 ticks. */
export class SampleProvider implements DataProvider {
  id = "sample";
  symbols = ["XAU/USD"];

  async getHistory(symbol: string, tf: Timeframe, from: number, to: number, signal?: AbortSignal) {
    signal?.throwIfAborted();
    if (!this.symbols.includes(symbol)) throw new Error("Unknown sample symbol");
    return getSample(tf).filter((c) => c.time >= from && c.time <= to);
  }

  subscribe(symbol: string, tf: Timeframe, emit: OnCandle) {
    if (!this.symbols.includes(symbol)) throw new Error("Unknown sample symbol");
    const bars = getSample(tf);
    const seconds = tfSeconds[tf];
    const random = seeded(731791);
    let bar: Candle = bars[bars.length - 1];
    let tick = 0;
    const timer = setInterval(() => {
      if (tick === 0) {
        let time = bar.time + seconds;
        while ([0, 6].includes(new Date(time * 1000).getUTCDay())) time += 86400;
        const open = bar.close;
        bar = { time, open, low: open, high: open, close: open, volume: 0 };
      }
      const delta = (random() + random() - 1) * 0.59 * Math.sqrt(seconds / 60);
      const close = Math.round((bar.close + delta) * 100) / 100;
      bar = {
        ...bar,
        close,
        low: Math.min(bar.low, close),
        high: Math.max(bar.high, close),
        volume: bar.volume + Math.floor(((5 + random() * 24) * seconds) / 60),
      };
      tick = (tick + 1) % 8;
      emit(bar, tick === 0);
    }, 750);
    return () => clearInterval(timer);
  }
}
