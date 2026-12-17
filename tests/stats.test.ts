import { it, expect } from "vitest";
import { fill, advance, runBacktest } from "@/engine/backtest/simulator";
import { stats } from "@/engine/backtest/stats";
import { presets, local } from "@/engine/confluence/presets";
import { getSample } from "@/data/sampleGenerator";
import type { TradeSetup, Input } from "@/engine/types";
const input: Input = { symbol: "XAU/USD", timeframe: "M15", strategy: presets[0] };
const plan: TradeSetup = {
  side: "BUY",
  entry: 100,
  sl: 95,
  tp1: 105,
  tp2: 110,
  tp3: 115,
  confidence: 1,
  rr: 2,
  method: "test",
  checklist: [],
  invalidation: local("", ""),
  time: 1,
};
const p = fill(input, plan, { open: 100, time: 2 }, 100, "t")!;
const bar = { open: 100, time: 2, close: 105, high: 107, low: 99, volume: 1 };
it("uses next open, gives stop priority when order unknown and handles gaps", () => {
  expect(fill(input, plan, { open: 94, time: 2 }, 100, "t")).toBeUndefined();
  expect(advance(p, { ...bar, low: 95 }).position.r).toBe(-1);
  expect(advance(p, { ...bar, time: 3, open: 94, low: 92 }).position.r).toBe(-1.2);
  const first = advance(p, bar).position;
  expect(first.r).toBe(0.5);
  expect(advance(first, { ...bar, time: 3 }).position.r).toBe(0.5);
  const full = advance(p, { ...bar, high: 116 }).position;
  expect(full.r).toBe(1.75);
});
it("reports drawdown & both streaks", () => {
  const s = stats(
    [-1, -1, -1, 2, 2].map((r) => ({ ...p, r, profit: r * 100 })),
    10000,
  );
  expect(s).toMatchObject({
    longLosses: 3,
    longWins: 2,
    drawdown: 0.03,
    count: 5,
    wins: 2,
    winrate: 0.4,
    expectancy: 20,
    avgR: 0.2,
  });
});
it("repeats a real simulation exactly", () => {
  const run = () => runBacktest(getSample("M15").slice(0, 600), input, 100, 10000, 1);
  const a = run();
  expect(a.trades.length).toBeGreaterThan(0);
  expect(a).toEqual(run());
});
