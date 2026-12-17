import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineStyle,
  TickMarkType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import type { Candle } from "@/engine/core/types";
import { precision, type ChartProps, type PricePoint } from "./types";
import { AnalysisLayer } from "./primitives/AnalysisLayer";
import { Oscillators } from "./Oscillators";

const up = "#16C784";
const down = "#EA3943";
const pad = (n: number) => String(n).padStart(2, "0");
function tick(time: Time, type?: TickMarkType) {
  const date = new Date((Number(time) + 7 * 3600) * 1000);
  const day = pad(date.getUTCDate()) + "/" + pad(date.getUTCMonth() + 1);
  const clock = pad(date.getUTCHours()) + ":" + pad(date.getUTCMinutes());
  if (type === TickMarkType.Year) return String(date.getUTCFullYear());
  if (type === TickMarkType.Month || type === TickMarkType.DayOfMonth) return day;
  if (type === undefined) return day + "  " + clock;
  return clock;
}
const barData = ({ time, open, high, low, close }: Candle) => ({
  time: time as UTCTimestamp,
  open,
  high,
  low,
  close,
});
const volumeData = (c: Candle) => ({
  time: c.time as UTCTimestamp,
  value: c.volume,
  color: (c.close >= c.open ? up : down) + "55",
});
const skin = (light: boolean) => ({
  layout: {
    background: { type: ColorType.Solid as const, color: light ? "#ffffff" : "#0B0E14" },
    textColor: light ? "#52657C" : "#8996AE",
    panes: { separatorColor: light ? "#DCE3ED" : "#242E41", separatorHoverColor: "#7C5CFF60" },
  },
  grid: {
    vertLines: { color: light ? "#EEF1F6" : "#171D28" },
    horzLines: { color: light ? "#EEF1F6" : "#171D28" },
  },
  rightPriceScale: { borderColor: light ? "#DCE3ED" : "#202835" },
  timeScale: { borderColor: light ? "#DCE3ED" : "#202835" },
});
const priceFormat = (symbol: string) => ({
  type: "price" as const,
  precision: precision(symbol),
  minMove: Math.pow(10, -precision(symbol)),
});

/** The actual candle series only ever contains the prefix released by Replay. */
export class ChartSurface {
  readonly chart: IChartApi;
  readonly prices: ISeriesApi<"Candlestick">;
  readonly layer: AnalysisLayer;
  readonly signals: Oscillators;
  private readonly volume: ISeriesApi<"Histogram">;
  private data: Candle[] = [];
  private scope = "";
  private light: boolean;
  private rangeTimer?: ReturnType<typeof setTimeout>;
  private publish?: ChartProps["onRange"];
  private currentRange?: string;
  private highlightTimer?: ReturnType<typeof setTimeout>;
  private focusPrice = false;

