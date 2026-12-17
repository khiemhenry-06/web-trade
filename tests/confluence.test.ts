import { describe, it, expect } from "vitest";
import { confluence, analyzeAt } from "@/engine/confluence";
import { getSample } from "@/data/sampleGenerator";
import { presets, local } from "@/engine/confluence/presets";
import { completed } from "@/engine/core/mtf";
import { methods } from "@/engine/methods";
import type { Input } from "@/engine/types";
const bars = getSample("M15");
const input: Input = { symbol: "XAU/USD", timeframe: "M15", strategy: presets[0] };
describe("no look-ahead", () => {
  it("isolates all modules and the higher-timeframe filter from later prices", () => {
    const strategy = { ...presets[0], enabled: methods.map((m) => m.id), higher: "H4" as const };
    const all = { ...input, strategy };
    const index = 2211;
    for (const fast of [false, true]) {
      expect(analyzeAt(bars, index, all, fast)).toEqual(
        analyzeAt(bars.slice(0, index + 1), index, all, fast),
      );
    }
  });
  it("produces identical drawings, observations, signals and explanations for any future", () => {
    const prefix = bars.slice(0, 690);
    const changed = [
      ...prefix,
      ...bars.slice(690, 800).map((b) => ({ ...b, high: b.high * 2, close: b.high * 2 })),
    ];
    expect(analyzeAt(changed, 689, input)).toEqual(analyzeAt(prefix, 689, input));
    expect(analyzeAt(bars, 689, input)).toEqual(analyzeAt(prefix, 689, input));
  });
  it("ignores incomplete MTF buckets", () => {
    const start = bars.findIndex((c) => c.time % 14400 === 0);
    expect(completed(bars.slice(start, start + 15), "M15", "H4")).toHaveLength(0);
    expect(completed(bars.slice(start, start + 16), "M15", "H4")).toHaveLength(1);
  });
});
it("counts unique modules and scores weighted conditions separately", () => {
  const votes = [
    {
      id: "a",
      name: local("a", "a"),
      signal: { side: "BUY" as const, strength: 0.9, reasons: [], suggestedSL: 2, suggestedTP: [4] },
    },
    { id: "b", name: local("b", "b") },
  ];
  expect(confluence(votes, presets[0], "BUY").eligible).toBe(false);
  expect(confluence(votes, { ...presets[0], mode: "Score", weights: { a: 3 } }, "BUY").eligible).toBe(
    true,
  );
  expect(confluence(votes, { ...presets[0], mode: "Score", weights: { a: 3 } }, "SELL").eligible).toBe(
    false,
  );
});
