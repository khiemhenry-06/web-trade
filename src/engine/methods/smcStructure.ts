import { swings } from "../core/swing";
import { L, method, num, select, sideColor, fmt, last } from "../core/utils";
import type { Candle, Swing, Side } from "../core/types";
export function breaks(c: Candle[], p: Swing[]) {
  const out: { pivot: Swing; index: number; side: Side; type: "CHoCH" | "BOS" }[] = [];
  let top: Swing | undefined,
    bot: Swing | undefined,
    next = 0,
    prior: Side | undefined;
  for (let i = 0; i < c.length; i++) {
    if (p[next]?.confirmed === i) {
      const s = p[next++];
      if (s.kind === "high") top = s;
      else bot = s;
    }
    const s = top && c[i].close > top.price ? top : bot && c[i].close < bot.price ? bot : undefined;
    if (!s) continue;
    const side: Side = s.kind === "high" ? "BUY" : "SELL";
    out.push({ pivot: s, index: i, side, type: prior && prior !== side ? "CHoCH" : "BOS" });
    if (side === "BUY") top = undefined;
    else bot = undefined;
    prior = side;
  }
  return out;
}
export const smcStructure = method(
  "smcStructure",
  "C",
  L("Cấu trúc BOS / CHoCH", "BOS / CHoCH structure"),
  "advanced",
  [
    select("mode", "Kiểu phá", "Break type", ["all", "CHoCH", "BOS"]),
    num("internal", "Nến nội bộ", "Internal bars", 1, 1, 8),
    num("bars", "Hiệu lực (nến)", "Valid bars", 6, 1, 60),
  ],
  (x) => {
    const n = x.val("internal");
    for (const internal of [false, true]) {
      const list = breaks(x.candles, internal ? swings(x.candles, n, n) : x.pivots);
      const recent = last(list);
      for (const s of list.slice(-4)) {
        const { index, pivot, type, side } = s;
        const label = L(
          type + (internal ? " · nội bộ" : " · lớn"),
          type + (internal ? " · internal" : " · swing"),
        );
        const detail = L(
          label.vi +
            " tại " +
            fmt(pivot.price) +
            (type === "BOS"
              ? ". Nến đóng phá cực trị theo hướng cấu trúc."
              : ". Hướng phá đảo lại so với lần phá trước."),
          label.en +
            " at " +
            fmt(pivot.price) +
            (type === "BOS"
              ? ". A close broke the previous extreme in the structural direction."
              : ". The break direction reversed relative to the previous break."),
        );
        x.line(pivot.index, pivot.price, label, sideColor(side), detail, internal, index);
        if (index === x.i)
          x.event(type === "BOS" ? "smc.bos" : "smc.choch", detail, side, {
            internal: Number(internal),
            level: pivot.price,
          });
        if (
          (x.values.mode === "all" || x.values.mode === type) &&
          x.i - index < x.val("bars") &&
          recent?.side === side &&
          !list.some((b) => b.index > index && b.side !== side) &&
          !x.r.signals.some((b) => b.side === side)
        )
          x.signal(side, type === "CHoCH" ? 0.86 : 0.7, label, detail);
      }
    }
  },
);