  constructor(
    private element: HTMLElement,
    initial: ChartProps,
    onCrosshair: (c?: Candle) => void,
  ) {
    this.light = initial.light;
    const theme = skin(initial.light);
    const crosshair = { color: "#8092AA99", labelBackgroundColor: "#46536A", style: LineStyle.Dashed };
    this.chart = createChart(element, {
      ...theme,
      autoSize: true,
      layout: {
        ...theme.layout,
        fontFamily: '"JetBrains Mono Variable", ui-monospace, monospace',
        fontSize: initial.compact ? 10 : 11,
      },
      localization: { timeFormatter: (time: Time) => tick(time) },
      crosshair: { mode: CrosshairMode.Normal, vertLine: crosshair, horzLine: crosshair },
      timeScale: {
        ...theme.timeScale,
        timeVisible: initial.timeframe !== "D1",
        secondsVisible: false,
        rightOffset: this.offset(),
        barSpacing: initial.compact ? 8 : 9,
        tickMarkFormatter: tick,
        fixLeftEdge: false,
        minBarSpacing: 1.5,
      },
      rightPriceScale: { ...theme.rightPriceScale, scaleMargins: { top: 0.17, bottom: 0.2 } },
      handleScroll: { vertTouchDrag: false },
      kineticScroll: { touch: true },
    });
    this.prices = this.chart.addSeries(CandlestickSeries, {
      upColor: up,
      downColor: down,
      wickUpColor: up,
      wickDownColor: down,
      borderVisible: false,
      priceLineStyle: LineStyle.Dashed,
      priceFormat: priceFormat(initial.symbol),
    });
    this.volume = this.chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
      priceLineVisible: false,
      lastValueVisible: false,
    });
    this.volume.priceScale().applyOptions({ scaleMargins: { top: 0.87, bottom: 0 } });
    this.layer = new AnalysisLayer(this.chart, this.prices);
    this.prices.attachPrimitive(this.layer);
    this.signals = new Oscillators(this.chart);
    this.chart.subscribeCrosshairMove(({ time, logical }) => {
      if (!this.focusPrice)
        onCrosshair(time && logical != null ? this.data[Number(logical)] : undefined);
    });
    this.chart.timeScale().subscribeVisibleTimeRangeChange(() => this.reportRange());
  }

  private reportRange() {
    if (!this.publish || this.rangeTimer !== undefined) return;
    this.rangeTimer = setTimeout(() => {
      this.rangeTimer = undefined;
      const span = this.chart.timeScale().getVisibleRange();
      if (!span || typeof span.from !== "number" || typeof span.to !== "number") return;
      const key = this.scope + "/" + span.from + "/" + span.to;
      if (this.currentRange !== key) {
        this.currentRange = key;
        this.publish?.({ from: span.from, to: span.to });
      }
    }, 135);
  }

  private offset() {
    return this.element.clientWidth < 500 ? 5 : 10;
  }

  update(props: ChartProps) {
    this.updateData(props);
    this.signals.update(props);
    this.layer.update(props);
  }

  private updateData(props: ChartProps) {
    const { candles, symbol, timeframe, light } = props;
    if (this.light !== light) {
      this.chart.applyOptions(skin(light));
      this.light = light;
    }
    if (!this.publish && props.onRange) this.currentRange = undefined;
    this.publish = props.onRange;
    const scope = symbol + "/" + timeframe + "/" + candles[0]?.time;
    const changed = this.scope !== scope;
    if (changed) {
      this.prices.applyOptions({ priceFormat: priceFormat(symbol) });
      this.chart.timeScale().applyOptions({ timeVisible: timeframe !== "D1" });
      this.scope = scope;
    }
    if (candles === this.data && !changed) return;
    const previous = this.data;
    const n = previous.length;
    const delta = candles.length - n;
    const tail = previous[n - 1];
    const incremental =
      !changed &&
      n > 0 &&
      delta >= 0 &&
      delta < 50 &&
      tail.time === candles[n - 1]?.time &&
      previous[0] === candles[0];
    this.data = candles;
    if (incremental) {
      // A live provider may close the old bar and open the new bar together.
      const start = tail === candles[n - 1] && delta > 0 ? n : n - 1;
      for (let i = start; i < candles.length; i++) {
        this.prices.update(barData(candles[i]));
        this.volume.update(volumeData(candles[i]));
      }
    } else {
      this.prices.setData(candles.map(barData));
      this.volume.setData(candles.map(volumeData));
      if (changed || !n) this.reset();
      else if (delta !== 0 && candles.length) this.tail();
    }
    if (this.currentRange === undefined) this.reportRange();
  }

  private tail() {
    this.chart.timeScale().applyOptions({ rightOffset: this.offset() });
    this.chart.timeScale().scrollToPosition(this.offset(), false);
  }

  reset() {
    if (!this.data.length) return;
    this.chart.priceScale("right").applyOptions({ autoScale: true });
    const visible = Math.max(30, Math.round((this.element.clientWidth - 70) / 8.2));
    const to = this.data.length - 1 + this.offset();
    this.chart.timeScale().setVisibleLogicalRange({ from: to - visible, to });
  }

  focus(time: number) {
    if (!this.data.length) return;
    const scale = this.chart.timeScale();
    const logical = this.data.findIndex((c) => c.time >= time);
    if (logical < 0) return;
    const range = scale.getVisibleLogicalRange();
    const span = range ? Math.max(16, Math.round(range.to - range.from)) : 80;
    const to = Math.min(this.data.length - 1 + this.offset(), logical + Math.round(span * 0.45));
    scale.setVisibleLogicalRange({ from: to - span, to });
    clearTimeout(this.highlightTimer);
    this.highlightTimer = setTimeout(() => {
      if (this.data[logical]?.time !== time) return;
      this.focusPrice = true;
      this.chart.setCrosshairPosition(this.data[logical].close, time as UTCTimestamp, this.prices);
      this.focusPrice = false;
    }, 35);
  }

  point(x: number, y: number, snap = false): PricePoint | undefined {
    const pane = this.chart.paneSize(0);
    if (x < 0 || x > pane.width || y < 0 || y > pane.height) return;
    const k = this.chart.timeScale().coordinateToLogical(x);
    const price = this.prices.coordinateToPrice(y);
    if (price === null || k === null || !this.data.length) return;
    const bar = this.data[Math.min(this.data.length - 1, Math.max(0, Math.round(k)))];
    if (!bar) return;
    const values = [bar.open, bar.high, bar.low, bar.close];
    const nearest = values.reduce((a, b) => (Math.abs(a - price) <= Math.abs(b - price) ? a : b));
    return { time: bar.time, price: snap ? nearest : price };
  }

  screenshot() {
    return this.chart.takeScreenshot().toDataURL("image/jpeg", 0.86);
  }

  destroy() {
    clearTimeout(this.rangeTimer);
    clearTimeout(this.highlightTimer);
    this.chart.remove();
  }
}
