import type { Drawing } from "@/engine/core/types";
import type { ManualPosition, PricePoint } from "../../chart/types";

export type Tool =
  "horizontal" | "zone" | "trend" | "channel" | "fib" | "long" | "short" | "text" | "arrow";
export type Mode = Tool | "cursor" | "erase";
export type Annotation = {
  id: string;
  tool: Tool;
  anchors: PricePoint[];
  text?: string;
};
export const anchorCount = (tool: Tool) =>
  tool === "channel" ? 3 : tool === "text" || tool === "horizontal" ? 1 : 2;

export const labels: Record<Mode, [string, string]> = {
  cursor: ["Con trỏ", "Cursor"],
  horizontal: ["Đường ngang", "Horizontal line"],
  zone: ["Vùng chữ nhật", "Rectangle"],
  trend: ["Đường xu hướng", "Trend line"],
  channel: ["Kênh song song", "Parallel channel"],
  fib: ["Fibonacci", "Fibonacci"],
  long: ["Hộp mua", "Long position"],
  short: ["Hộp bán", "Short position"],
  text: ["Ghi chú", "Text note"],
  arrow: ["Mũi tên", "Arrow"],
  erase: ["Xóa hình", "Erase drawing"],
};

export function moveLevel(trade: ManualPosition, handle: "sl" | "tp", value: number, digits: number) {
  const sign = (trade.side === "BUY" ? 1 : -1) * (handle === "tp" ? 1 : -1);
  const delta = Math.max(1 / 10 ** digits, (value - trade.entry) * sign);
  return {
    ...trade,
    [handle]: Number(Math.max(1 / 10 ** digits, trade.entry + sign * delta).toFixed(digits)),
  };
}

export type Interval = { low: number; high: number };

export function overlap(a: Interval, b: Interval) {
  const intersection = Math.max(0, Math.min(a.high, b.high) - Math.max(a.low, b.low));
  const union = Math.max(a.high, b.high) - Math.min(a.low, b.low);
  return union > 0 ? intersection / union : 0;
}

/** Compare vertical price bands, independent of how far the learner extended the box in time. */
export function gradeDrawings(items: Annotation[], drawings: Drawing[]) {
  const reference = drawings
    .filter((d) => d.type === "zone" && d.role && d.points.length >= 2)
    .map((d) => {
      const a = d.points[0].price,
        b = d.points[1].price;
      return { low: Math.min(a, b), high: Math.max(a, b), drawing: d };
    })
    .filter((z) => z.high > z.low);
  const samples = items
    .filter((a) => a.tool === "zone" || a.tool === "horizontal")
    .map((z) => {
      const p = z.anchors[0].price;
      const q = z.anchors[1]?.price ?? p;
      return { low: Math.min(p, q), high: Math.max(p, q), item: z };
    });
  const pairs = samples
    .flatMap((a) =>
      reference.map((b) => {
        // A horizontal line represents a zone of the target's thickness centred on its price.
        const r = (b.high - b.low) / 2;
        const band = a.low === a.high ? { low: a.low - r, high: a.low + r } : a;
        return { sample: a, zone: b, iou: overlap(band, b) };
      }),
    )
    .sort((a, b) => b.iou - a.iou);
  const remaining = new Set(reference);
  const extra = new Set(samples);
  const matches: typeof pairs = [];
  for (const p of pairs) {
    if (p.iou < 0.35) break;
    if (!remaining.has(p.zone) || !extra.has(p.sample)) continue;
    matches.push(p);
    remaining.delete(p.zone);
    extra.delete(p.sample);
  }
  const count = matches.length + remaining.size + extra.size;
  const score = count ? Math.round((matches.reduce((v, m) => v + m.iou, 0) * 100) / count) : 0;
  return {
    matches,
    missed: [...remaining],
    extra: [...extra],
    score,
    referenceCount: reference.length,
    sampleCount: samples.length,
  };
}
export type DrawingGrade = ReturnType<typeof gradeDrawings>;
