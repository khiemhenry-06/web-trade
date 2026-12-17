import { describe, it, expect } from "vitest";
import { getSample } from "@/data/sampleGenerator";
import { analyzeAt } from "@/engine/confluence";
import { runBacktest } from "@/engine/backtest/simulator";
import {
  compileDraft,
  example,
  MAX_FILE,
  parseDraft,
  rule,
  strategyIssue,
  type Draft,
} from "@/components/builder/model";

const draft = example("M15");
const local = compileDraft(draft, "local");
const sample = getSample("M15").slice(0, 550);

describe("custom strategy builder", () => {
  it("keeps every higher-frame, support, RSI and exit setting through a JSON round trip", () => {
    const d: Draft = { ...draft, stop: "swing", target: "3", side: "SELL" };
    const imported = parseDraft(JSON.stringify(compileDraft(d, "alpha")));
    expect(compileDraft(imported, "beta")).toEqual({ ...compileDraft(d, "alpha"), id: "beta" });
    expect(imported.enabled).toEqual(["marketStructure", "supportResistance", "rsi"]);
    expect(imported.conditions).toEqual([rule("trend", "H4"), rule("support"), rule("rsi")]);
  });
  it("rejects invalid imports and never trusts an external id, method list or object prototype", () => {
    const text = (changes: object) => JSON.stringify({ ...local, ...changes });
    for (const payload of [
      "",
      "null",
      "[]",
      "true",
      " ".repeat(MAX_FILE + 1),
      text({ mode: "Score" }),
      text({ side: "UP" }),
      text({ target: "10" }),
      text({ stop: 0 }),
      text({ conditions: [null] }),
      text({ conditions: [] }),
      text({ conditions: [{ ...rule("signal"), value: "nonexistent" }] }),
      text({ params: { rsi: { period: -1 } } }),
    ])
      expect(() => parseDraft(payload)).toThrow();
    expect(
      parseDraft(
        text({
          id: "beginner",
          enabled: ["__proto__"],
          params: { rsi: { period: 21, extra: "ignored" } },
        }),
      ),
    ).toMatchObject({ id: "", enabled: local.enabled, params: { rsi: { period: 21 } } });
  });
  it("prevents invalid values and unavailable lower timeframe combinations", () => {
    expect(strategyIssue(local, "en", "D1")).toContain("smaller timeframe");
    expect(strategyIssue(local, "en", "M15")).toBe("");
    for (const value of ["", "-1", "101", "NaN", "Infinity"])
      expect(strategyIssue({ ...local, conditions: [{ ...rule("rsi"), value }] }, "en")).not.toBe("");
    expect(strategyIssue({ ...local, name: { vi: "  ", en: "  " } }, "vi")).not.toBe("");
  });
  it("uses AND for all rows and executes a custom backtest", () => {
    const strategy = compileDraft(
      {
        ...local,
        conditions: [
          { ...rule("price"), value: "1" },
          { ...rule("rsi"), value: "100" },
        ],
      },
      "always",
    );
    const input = { timeframe: "M15" as const, strategy, symbol: "XAU/USD" };
    const state = analyzeAt(sample, 420, input);
    expect(state.checklist).toHaveLength(2);
    expect(state.setup?.side).toBe("BUY");
    expect(runBacktest(sample, input, 110, 10000, 1).stats.count).toBeGreaterThan(0);
    const impossible = {
      ...strategy,
      conditions: [strategy.conditions[0], { ...rule("rsi"), value: "0" }],
    };
    expect(analyzeAt(sample, 420, { ...input, strategy: impossible }).setup).toBeUndefined();
  });
});
