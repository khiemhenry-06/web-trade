import type {
  IChartApi,
  IPrimitivePaneView,
  ISeriesApi,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  Logical,
} from "lightweight-charts";
import type { ChartProps, ManualPosition } from "../types";
import { Plot, testHits, type Hit, type Tip } from "./Plot";
import { ZonePrimitive } from "./ZonePrimitive";
import { commentBubble, engineShape } from "./LabelPrimitive";
import { positionBox } from "./PositionBox";
import { userShape } from "../../drawing/tools/render";
import type { Annotation } from "../../drawing/tools/model";

/** A batched primitive shares one coordinate cache across all visible drawings. */
export class AnalysisLayer implements ISeriesPrimitive {
  private props?: ChartProps;
  private requestUpdate?: () => void;
  private frame = 0;
  private zones = new ZonePrimitive();
  private readonly motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private hits: Hit[] = [];
  private preview?: ManualPosition;
  private marks: Annotation[] = [];
  private draft?: Annotation;
  private readonly views: IPrimitivePaneView[] = [
    {
      renderer: () => ({
        draw: (target) =>
          target.useMediaCoordinateSpace(({ context, mediaSize }) => {
            const props = this.props;
            this.hits = [];
            if (!props?.candles.length || mediaSize.width < 40 || mediaSize.height < 32) return;
            const plot = new Plot(
              context,
              mediaSize.width,
              mediaSize.height,
              props,
              this.chart,
              this.prices,
            );
            this.paint(plot);
            this.hits = plot.hits;
          }),
      }),
    },
  ];
  constructor(
    private chart: IChartApi,
    private prices: ISeriesApi<"Candlestick">,
  ) {}
  attached({ requestUpdate }: SeriesAttachedParameter) {
    this.requestUpdate = requestUpdate;
  }
  detached() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.requestUpdate = undefined;
  }
  paneViews() {
    return this.views;
  }
  autoscaleInfo(_start: Logical, end: Logical) {
    const props = this.props;
    if (!props || end < props.candles.length - 2) return null;
    const trade = props.manual || (!props.hidden && props.setup);
    if (!trade) return null;
    const levels =
      "tp" in trade
        ? [trade.entry, trade.sl, trade.tp]
        : [trade.entry, trade.sl, trade.tp1, trade.tp2, trade.tp3];
    return { priceRange: { minValue: Math.min(...levels), maxValue: Math.max(...levels) } };
  }
  update(props: ChartProps) {
    const prev = this.props;
    this.props = props;
    if (props.drawings !== prev?.drawings || props.hidden !== prev?.hidden) {
      this.zones.update(props.hidden ? [] : props.drawings, performance.now());
    }
    if (
      prev &&
      prev.candles === props.candles &&
      prev.drawings === props.drawings &&
      prev.manual === props.manual &&
      prev.setup === props.setup &&
      prev.lang === props.lang &&
      prev.hidden === props.hidden &&
      prev.bubble === props.bubble &&
      prev.light === props.light
    )
      return;
    this.requestUpdate?.();
  }
  setPreview(value?: ManualPosition) {
    this.preview = value;
    this.requestUpdate?.();
  }
  setDrawings(marks: Annotation[]) {
    this.marks = marks;
    this.requestUpdate?.();
  }
  setDraft(draft?: Annotation) {
    this.draft = draft;
    this.requestUpdate?.();
  }
  at(x: number, y: number, filter?: (info: Tip) => boolean) {
    return testHits(this.hits, x, y, filter);
  }
  private paint(p: Plot) {
    const { lang, drawings, bubble, manual, hidden } = p.props;
    const now = performance.now();
    const setup = hidden ? undefined : p.props.setup;
    let animating = false;
    if (!hidden) {
      const shapes = drawings.filter((d) => !d.pane && d.points.length);
      const priority = (type: string) =>
        ({ session: 0, cloud: 1, profile: 2, zone: 3, box: 3, series: 4, marker: 6 })[type] ?? 5;
      shapes.sort((a, b) => priority(a.type) - priority(b.type));
      for (const d of shapes) {
        const tip = { title: d.label[lang], detail: d.detail[lang], color: d.color };
        if (d.type === "zone" || d.type === "session" || d.type === "box") {
          animating = this.zones.draw(p, d, tip, now, this.motion) || animating;
        } else engineShape(p, d, tip);
      }
    }
    const end = p.props.candles.at(-1)!.time;
    for (const mark of this.marks) {
      if (mark.anchors.every((q) => q.time <= end)) userShape(p, mark);
    }
    const trade = this.preview || manual || setup;
    if (trade) positionBox(p, trade, setup);
    if (!hidden && bubble) commentBubble(p, bubble);
    if (this.draft) userShape(p, this.draft, true);
    if (animating && !this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.requestUpdate?.();
      });
  }
}
