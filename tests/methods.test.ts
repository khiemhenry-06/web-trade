import { describe, it, expect } from "vitest";
import { getSample } from "@/data/sampleGenerator";
import { methods, prepareContext } from "@/engine/methods";
import { atr, atrSeries } from "@/engine/core/atr";
import { swings, trend } from "@/engine/core/swing";
import { sma, ema, hma, rsiSeries, stochastic } from "@/engine/core/math";
import { buildZones, zoneScore } from "@/engine/core/zones";
import { divergence } from "@/engine/core/momentum";
import type { AnalysisContext, Candle, Swing, Zone } from "@/engine/core/types";
import { pivotLevels } from "@/engine/methods/pivotPoints";
import { detectCandles } from "@/engine/methods/candlePatterns";
import { formations } from "@/engine/methods/chartPatterns";
import { gapAt } from "@/engine/methods/fvg";
import { nyHour } from "@/engine/methods/killZones";
import { classifyHarmonic } from "@/engine/methods/harmonic";
import { macdValues } from "@/engine/methods/macd";
import { directional } from "@/engine/methods/adx";
import { cloud } from "@/engine/methods/ichimoku";
import { profile } from "@/engine/methods/volumeProfile";
import { vwapValues } from "@/engine/methods/vwap";
import { impulse, waves } from "@/engine/methods/elliott";

const bar = (
  open: number,
  close: number,
  low = Math.min(open, close),
  high = Math.max(open, close),
  time = 0,
  volume = 1,
): Candle => ({ time, open, close, high, low, volume });
const pivot = (price: number, index: number, kind: Swing["kind"] = "high"): Swing => ({
  price,
  index,
  kind,
  time: index * 900,
  confirmed: index + 3,
});
const pts = (values: number[], high = true) =>
  values.map((v, i) => pivot(v, i * 4, Boolean(i % 2) === high ? "low" : "high"));
const context = (c: Candle[]): AnalysisContext =>
  prepareContext(c, {
    symbol: "XAU/USD",
    atr: atr(c),
    higher: [],
    timeframe: "M15",
    params: {},
    session: "London",
  });
