import { CandlestickSeries, ColorType, createChart, type UTCTimestamp } from "lightweight-charts";
import type { Candle, Timeframe } from "@/engine/core/types";
import { precision } from "./types";

/**
 * An offscreen, synchronous journal capture. Callers give only bars known at the
 * event. The detached chart never changes the visible replay cursor or overlays.
 */
export function captureSnapshot(
  candles: Candle[],
  symbol: string,
  timeframe: Timeframe,
  light: boolean,
): string {
  if (!candles.length) return "";
  const el = document.createElement("div");
  const width = 860,
    height = 430;
  el.style.cssText = "position:fixed;top:0;left:-2000px;pointer-events:none;width:860px;height:430px";
  document.body.appendChild(el);
  try {
    const grid = { color: light ? "#EEF1F6" : "#171D28" };
    const chart = createChart(el, {
      width,
      height,
      autoSize: false,
      handleScroll: false,
      handleScale: false,
      layout: {
        background: { type: ColorType.Solid, color: light ? "#FFFFFF" : "#0B0E14" },
        textColor: light ? "#546881" : "#9AAAC3",
      },
      grid: { horzLines: grid, vertLines: grid },
      rightPriceScale: { scaleMargins: { top: 0.14, bottom: 0.09 } },
      timeScale: { timeVisible: timeframe !== "D1", secondsVisible: false, rightOffset: 6 },
    });
    try {
      const up = "#16C784",
        down = "#EA3943";
      const digits = precision(symbol);
      const series = chart.addSeries(CandlestickSeries, {
        upColor: up,
        downColor: down,
        wickUpColor: up,
        wickDownColor: down,
        borderVisible: false,
        priceFormat: { type: "price", precision: digits, minMove: 10 ** -digits },
      });
      const bars = candles.slice(-100);
      series.setData(
        bars.map(({ time, open, high, low, close }) => ({
          time: (time + 7 * 3600) as UTCTimestamp,
          open,
          high,
          low,
          close,
        })),
      );
      chart
        .timeScale()
        .setVisibleLogicalRange({ from: Math.min(-1, bars.length - 30), to: bars.length + 5 });
      const capture = chart.takeScreenshot();
      const c = capture.getContext("2d");
      if (c) {
        const bar = bars[bars.length - 1];
        c.scale(capture.width / width, capture.height / height);
        c.font = '600 14px "Inter Variable", sans-serif';
        c.fillStyle = light ? "#243451" : "#D4DCEE";
        const stamp = new Date((bar.time + 25200) * 1000).toISOString().slice(0, 16).replace("T", " ");
        c.fillText(
          [symbol, timeframe, stamp + " UTC+7", bar.close.toFixed(digits)].join("   ·   "),
          14,
          25,
        );
      }
      return capture.toDataURL("image/jpeg", 0.84);
    } finally {
      chart.remove();
    }
  } finally {
    el.remove();
  }
}
