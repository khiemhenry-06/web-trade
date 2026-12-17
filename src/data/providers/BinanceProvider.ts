import type { Candle, Timeframe } from "@/engine/core/types";
import { tfSeconds } from "../sampleGenerator";
import type { DataProvider, OnCandle, OnError } from "./types";
import { binanceIntervals, loadJson, validCandle } from "./network";

export class BinanceProvider implements DataProvider {
  id = "binance";
  symbols = ["BTCUSDT", "ETHUSDT", "PAXGUSDT"];

  async getHistory(symbol: string, tf: Timeframe, from: number, to: number, signal?: AbortSignal) {
    if (!this.symbols.includes(symbol)) throw new Error("Unknown Binance symbol");
    const result: Candle[] = [];
    const end = Math.floor(Math.min(to, Date.now() / 1000 - tfSeconds[tf]));
    if (!Number.isSafeInteger(Math.ceil(from)) || !Number.isSafeInteger(end) || from < 0)
      throw new Error("Invalid range");
    let cursor = Math.ceil(from);
    while (cursor <= end) {
      const query = new URLSearchParams({
        symbol,
        interval: binanceIntervals[tf],
        limit: "1000",
        startTime: String(cursor * 1000),
        endTime: String(end * 1000),
      });
      const rows = await loadJson("https://api.binance.com/api/v3/klines?" + query, signal);
      if (!Array.isArray(rows)) throw new Error("Invalid Binance data");
      const previous = cursor;
      for (const row of rows) {
        const [time, open, high, low, close, volume] = row.slice(0, 6).map(Number);
        const bar = { time: time / 1000, open, high, low, close, volume };
        if (!validCandle(bar)) throw new Error("Invalid Binance OHLCV");
        if (bar.time >= cursor && bar.time <= end) {
          result.push(bar);
          cursor = bar.time + tfSeconds[tf];
        }
      }
      if (rows.length < 1000 || cursor <= previous) break;
    }
    return result;
  }

  subscribe(symbol: string, tf: Timeframe, emit: OnCandle, report?: OnError) {
    if (!this.symbols.includes(symbol)) throw new Error("Unknown Binance symbol");
    let timer: ReturnType<typeof setTimeout>;
    let socket: WebSocket;
    let delay = 1000;
    let lastClosed = 0;
    const firstOpen = Math.floor(Date.now() / 1000 / tfSeconds[tf]) * tfSeconds[tf];
    const controller = new AbortController();
    const { signal } = controller;
    const connect = () => {
      if (signal.aborted) return;
      socket = new WebSocket(
        "wss://stream.binance.com:9443/ws/" + symbol.toLowerCase() + "@kline_" + binanceIntervals[tf],
      );
      socket.onmessage = (event) => {
        if (signal.aborted) return;
        try {
          const { k } = JSON.parse(event.data);
          const bar = {
            time: k.t / 1000,
            open: +k.o,
            high: +k.h,
            low: +k.l,
            close: +k.c,
            volume: +k.v,
          };
          if (!validCandle(bar) || typeof k.x !== "boolean") throw new Error();
          if (bar.time <= lastClosed) return;
          delay = 1000;
          if (k.x) lastClosed = bar.time;
          emit(bar, k.x);
        } catch {
          report?.(new Error("Invalid Binance stream data"));
        }
      };
      socket.onerror = () => socket.close();
      socket.onclose = () => {
        if (signal.aborted) return;
        report?.(new Error("Binance • Đang kết nối lại / Reconnecting"));
        timer = setTimeout(async () => {
          if (lastClosed || firstOpen + tfSeconds[tf] <= Date.now() / 1000) {
            try {
              const missing = await this.getHistory(
                symbol,
                tf,
                lastClosed ? lastClosed + tfSeconds[tf] : firstOpen,
                Math.floor(Date.now() / 1000),
                signal,
              );
              if (signal.aborted) return;
              for (const bar of missing) {
                emit(bar, true);
                lastClosed = bar.time;
              }
            } catch {
              if (!signal.aborted) report?.(new Error("Binance • Dữ liệu gián đoạn / Data gap"));
            }
          }
          connect();
        }, delay);
        delay = Math.min(delay * 2, 30000);
      };
    };
    connect();
    return () => {
      controller.abort();
      clearTimeout(timer);
      socket.close();
    };
  }
}
