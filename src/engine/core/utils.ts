import type {
  AnalysisContext,
  Candle,
  Drawing,
  ExplainEvent,
  Local,
  MethodGroup,
  MethodModule,
  MethodResult,
  ParamSchema,
  Point,
  Side,
} from "./types";
import { shared } from "./zones";
import { clamp } from "./math";
export const L = (vi: string, en = vi): Local => ({ vi, en });
export const fmt = (v: number, precision = Math.abs(v) < 10 ? 5 : 2) =>
  Number(v.toFixed(precision)).toString();
export const num = (
  key: string,
  vi: string,
  en: string,
  value: number,
  min: number,
  max: number,
  step = 1,
): ParamSchema => ({ key, label: L(vi, en), default: value, min, max, step });
export const select = (key: string, vi: string, en: string, options: string[]): ParamSchema => ({
  key,
  label: L(vi, en),
  options,
  default: options[0],
});
export const green = "#16C784",
  red = "#EA3943",
  blue = "#459AFF",
  gold = "#F5C542",
  purple = "#AF8EFF",
  orange = "#FB9946",
  cyan = "#00D4FF",
  gray = "#95A3BD";
export const sideColor = (side: Side) => (side === "BUY" ? green : red);
export const dir = (d: number): Side => (d > 0 ? "BUY" : "SELL");
export const last = <T>(xs: T[], back = 0) => xs[xs.length - back - 1];
export const pt = (c: Candle, price = c.close): Point => ({ time: c.time, price });
export const result = (): MethodResult => ({ drawings: [], events: [], signals: [], observations: [] });

export class Analysis {
  readonly r = result();
  readonly bar: Candle;
  readonly prev: Candle;
  readonly n: number;
  readonly i: number;
  readonly a: number;
  readonly close: number;
  readonly values: Record<string, string | number> = {};
  constructor(
    readonly candles: Candle[],
    readonly ctx: AnalysisContext,
    readonly methodId: string,
    params: ParamSchema[],
  ) {
    this.n = candles.length;
    this.i = this.n - 1;
    this.bar = candles[this.i];
    this.prev = candles[this.i - 1] ?? this.bar;
    this.close = this.bar.close;
    this.a =
      ctx.atr > 0
        ? ctx.atr
        : Math.max(this.bar.high - this.bar.low, Math.abs(this.close) * 0.0001, 1e-10);
    for (const p of params) {
      const input = ctx.params[p.key] ?? p.default;
      if (p.options) this.values[p.key] = p.options.includes(String(input)) ? String(input) : p.default;
      else {
        const v = Number(input);
        this.values[p.key] = Number.isFinite(v)
          ? clamp(p.step === 1 ? Math.round(v) : v, p.min, p.max)
          : p.default;
      }
    }
  }
  get pivots() {
    return shared(this.candles, this.ctx, this.methodId).swings;
  }
  get zones() {
    return shared(this.candles, this.ctx, this.methodId).zones;
  }
  get closes() {
    return this.candles.map((c) => c.close);
  }
  val(key: string) {
    return Number(this.values[key]);
  }
  event(type: string, text: Local, side?: Side, extra: ExplainEvent["data"] = {}, at = this.i) {
    this.r.events.push({
      type,
      time: this.candles[at].time,
      data: { price: this.candles[at].close, ...extra },
      text,
      side,
    });
  }
  draw(
    type: Drawing["type"],
    points: Point[],
    label: Local,
    color: string,
    detail: Local,
    props: Partial<Drawing> = {},
  ) {
    if (this.ctx.fast || !points.length || points.some((p) => !Number.isFinite(p.price))) return;
    this.r.drawings.push({ type, points, label, color, detail, ...props });
  }
  line(
    from: number,
    price: number,
    label: Local,
    color: string,
    detail: Local,
    dashed = true,
    to = this.i,
    endPrice = price,
  ) {
    if (!this.ctx.fast)
      this.draw(
        "line",
        [pt(this.candles[Math.max(0, from)], price), pt(this.candles[to], endPrice)],
        label,
        color,
        detail,
        { dashed },
      );
  }
  zone(
    from: number,
    low: number,
    high: number,
    label: Local,
    color: string,
    detail: Local,
    props: Partial<Drawing> = {},
    to = this.i,
  ) {
    if (!this.ctx.fast)
      this.draw(
        "zone",
        [pt(this.candles[Math.max(0, from)], low), pt(this.candles[to], high)],
        label,
        color,
        detail,
        props,
      );
  }
  marker(index: number, price: number, label: Local, color: string, detail: Local) {
    if (!this.ctx.fast) this.draw("marker", [pt(this.candles[index], price)], label, color, detail);
  }
  series(
    values: number[],
    label: string,
    color: string,
    detail: Local,
    pane?: string,
    levels?: number[],
    histogram = false,
  ) {
    if (this.ctx.fast) return;
    const points: Point[] = [];
    for (let j = 0; j < values.length; j++)
      if (Number.isFinite(values[j])) points.push(pt(this.candles[j], values[j]));
    this.draw(histogram ? "histogram" : "series", points, L(label), color, detail, { pane, levels });
  }
  watch(side: Side, low: number, high: number, label: Local, detail: Local, touches?: number) {
    this.r.observations.push({ side, low, high, label, detail, touches });
  }
  signal(side: Side, strength: number, label: Local, explain: Local, invalidation?: number) {
    const d = side === "BUY" ? 1 : -1;
    const edge = invalidation ?? (d === 1 ? this.bar.low : this.bar.high);
    const risk = Math.max(this.a * 0.5, (this.close - edge) * d + 0.5 * this.a);
    this.r.signals.push({
      side,
      strength: clamp(strength),
      reasons: [{ label, explain }],
      suggestedSL: this.close - d * risk,
      suggestedTP: [1, 2, 3].map((rr) => this.close + d * rr * risk),
    });
  }
  indicate(
    type: string,
    side: Side,
    label: Local,
    detail: Local,
    strength = 0.75,
    invalidation?: number,
    extra: ExplainEvent["data"] = {},
  ) {
    this.event(type, detail, side, extra);
    this.signal(side, strength, label, detail, invalidation);
  }
}
export function method(
  id: string,
  group: MethodGroup,
  name: Local,
  level: MethodModule["level"],
  params: ParamSchema[],
  run: (x: Analysis) => void,
  beta = group === "G",
): MethodModule {
  return {
    id,
    group,
    name,
    level,
    params,
    beta,
    analyze(c, ctx) {
      if (c.length === 0) return result();
      const x = new Analysis(c, ctx, id, params);
      run(x);
      return x.r;
    },
  };
}
