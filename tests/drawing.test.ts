import { describe, expect, it } from "vitest";
import { gradeDrawings, moveLevel, overlap, type Annotation } from "@/components/drawing/tools/model";
import { lineDistance, testHits } from "@/components/chart/primitives/Plot";
import { labelPositions } from "@/components/chart/primitives/PositionBox";
import type { Drawing } from "@/engine/core/types";

const a = { time: 1, price: 103 },
  b = { time: 4, price: 100 };
const label = { vi: "Hỗ trợ", en: "Support" };
const zone: Drawing = {
  type: "zone",
  role: "support",
  label,
  detail: label,
  color: "#16C784",
  points: [a, b],
};
const box: Annotation = { id: "1", tool: "zone", anchors: [a, b] };
describe("Price band grading", () => {
  it("uses the interval intersection and union in either order", () => {
    expect(overlap({ low: 2, high: 8 }, { low: 4, high: 10 })).toBe(0.5);
    expect(overlap({ low: 4, high: 10 }, { low: 2, high: 8 })).toBe(0.5);
    expect(overlap({ low: 1, high: 2 }, { low: 2, high: 3 })).toBe(0);
    expect(overlap({ low: 1, high: 1 }, { low: 1, high: 1 })).toBe(0);
  });
  it("ignores time width, direction, and non-S/R objects", () => {
    const result = gradeDrawings(
      [box, { ...box, tool: "trend" }],
      [
        { ...zone, points: [{ time: 0, price: 100 }, a] },
        { ...zone, role: undefined },
      ],
    );
    expect(result.referenceCount).toBe(1);
    expect(result.sampleCount).toBe(1);
    expect(result.score).toBe(100);
  });
  it("matches each zone once and reports extra and missed regions", () => {
    const resistance: Drawing = {
      ...zone,
      role: "resistance",
      points: [
        { time: 5, price: 107 },
        { time: 6, price: 113 },
      ],
    };
    const result = gradeDrawings([box, { ...box, id: "2" }], [zone, resistance]);
    expect(result.matches).toHaveLength(1);
    expect(result.missed).toHaveLength(1);
    expect(result.extra).toHaveLength(1);
    expect(result.score).toBe(33);
  });
  it("treats a horizontal level as the midpoint of a target-width band", () => {
    const item: Annotation = { tool: "horizontal", id: "3", anchors: [{ time: 1, price: 101.5 }] };
    expect(gradeDrawings([item], [zone]).score).toBe(100);
    expect(gradeDrawings([item], []).score).toBe(0);
  });
});
describe("Chart interactions", () => {
  it("keeps dragged SL and TP on the correct side even across entry", () => {
    const pos = { time: 1, side: "BUY" as const, entry: 100, sl: 99, tp: 101 };
    expect(moveLevel(pos, "sl", 104, 2).sl).toBe(99.99);
    expect(moveLevel(pos, "tp", 105.273, 2).tp).toBe(105.27);
    const short = { ...pos, side: "SELL" as const };
    expect(moveLevel(short, "sl", 92, 2).sl).toBe(100.01);
    expect(moveLevel(short, "tp", 120, 2).tp).toBe(99.99);
    expect(pos.sl).toBe(99);
  });
  it("selects the latest hit, and erases only personal drawings", () => {
    const info = { title: "A", detail: "X", color: "#008080" };
    const bounds = { l: 1, r: 3, t: 3, b: 5 };
    const hits = [
      { info: { ...info, id: "mine" }, bounds },
      { info, bounds },
    ];
    expect(testHits(hits, 2, 3)).toBe(info);
    expect(testHits(hits, 2, 3, (i) => !!i.id)?.id).toBe("mine");
    expect(testHits(hits, 2, 20)).toBeUndefined();
    expect(lineDistance(0, 0, { x: 0, y: 1 }, { x: 0, y: 2 })).toBe(1);
    expect(lineDistance(10, 10, { x: 10, y: 10 }, { x: 10, y: 10 })).toBe(0);
  });
  it("stacks overlapping level labels while retaining their original order", () => {
    const [low, mid, high] = labelPositions([160, 159, 158], 160);
    expect(low).toBeLessThanOrEqual(148);
    expect(low - mid).toBeGreaterThanOrEqual(20);
    expect(mid - high).toBeGreaterThanOrEqual(20);
  });
});
