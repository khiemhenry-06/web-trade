import type { Candle, Timeframe } from "@/engine/core/types";

export type OnCandle = (candle: Candle, isClosed: boolean) => void;
export type OnError = (error: Error) => void;

/** Candle.time and both inclusive history bounds use UTC seconds. */
export interface DataProvider {
  id: string;
  symbols: string[];
  getHistory(
    symbol: string,
    tf: Timeframe,
    from: number,
    to: number,
    signal?: AbortSignal,
  ): Promise<Candle[]>;
  subscribe(symbol: string, tf: Timeframe, onCandle: OnCandle, onError?: OnError): () => void;
}
