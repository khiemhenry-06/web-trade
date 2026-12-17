import type { AnalysisContext, Candle, Local, MethodResult, Side, Signal } from "../core/types";
import type { Analysis, Check, Input, Strategy, TradeSetup } from "../types";
import { methods, prepareContext } from "../methods";
import { swings, trend } from "../core/swing";
import { completed, session } from "../core/mtf";
import { atr } from "../core/atr";
import { ema, rsiSeries, clamp } from "../core/math";
import { L, fmt } from "../core/utils";
import { shared, distance } from "../core/zones";
import { tfSeconds } from "@/data/sampleGenerator";

export const sessionMethods = ["pivotPoints", "killZones", "vwap", "strategies"];

type Vote = { id: string; name: Local; signal?: Signal };
export function confluence(votes: Vote[], s: Strategy, side: Side) {
  const weight = (v: Vote) => Math.max(0.01, s.weights[v.id] ?? 1);
  const hits = votes.filter((v) => v.signal?.side === side);
  const score =
    hits.reduce((a, v) => a + weight(v) * (v.signal?.strength ?? 0), 0) /
    Math.max(
      0.01,
      votes.reduce((a, v) => a + weight(v), 0),
    );
  const eligible =
    hits.length > 0 && (s.mode === "AND" ? hits.length >= s.required : score * 100 >= s.threshold);
  return { hits, score, eligible };
}
function methodResult(id: string, c: Candle[], ctx: AnalysisContext, s: Strategy) {
  const m = methods.find((m) => m.id === id);
  if (!m) return;
  return m.analyze(c, { ...ctx, params: s.params[id] ?? {} });
}
function rules(prefix: Candle[], input: Input, results: Map<string, MethodResult>): Check[] {
  const { strategy: s, timeframe } = input;
  return (s.conditions ?? []).map((r) => {
    const tf = r.tf === "chart" ? timeframe : r.tf;
    const c = completed(prefix, timeframe, tf),
      end = c.at(-1),
      closes = c.map((v) => v.close);
    let actual: string | number = NaN;
    const labels = {
      trend: L("Xu hướng", "Trend"),
      support: L("Chạm hỗ trợ", "At support"),
      resistance: L("Chạm kháng cự", "At resistance"),
      rsi: L("RSI 14"),
      ema: L("Giá so với EMA 50", "Price vs EMA 50"),
      price: L("Giá đóng", "Close"),
      signal: L("Tín hiệu", "Signal"),
    };
    const name = labels[r.field];
    if (end) {
      if (r.field === "trend") {
        const points = swings(c);
        if (
          points.filter((p) => p.kind === "high").length >= 2 &&
          points.filter((p) => p.kind === "low").length >= 2
        )
          actual = trend(points);
      } else if (r.field === "rsi" && c.length >= 15) actual = rsiSeries(closes, 14).at(-1) ?? NaN;
      else if (r.field === "price") actual = end.close;
      else if (r.field === "ema" && c.length >= 50) actual = end.close - (ema(closes, 50).at(-1) ?? NaN);
      else if (r.field === "support" || r.field === "resistance" || r.field === "signal") {
        const ctx = prepareContext(c, {
          symbol: input.symbol,
          timeframe: tf,
          higher: [],
          session: session(end.time),
          params: {},
          allParams: s.params,
          atr: atr(c),
          fast: true,
        });
        if (r.field === "signal") {
          const v =
            (tf === timeframe ? results.get(r.value) : undefined) ?? methodResult(r.value, c, ctx, s);
          actual = v?.signals.some((a) => a.side === s.side) ? 1 : 0;
        } else
          actual = ctx.cache?.zones.some(
            (z) =>
              z.role === r.field &&
              z.broken === undefined &&
              z.start < c.length - 1 &&
              z.low <= end.high &&
              z.high >= end.low,
          )
            ? 1
            : 0;
      }
    }
    const target = ["support", "resistance", "signal"].includes(r.field) ? "1" : r.value;
    const passed =
      r.op === "="
        ? String(actual) === target
        : r.op === ">"
          ? Number(actual) > +target
          : Number(actual) < +target;
    const viDir: Record<string, string> = { up: "tăng", down: "giảm", sideways: "đi ngang" };
    const exp = r.field === "signal" ? r.value : r.op + " " + target;
    const display = Number.isNaN(actual) ? "—" : typeof actual === "number" ? fmt(actual) : actual;
    return {
      label: L(
        tf + " · " + name.vi + " " + (viDir[target] ? r.op + " " + viDir[target] : exp),
        tf + " · " + name.en + " " + exp,
      ),
      passed,
      explain: L(
        "Giá trị quan sát ở nến đã đóng: " + (viDir[display] ?? display),
        "Value at the last closed bar: " + display,
      ),
    };
  });
}
export function analyze(prefix: Candle[], input: Input, fast = false): Analysis {
  const s = input.strategy,
    tf = input.timeframe;
  const c = prefix.slice(-400),
    bar = c.at(-1);
  const a: Analysis = {
    trend: "sideways",
    drawings: [],
    observations: [],
    events: [],
    checklist: [],
    bias: "BUY",
    score: 0,
    atr: atr(c),
  };
  if (!bar || c.length < 3) return a;
  const higher = s.higher ? completed(prefix, tf, s.higher) : [];
  const ctx = prepareContext(c, {
    symbol: input.symbol,
    timeframe: tf,
    higher,
    atr: a.atr,
    params: {},
    allParams: s.params,
    session: session(bar.time),
    visible: input.visible,
    fast,
  });
  const { zones, swings: pts } = shared(c, ctx);
  a.trend = trend(pts);
  const results = new Map<string, MethodResult>();
  const selected = methods.filter((m) => s.enabled.includes(m.id));
  for (const m of selected) {
    const full =
      (m.id === "volumeProfile" && input.visible && !fast) ||
      (m.id === "anchoredVwap" && Number(s.params[m.id]?.anchor) > 0);
    const needsSession = sessionMethods.includes(m.id);
    const bars = full
      ? prefix
      : needsSession
        ? prefix.slice(-Math.max(400, Math.ceil(172800 / tfSeconds[tf]) + 1))
        : c;
    const r = m.analyze(bars, { ...ctx, params: s.params[m.id] ?? {} });
    results.set(m.id, r);
    a.drawings.push(...r.drawings);
    a.events.push(...r.events);
    a.observations.push(...r.observations);
  }
  const votes = (side: Side) =>
    selected.map((m) => ({
      id: m.id,
      name: m.name,
      signal: results
        .get(m.id)
        ?.signals.filter((v) => v.side === side)
        .sort((p, q) => q.strength - p.strength)[0],
    }));
  const buy = confluence(votes("BUY"), s, "BUY"),
    sell = confluence(votes("SELL"), s, "SELL");
  const strongest =
    buy.eligible !== sell.eligible
      ? buy.eligible
      : buy.score === sell.score
        ? bar.close >= bar.open
        : buy.score > sell.score;
  const side: Side = s.side ?? (strongest ? "BUY" : "SELL"),
    d = side === "BUY" ? 1 : -1;
  const choice = side === "BUY" ? buy : sell;
  a.bias = side;
  a.score = choice.score;
  let eligible = choice.eligible && !(buy.eligible && sell.eligible && buy.score === sell.score);
  a.checklist = votes(side).map((v) => ({
    label: v.signal?.reasons[0]?.label ?? v.name,
    passed: !!v.signal,
    explain:
      v.signal?.reasons[0]?.explain ??
      L(
        "Chưa có xác nhận " + side + " từ " + v.name.vi + ".",
        "No " + side + " confirmation from " + v.name.en + ".",
      ),
  }));
  if (s.conditions?.length) {
    a.checklist = rules(prefix, input, results);
    a.score = a.checklist.filter((k) => k.passed).length / a.checklist.length;
    eligible = a.checklist.every((k) => k.passed);
  }
  if (s.higher) {
    const tr = trend(swings(higher)),
      passed = tr === (d === 1 ? "up" : "down");
    a.checklist.push({
      label: L("Đồng thuận " + s.higher, s.higher + " alignment"),
      passed,
      explain: L(
        "Cấu trúc đã đóng trên " + s.higher + (passed ? " cùng hướng." : " chưa xác nhận hướng này."),
        "Closed " + s.higher + " structure: " + tr,
      ),
    });
    eligible = eligible && passed;
  }
  if (!eligible || !a.atr) return a;
  const entry = bar.close;
  const behind = zones
    .filter(
      (z) =>
        z.broken === undefined &&
        z.role === (d === 1 ? "support" : "resistance") &&
        d * (entry - (d === 1 ? z.low : z.high)) > 0,
    )
    .sort((x, y) => distance(entry, x) - distance(entry, y));
  const pivot = pts.findLast((p) => p.kind === (d === 1 ? "low" : "high") && d * (entry - p.price) > 0);
  const zone = behind[0],
    v = a.atr;
  const boundary =
    s.stop === "atr"
      ? entry - d * v
      : s.stop === "zone" && zone && distance(entry, zone) <= 2 * v
        ? d === 1
          ? Math.min(zone.low, bar.low)
          : Math.max(zone.high, bar.high)
        : (pivot?.price ?? entry - d * v);
  const sl = boundary - d * 0.5 * v,
    risk = d * (entry - sl);
  if (!(risk > 0) || sl <= 0) return a;
  const targets = zones
    .filter((z) => z.broken === undefined && z.role === (d === 1 ? "resistance" : "support"))
    .map((z) => d * ((d === 1 ? z.low : z.high) - entry))
    .filter((x) => x > 0)
    .sort((x, y) => x - y);
  const rr = s.target === "zone" ? (targets[0] ?? 2 * risk) / risk : Number(s.target);
  const tp2 = entry + d * risk * rr;
  const setup: TradeSetup = {
    side,
    entry,
    sl,
    tp1: entry + d * risk * Math.min(1, rr / 2),
    tp2,
    tp3: entry + d * risk * (rr + 1),
    rr,
    confidence: clamp(a.score),
    checklist: a.checklist,
    time: bar.time,
    method: s.id,
    invalidation: L(
      "Giá chạm mức dừng " + fmt(sl) + " làm kịch bản " + side + " mất hiệu lực.",
      "A touch of " + fmt(sl) + " invalidates the " + side + " scenario.",
    ),
  };
  if (setup.tp3 <= 0) return a;
  a.setup = setup;
  a.events.push({
    type: "signal.ready",
    time: bar.time,
    side,
    data: { price: entry },
    text: L(
      "Kịch bản " +
        side +
        " đạt " +
        a.checklist.filter((v) => v.passed).length +
        "/" +
        a.checklist.length +
        " điều kiện ở " +
        fmt(entry) +
        ".",
      side +
        " setup at " +
        fmt(entry) +
        ". " +
        a.checklist.filter((v) => v.passed).length +
        "/" +
        a.checklist.length +
        " checks passed.",
    ),
  });
  return a;
}
export function analyzeAt(candles: Candle[], currentIndex: number, input: Input, fast = false) {
  return analyze(candles.slice(0, currentIndex + 1), input, fast);
}