const sample = getSample("M15");
describe("module contracts", () => {
  it("registers all 39 distinct analytical methods", () => {
    expect(new Set(methods.map((m) => m.id)).size).toBe(39);
    expect(methods.filter((m) => m.beta).map((m) => m.id)).toEqual(["wyckoff", "elliott", "strategies"]);
  });
  for (const m of methods) {
    it(
      m.id + " handles warm-up, emits finite localized output, and agrees with fast worker mode",
      () => {
        const flat = Array.from({ length: 270 }, (_, i) => bar(3, 3, 3, 3, i * 900, 0));
        const seen = new Set<string>();
        for (const c of [
          [],
          flat.slice(0, 1),
          flat,
          ...Array.from({ length: 12 }, (_, k) => sample.slice(k * 200, k * 200 + 400)),
        ]) {
          const ctx = context(c);
          const r = m.analyze(c, ctx);
          const fast = m.analyze(c, { ...ctx, fast: true });
          expect(fast.signals).toEqual(r.signals);
          expect(fast.events).toEqual(r.events);
          for (const drawing of r.drawings) {
            seen.add(drawing.type);
            expect(drawing.detail.vi && drawing.detail.en).toBeTruthy();
            expect(
              drawing.points.every((p) => p.time <= c[c.length - 1].time && Number.isFinite(p.price)),
            ).toBe(true);
            expect(drawing.values?.every(Number.isFinite) ?? true).toBe(true);
          }
          for (const e of r.events)
            expect(e.text.vi + " " + e.text.en).not.toMatch(/NaN|Infinity|undefined/);
          for (const s of r.signals) {
            const d = s.side === "BUY" ? 1 : -1,
              entry = c[c.length - 1].close;
            expect(s.strength >= 0 && s.strength <= 1 && s.reasons.length > 0).toBe(true);
            expect(d * (entry - s.suggestedSL)).toBeGreaterThan(0);
            expect(s.suggestedTP.every((t) => d * (t - entry) > 0)).toBe(true);
          }
        }
        if (!["harmonic", "elliott"].includes(m.id)) expect(seen.size).toBeGreaterThan(0);
      },
    );
  }
});
describe("causality and market structure", () => {
  it("requires right-side confirmation and chooses the first equal high", () => {
    const c = [2, 3, 4, 8, 8, 7, 5].map((v) => bar(v, v, v - 0.25, v + 0.25));
    expect(swings(c.slice(0, 6))).toEqual([]);
    expect(swings(c)).toMatchObject([{ kind: "high", index: 3, confirmed: 6, price: 8.25 }]);
    expect(trend(pts([10, 7, 11, 8]))).toBe("up");
    expect(trend(pts([11, 7, 9, 6]))).toBe("down");
    expect(trend(pts([11, 7, 9, 8]))).toBe("sideways");
  });
  it("scores independent contacts, not consecutive candles, and requires a retest for a role flip", () => {
    const z: Zone = {
      low: 9,
      high: 11,
      start: 10,
      last: 20,
      role: "resistance",
      reaction: 4.8,
      touches: 3,
      score: 0,
    };
    expect(zoneScore(z, 30, "M15")).toBeCloseTo(0.88);
    const c = Array.from({ length: 30 }, () => bar(8, 8, 7, 9));
    c[14] = bar(8, 8, 7, 10);
    c[20] = bar(8, 8, 7, 10.1);
    const s = [pivot(10, 14), pivot(10.1, 20)];
    expect(buildZones(c.slice(0, 17), s.slice(0, 0), "M15")).toEqual([]);
    expect(buildZones(c, s, "M15")).toMatchObject([{ role: "resistance", touches: 2 }]);
    c.push(bar(8, 9, 7, 13));
    expect(buildZones(c, s, "M15")[0].broken).toBeUndefined();
    c.push(bar(9, 13));
    expect(buildZones(c, s, "M15")[0].broken).toBe(31);
    c.push(bar(13, 12, 10, 14));
    expect(buildZones(c, s, "M15")[0]).toMatchObject({
      role: "support",
      touches: 0,
      flip: 32,
      score: 0,
    });
  });
  it("uses the current open for Woodie and the previous range for other pivots", () => {
    const piv = (name: string) => pivotLevels(12, 6, 9, 11, name);
    expect(piv("Classic")[1].price).toBe(12);
    expect(piv("Woodie")[0].price).toBe(10);
    expect(piv("Fibonacci")[1].price).toBeCloseTo(11.292);
    expect(piv("Camarilla")[1].price).toBeCloseTo(9.55);
  });
});
describe("patterns", () => {
  it.each<[string, Candle[]]>([
    ["Bullish Pin Bar", [bar(7, 9, 1, 10)]],
    ["Hammer", [bar(15, 12), bar(12, 10), bar(7, 9, 1, 10)]],
    ["Shooting Star", [bar(1, 3), bar(3, 4), bar(4, 2, 1, 10)]],
    ["Engulfing", [bar(8, 6), bar(6, 9)]],
    ["Harami", [bar(8, 3), bar(4, 6)]],
    ["Inside Bar", [bar(7, 6, 2, 10), bar(3, 9)]],
    ["Outside Bar", [bar(3, 8), bar(2, 10)]],
    ["Doji", [bar(4, 4, 2, 8)]],
    ["Morning Star", [bar(8, 3), bar(3, 3, 2, 4), bar(3, 7)]],
    ["Evening Star", [bar(3, 8), bar(8, 8, 7, 9), bar(8, 3)]],
    ["Three White Soldiers", [bar(1, 3), bar(2, 4), bar(3, 5)]],
    ["Three Black Crows", [bar(5, 3), bar(4, 2), bar(3, 1)]],
    ["Tweezer Bottom", [bar(5, 2, 1, 6), bar(2, 4, 1, 5)]],
    ["Marubozu", [bar(3, 10)]],
    ["Kicker", [bar(8, 3), bar(9, 14)]],
  ])("identifies %s", (name, c) => expect(detectCandles(c).map((p) => p.name)).toContain(name));
  it("explains the same engulfing as unreliable outside support", () => {
    const c = [bar(8, 6), bar(6, 9)],
      ctx = context(c),
      m = methods.find((m) => m.id === "candlePatterns")!;
    const outside = m.analyze(c, ctx);
    expect(outside.events[0].type).toBe("candle.weak");
    expect(outside.signals).toHaveLength(0);
    ctx.cache!.zones.push({
      low: 5,
      high: 6.5,
      start: 0,
      last: 0,
      role: "support",
      reaction: 3,
      touches: 2,
      score: 0.75,
    });
    expect(m.analyze(c, ctx).signals[0].side).toBe("BUY");
  });
  it("identifies reversal outlines and directional targets", () => {
    const detect = (values: number[], high = true) =>
      formations(pts(values, high), sample.slice(0, 50), 0.5, 1).map((f) => f.name.en);
    expect(detect([10, 6, 10])).toContain("Double top");
    expect(detect([6, 10, 6], false)).toContain("Double bottom");
    expect(detect([10, 7, 13, 7, 10])).toContain("Head & shoulders");
    expect(detect([10, 7, 13, 4, 10])).toContain("Quasimodo");
    expect(detect([10, 5, 10, 6, 10, 7])).toContain("Ascending triangle");
    expect(detect([10, 5, 9, 5, 8, 5])).toContain("Descending triangle");
    expect(detect([10, 5, 10, 5, 10, 5])).toContain("Rectangle");
  });
  it("reports progressive FVG mitigation and daylight-saving-adjusted New York hours", () => {
    const c = [bar(4, 6), bar(6, 10), bar(10, 12)];
    expect(gapAt(c, 2)?.fill).toBe(0);
    c.push(bar(12, 9, 8, 13));
    expect(gapAt(c, 2)?.fill).toBe(0.5);
    c.push(bar(9, 5));
    expect(gapAt(c, 2)?.fill).toBe(1);
    expect(nyHour(Date.UTC(2025, 0, 10, 15) / 1000)).toBe(10);
    expect(nyHour(Date.UTC(2025, 6, 10, 14) / 1000)).toBe(10);
  });
  it.each<[string, number[]]>([
    ["Gartley", [0, 100, 38.2, 80, 21.4]],
    ["Bat", [0, 100, 55, 82, 11.4]],
    ["Butterfly", [0, 100, 21.4, 70, -27]],
    ["Crab", [0, 100, 40, 84, -61.8]],
    ["Shark", [0, 100, 40, 120, -10]],
    ["Cypher", [0, 100, 50, 136, 29.104]],
    ["ABCD", [100, 40, 80, 20]],
  ])("checks %s leg ratios", (name, values) => expect(classifyHarmonic(values)).toBe(name));
});
describe("numerical indicators and heuristic waves", () => {
  it("uses a gap-aware true range and a Wilder seed", () => {
    const a = atrSeries([bar(2, 4), bar(9, 10), bar(8, 8)], 2);
    expect(a[1]).toBe(4);
    expect(a[2]).toBe(3);
  });
  it("checks independent reference values and stable warm-up windows", () => {
    const p = [1, 2, 3, 4, 5, 6],
      flat = Array<number>(60).fill(1);
    expect(sma(p, 3).at(-1)).toBe(5);
    expect(ema(p, 3).at(-1)).toBe(5);
    expect(hma(flat, 20).at(-1)).toBeCloseTo(1);
    expect(rsiSeries(p, 3).at(-1)).toBe(100);
    expect(stochastic(flat, flat, flat, 14).at(-1)).toBe(50);
    expect(macdValues(flat).hist.at(-1)).toBe(0);
    expect(directional(flat.map((_, i) => bar(i + 1, i + 2))).values.at(-1)).toBe(100);
    expect(cloud(Array.from({ length: 100 }, (_, i) => bar(i + 1, i + 2))).b[99]).toBe(49);
  });
  it("classifies regular and hidden oscillator divergence only when confirmed", () => {
    const values = [4, 2, 1, 5];
    expect(divergence([pivot(10, 0), pivot(11, 2)], values, 4, 4)).toEqual([]);
    expect(divergence([pivot(10, 0), pivot(11, 2)], values, 5, 4)[0]).toMatchObject({
      hidden: false,
      buy: false,
    });
    expect(divergence([pivot(10, 0), pivot(9, 3)], values, 6, 4)[0]).toMatchObject({
      hidden: true,
      buy: false,
    });
  });
  it("conserves measured volume and restarts VWAP only on daily boundaries", () => {
    const c = [bar(2, 2, 1, 3, 0, 1), bar(3, 3, 3, 3, 60, 3), bar(5, 5, 5, 5, 86400, 2)];
    const p = profile(c, 8)!;
    expect(p.bins.reduce((a, b) => a + b)).toBeCloseTo(6);
    expect(p.volume).toBeGreaterThanOrEqual(4.2);
    expect(vwapValues(c)).toEqual([2, 2.75, 5]);
    expect(vwapValues(c, 1, false)[2]).toBeCloseTo(3.8);
  });
  it("rejects wave overlap and accepts a five-wave impulse with an ABC correction", () => {
    const values = [2, 5, 3, 10, 7, 13, 8, 11, 6];
    expect(impulse([2, 5, 3, 10, 4, 13])).toBe(false);
    expect(waves(pts(values, false))).toHaveLength(9);
  });
});
