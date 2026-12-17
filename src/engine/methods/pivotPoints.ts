import { L, method, select, fmt, gold, red, green, last } from "../core/utils";
export function pivotLevels(h: number, l: number, c: number, o: number, kind: string) {
  const p = kind === "Woodie" ? (h + l + 2 * o) / 4 : (h + l + c) / 3,
    r = h - l;
  const levels = [{ label: "P", price: p }];
  for (const d of [1, -1]) {
    const m = d > 0 ? l : h;
    const prices =
      kind === "Camarilla"
        ? [12, 6, 4, 2].map((f) => c + (d * 1.1 * r) / f)
        : kind === "Fibonacci"
          ? [0.382, 0.618, 1].map((f) => p + d * f * r)
          : kind === "Woodie"
            ? [
                2 * p - m,
                p + d * r,
                (d > 0 ? h : l) + 2 * (p - m),
                (d > 0 ? h : l) + 2 * (p - m) + d * r,
              ]
            : [2 * p - m, p + d * r, p + 2 * d * r, p + 3 * d * r];
    if (kind === "Camarilla" && l > 0) prices.push(c + d * ((h / l) * c - c));
    prices.forEach((price, j) => levels.push({ price, label: (d > 0 ? "R" : "S") + (j + 1) }));
  }
  return levels;
}
export const pivotPoints = method(
  "pivotPoints",
  "A",
  L("Điểm xoay Pivot", "Pivot points"),
  "basic",
  [select("kind", "Công thức", "Formula", ["Classic", "Fibonacci", "Camarilla", "Woodie"])],
  (x) => {
    const day = (i: number) => Math.floor(x.candles[i].time / 86400);
    let j = x.i;
    while (j > 0 && day(j - 1) === day(x.i)) j--;
    if (!j) return;
    let k = j - 1;
    while (k > 0 && day(k - 1) === day(j - 1)) k--;
    const bars = x.candles.slice(k, j),
      kind = String(x.values.kind);
    const levels = pivotLevels(
      Math.max(...bars.map((b) => b.high)),
      Math.min(...bars.map((b) => b.low)),
      last(bars).close,
      x.candles[j].open,
      kind,
    );
    let nearest = Infinity;
    for (const { price, label } of levels) {
      const detail = L(
        kind + " " + label + " = " + fmt(price) + ", tính theo biên độ ngày UTC trước.",
        kind + " " + label + " = " + fmt(price) + ", based on the prior UTC day.",
      );
      x.line(j, price, L(label), label === "P" ? gold : label[0] === "R" ? red : green, detail);
      if (x.bar.low <= price && x.bar.high >= price && Math.abs(price - x.close) < nearest) {
        nearest = Math.abs(price - x.close);
        const broken = (x.prev.close - price) * (x.close - price) < 0;
        x.r.signals.length = x.r.events.length = 0;
        x.indicate(
          broken ? "pivot.break" : "pivot.touch",
          x.close > price ? "BUY" : "SELL",
          L(label),
          detail,
          0.64,
          price,
        );
      }
    }
  },
);
