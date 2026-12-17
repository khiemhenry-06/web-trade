import type { IChartApi, ISeriesApi, Logical, UTCTimestamp } from "lightweight-charts";
import type { ChartProps, PricePoint } from "../types";
import { precision } from "../types";

export type XY = { x: number; y: number };
export type Bounds = { l: number; r: number; t: number; b: number };
export type Tip = { title: string; detail: string; color: string; id?: string; handle?: "sl" | "tp" };
export type Hit = { info: Tip; bounds: Bounds; near?: (x: number, y: number) => boolean };

export function testHits(hits: Hit[], x: number, y: number, filter?: (info: Tip) => boolean) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const {
      bounds: { l, r, t, b },
      info,
      near,
    } = hits[i];
    if (x < l || x > r || y < t || y > b || (filter && !filter(info))) continue;
    if (!near || near(x, y)) return info;
  }
}

/** Squared segment distance, including vertical and zero-length lines. */
export function lineDistance(x: number, y: number, a: XY, b: XY) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return (x - a.x - k * dx) ** 2 + (y - a.y - k * dy) ** 2;
}

export const bound = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const readable: Record<string, string> = {
  "#16C784": "#008455",
  "#EA3943": "#C11C3A",
  "#459AFF": "#1556BD",
  "#F5C542": "#875A00",
  "#AF8EFF": "#6941BD",
  "#FB9946": "#9B4803",
  "#00D4FF": "#006C89",
  "#95A3BD": "#485870",
  "#9D84FF": "#583CCD",
};

export class Plot {
  readonly hits: Hit[] = [];
  readonly labels: Bounds[] = [];
  readonly vi: boolean;
  readonly digits: number;
  private readonly xs = new Map<number, number>();
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly width: number,
    readonly height: number,
    readonly props: ChartProps,
    private readonly chart: IChartApi,
    private readonly prices: ISeriesApi<"Candlestick">,
  ) {
    this.vi = props.lang === "vi";
    this.digits = precision(props.symbol);
    this.labels.push({ l: 0, t: 0, r: width - 5, b: width < 620 ? 42 : 28 });
  }

  x(time: number) {
    const cached = this.xs.get(time);
    if (cached !== undefined) return cached;
    const scale = this.chart.timeScale();
    const ts = time as UTCTimestamp;
    const exact = scale.timeToCoordinate(ts);
    if (exact !== null) {
      this.xs.set(time, exact);
      return exact;
    }
    const nearest = scale.timeToIndex(ts, true);
    return nearest === null ? NaN : Number(scale.logicalToCoordinate(Number(nearest) as Logical));
  }

  y(price: number) {
    return this.prices.priceToCoordinate(price) ?? NaN;
  }
  project(p: PricePoint): XY {
    return { x: this.x(p.time), y: this.y(p.price) };
  }
  fg(color: string) {
    return this.props.light
      ? readable[color.toUpperCase()] || color
      : color.toUpperCase() === "#EA3943"
        ? "#FF6773"
        : color;
  }

  hit(info: Tip, x: number, y: number, x2: number, y2: number, pad = 1, near?: Hit["near"]) {
    this.hits.push({
      info,
      bounds: {
        l: Math.min(x, x2) - pad,
        r: Math.max(x, x2) + pad,
        t: Math.min(y, y2) - pad,
        b: Math.max(y, y2) + pad,
      },
      near,
    });
  }

  stroke(a: XY, b: XY, info: Tip, dashed = false, width = 1, alpha = 1) {
    if (
      Math.min(a.x, b.x) > this.width ||
      Math.max(a.x, b.x) < 0 ||
      Math.min(a.y, b.y) > this.height ||
      Math.max(a.y, b.y) < 0
    )
      return;
    const c = this.ctx;
    c.save();
    c.strokeStyle = this.fg(info.color);
    c.lineWidth = width;
    c.globalAlpha *= alpha;
    if (dashed) c.setLineDash([5, 4]);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    c.restore();
    this.hit(info, a.x, a.y, b.x, b.y, 5, (x, y) => lineDistance(x, y, a, b) <= 25);
  }

  area(x: number, y: number, x2: number, y2: number, info: Tip, opacity: number) {
    const c = this.ctx;
    c.save();
    c.fillStyle = info.color;
    c.globalAlpha *= opacity;
    c.fillRect(x, y, x2 - x, y2 - y);
    c.restore();
    this.hit(info, x, y, x2, y2);
  }

  dot(x: number, y: number, color: string, r = 3) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  /** Text is clamped to the pane and competing automatic labels never overwrite it. */
  tag(
    x: number,
    y: number,
    info: Tip,
    options: {
      label?: string;
      align?: "left" | "center" | "right";
      force?: boolean;
      compact?: boolean;
      scale?: number;
    } = {},
  ) {
    if (y < -5 || y > this.height + 5 || this.width < 32) return false;
    const c = this.ctx;
    const { label = info.title, align = "left", compact = false, scale = 1 } = options;
    const size = (compact ? 10 : 11) * scale;
    c.font = "600 " + size + 'px "Inter Variable", sans-serif';
    const pad = compact ? 4 : 6;
    const w = Math.min(
      c.measureText(label).width + 2 * pad,
      this.width - 10,
      Math.max(118, this.width * 0.45),
    );
    const h = size + 7;
    const l = bound(x - (align === "right" ? w : align === "center" ? w / 2 : 0), 4, this.width - w - 4);
    const t = bound(y - h / 2, 3, this.height - h - 3);
    const r = l + w,
      b = t + h;
    if (
      !options.force &&
      this.labels.some((k) => k.l < r + 3 && k.r > l - 3 && k.t < b + 2 && k.b > t - 2)
    )
      return false;
    this.labels.push({ l, r, t, b });
    c.save();
    c.beginPath();
    c.roundRect(l, t, w, h, 4);
    c.fillStyle = this.props.light ? "#FFFFFFF2" : "#0C111CF2";
    c.fill();
    c.fillStyle = info.color + "20";
    c.fill();
    if (!compact) {
      c.strokeStyle = info.color + "66";
      c.lineWidth = 0.7;
      c.stroke();
    }
    c.fillStyle = this.fg(info.color);
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.fillText(label, l + pad, t + h / 2 + 0.5, w - 2 * pad);
    c.restore();
    this.hit(info, l, t, r, b);
    return true;
  }
}
