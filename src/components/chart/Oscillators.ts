import {
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type IPrimitivePaneView,
  type ISeriesApi,
  type ISeriesPrimitive,
  type UTCTimestamp,
} from "lightweight-charts";
import type { Drawing } from "@/engine/core/types";
import type { ChartProps } from "./types";
import type { Tip } from "./primitives/Plot";

type OscillatorSeries = ISeriesApi<"Line"> | ISeriesApi<"Histogram">;

class ValueBadge implements ISeriesPrimitive {
  private readonly views: IPrimitivePaneView[] = [
    {
      renderer: () => ({
        draw: (target) =>
          target.useMediaCoordinateSpace(({ context: c, mediaSize: size }) => {
            const item = this.owner.drawing;
            const point = item.points.at(-1);
            if (!point) return;
            const label =
              item.label[this.owner.lang] +
              "   " +
              point.price.toLocaleString("en-US", { maximumFractionDigits: 3 });
            c.save();
            c.font = '600 10.5px "JetBrains Mono Variable", monospace';
            const width = Math.min(size.width - 20, c.measureText(label).width + 17);
            if (width > 20) {
              c.fillStyle = this.owner.light ? "#FFFFFFE8" : "#0B0E14E8";
              c.fillRect(8, 5, width, 17);
              c.fillStyle = item.color;
              c.fillRect(10, 8, 3, 11);
              c.fillStyle = this.owner.light ? "#37435A" : "#C1CBE2";
              c.fillText(label, 18, 17, width - 12);
            }
            c.restore();
          }),
      }),
    },
  ];
  constructor(private owner: Oscillator) {}
  paneViews() {
    return this.views;
  }
}

class Oscillator {
  readonly series: OscillatorSeries;
  drawing: Drawing;
  lang: ChartProps["lang"] = "vi";
  light = false;
  constructor(
    chart: IChartApi,
    drawing: Drawing,
    readonly index: number,
    leading: boolean,
  ) {
    this.drawing = drawing;
    const common = { color: drawing.color, priceLineVisible: false, lastValueVisible: false };
    this.series =
      drawing.type === "histogram"
        ? chart.addSeries(HistogramSeries, common, index)
        : chart.addSeries(LineSeries, { ...common, lineWidth: 1, crosshairMarkerRadius: 3 }, index);
    if (leading) {
      this.series.attachPrimitive(new ValueBadge(this));
      this.series.priceScale().applyOptions({ scaleMargins: { top: 0.24, bottom: 0.12 } });
    }
    for (const price of drawing.levels ?? []) {
      this.series.createPriceLine({
        price,
        color: "#7E88A985",
        lineStyle: LineStyle.Dashed,
        lineWidth: 1,
        axisLabelVisible: false,
      });
    }
  }
  sync(drawing: Drawing, props: ChartProps) {
    this.lang = props.lang;
    this.light = props.light;
    const old = this.drawing;
    this.drawing = drawing;
    const end = props.candles.at(-1)?.time ?? -Infinity;
    const points = drawing.points;
    const make = ({ price, time }: Drawing["points"][number]) => ({
      time: time as UTCTimestamp,
      value: price,
      ...(drawing.type === "histogram" ? { color: price >= 0 ? "#16C78497" : "#EA3943A1" } : {}),
    });
    const prev = old.points.at(-1);
    const last = points.at(-1);
    if (
      prev &&
      last &&
      prev.time < last.time &&
      last.time <= end &&
      old.points.length + 1 === points.length &&
      points.at(-2)?.time === prev.time &&
      points.at(-2)?.price === prev.price &&
      old.points[0].time === points[0].time
    ) {
      this.series.update(make(last));
    } else {
      this.series.setData(points.filter((q) => q.time <= end).map(make));
    }
  }

  tip(price?: number): Tip {
    const value =
      price == null ? "" : "   " + price.toLocaleString("en-US", { maximumFractionDigits: 5 });
    return {
      title: this.drawing.label[this.lang] + value,
      detail: this.drawing.detail[this.lang],
      color: this.drawing.color,
    };
  }
}

/** LWC aligns these panes to the candle time scale, including when the chart is resized. */
export class Oscillators {
  private sets: Oscillator[] = [];
  private schema = "";
  private reference?: Drawing[];
  private displayKey = "";
  constructor(private chart: IChartApi) {}
  update(props: ChartProps) {
    const key = props.lang + props.light + props.hidden;
    if (props.drawings === this.reference && this.displayKey === key) return;
    this.reference = props.drawings;
    this.displayKey = key;
    const series = props.hidden
      ? []
      : props.drawings.filter(
          (d) => d.pane && d.points.length && (d.type === "series" || d.type === "histogram"),
        );
    const schema = series.map((d) => [d.type, d.pane, d.color, d.levels?.join(",")].join("/")).join("|");
    if (schema !== this.schema) {
      for (const item of this.sets.slice().reverse()) this.chart.removeSeries(item.series);
      const groups = new Map<string, number>();
      this.sets = series.map((d) => {
        const index = groups.get(d.pane!) ?? groups.size + 1;
        const leading = !groups.has(d.pane!);
        groups.set(d.pane!, index);
        return new Oscillator(this.chart, d, index, leading);
      });
      this.chart
        .panes()
        .forEach((pane, i) => pane.setStretchFactor(i === 0 ? Math.max(3, groups.size) : 1));
      this.schema = schema;
    }
    this.sets.forEach((item, i) => item.sync(series[i], props));
  }

  at(x: number, y: number) {
    if (!this.sets.length) return;
    const panes = this.chart.panes();
    const time = this.chart.timeScale().coordinateToTime(x);
    let top = panes[0].getHeight() + 1;
    for (let i = 1; i < panes.length; i++) {
      const bottom = top + panes[i].getHeight();
      if (y >= top && y <= bottom) {
        const group = this.sets.filter((k) => k.index === i);
        if (x <= 140 && y < top + 24) return group[0]?.tip();
        if (!time) return;
        for (const item of group) {
          const p = item.drawing.points.find((q) => q.time === time);
          if (!p) continue;
          const iy = item.series.priceToCoordinate(p.price);
          if (iy == null) continue;
          if (Math.abs(iy + top - y) < 7) return item.tip(p.price);
          if (item.drawing.type === "histogram") {
            const zero = item.series.priceToCoordinate(0);
            if (zero != null && (iy + top - y) * (zero + top - y) <= 0) return item.tip(p.price);
          }
        }
        return;
      }
      top = bottom + 1;
    }
  }
}
