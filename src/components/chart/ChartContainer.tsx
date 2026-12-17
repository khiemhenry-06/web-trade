"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Scan } from "lucide-react";
import type { Candle } from "@/engine/core/types";
import { ChartSurface } from "./ChartSurface";
import { useDrawing } from "../drawing/useDrawing";
import { precision, type ChartHandle, type ChartProps } from "./types";
import styles from "./chart.module.css";

export type { ChartHandle, ChartProps } from "./types";

function Quote({ bar, symbol, timeframe }: { bar: Candle; symbol: string; timeframe: string }) {
  const digits = precision(symbol);
  const diff = bar.close - bar.open;
  const percent = (diff / bar.open) * 100;
  const color = diff >= 0 ? "var(--buy)" : "var(--sell)";
  const sign = diff > 0 ? "+" : "";
  return (
    <div className={styles.legend}>
      <span className={styles.symbol}>
        {symbol.replace(/_/g, "/").replace(/^([A-Z]+)USDT$/, "$1/USDT")} <span>· {timeframe}</span>
      </span>
      <span className={styles.ohlc}>
        {(
          [
            ["O", bar.open],
            ["H", bar.high],
            ["L", bar.low],
            ["C", bar.close],
          ] as const
        ).map(([name, value]) => (
          <span key={name}>
            {name} <b style={{ color }}>{value.toFixed(digits)}</b>
          </span>
        ))}
      </span>
      <span className={styles.change} style={{ color }}>
        {sign}
        {diff.toFixed(digits)} ({sign}
        {percent.toFixed(2)}%)
      </span>
    </div>
  );
}

const Session = forwardRef<ChartHandle, ChartProps>(function Session(props, ref) {
  const { candles, symbol, timeframe, lang, compact } = props;
  const element = useRef<HTMLDivElement>(null);
  const surface = useRef<ChartSurface | null>(null);
  const initial = useRef(props);
  const [hover, setHover] = useState<Candle>();
  const latest = candles.at(-1);
  const bar =
    hover && latest && hover.time < latest.time && hover.time >= candles[0].time ? hover : latest;

  useLayoutEffect(() => {
    const chart = new ChartSurface(element.current!, initial.current, setHover);
    surface.current = chart;
    return () => {
      surface.current = null;
      chart.destroy();
    };
  }, []);
  useLayoutEffect(() => {
    surface.current?.update(props);
  });
  useImperativeHandle(
    ref,
    () => ({
      screenshot: () => surface.current?.screenshot() || "",
      focus: (time) => surface.current?.focus(time),
      reset: () => surface.current?.reset(),
    }),
    [],
  );

  const { handlers, toolbar, contents } = useDrawing(props, surface);
  const reset = lang === "vi" ? "Về nến mới nhất" : "Reset chart";
  return (
    <div className={styles.chart} data-chart data-compact={!!compact}>
      {toolbar}
      <div className={styles.viewport}>
        <div
          ref={element}
          className={styles.canvas}
          {...handlers}
          onPointerLeave={() => {
            setHover(undefined);
            handlers.onPointerLeave();
          }}
        />
        {bar ? (
          <Quote {...{ bar, symbol, timeframe }} />
        ) : (
          <div className={styles.empty}>
            {lang === "vi" ? "Đang chờ dữ liệu nến" : "Waiting for candles"}
          </div>
        )}
        {!compact && (
          <button
            type="button"
            onClick={() => surface.current?.reset()}
            className={styles.reset}
            title={reset}
            aria-label={reset}
          >
            <Scan size={16} />
          </button>
        )}
        {contents}
      </div>
    </div>
  );
});
const ChartContainer = forwardRef<ChartHandle, ChartProps>(function ChartContainer(props, ref) {
  return <Session key={props.symbol + "/" + props.timeframe} {...props} ref={ref} />;
});
export default ChartContainer;
