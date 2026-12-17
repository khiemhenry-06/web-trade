import { L, num, select, last, fmt, dir, cyan, gold, sideColor, type Analysis } from "./utils";
import { cross } from "./math";
import type { Swing } from "./types";

export const period = (value = 14) => num("period", "Chu kỳ", "Period", value, 2, 200);
export const divergenceSettings = [
  select("mode", "Điều kiện", "Condition", ["all", "divergence"]),
  num("bars", "Hiệu lực (nến)", "Valid bars", 4, 1, 40),
];
// Match oscillator values at *confirmed price pivots*. The oscillator values
// at those extremes exist before the pivot becomes knowable, never vice versa.
export function divergence(points: Swing[], values: number[], end: number, bars: number) {
  const found = [];
  for (const kind of ["high", "low"] as const) {
    const list = points.filter((p) => p.kind === kind);
    const p = last(list, 1),
      q = last(list);
    if (!p || !q || end < q.confirmed || end - q.confirmed >= bars) continue;
    const delta = q.price - p.price,
      change = values[q.index] - values[p.index];
    if (!(delta * change < 0)) continue;
    const buy = kind === "low",
      hidden = buy ? delta > 0 : delta < 0;
    found.push({ buy, hidden, p, q });
  }
  return found;
}
export function addDivergence(x: Analysis, id: string, name: string, values: number[]) {
  let active = false;
  for (const { buy, hidden, p, q } of divergence(x.pivots, values, x.i, x.val("bars"))) {
    if (x.candles.slice(q.confirmed).some((c) => (buy ? c.close < q.price : c.close > q.price)))
      continue;
    active = true;
    const side = buy ? "BUY" : "SELL";
    const label = L(
      "Phân kỳ " + (hidden ? "ẩn " : "") + name,
      name + (hidden ? " hidden" : " regular") + " divergence",
    );
    const detail = L(
      label.vi +
        ". Giá " +
        fmt(p.price) +
        " → " +
        fmt(q.price) +
        " nhưng " +
        name +
        " đi ngược từ " +
        fmt(values[p.index], 2) +
        " đến " +
        fmt(values[q.index], 2) +
        ".",
      label.en +
        ". Price " +
        fmt(p.price) +
        " → " +
        fmt(q.price) +
        " while " +
        name +
        " moved the opposite way from " +
        fmt(values[p.index], 2) +
        " to " +
        fmt(values[q.index], 2) +
        ".",
    );
    x.draw("line", [p, q], label, sideColor(side), detail, { width: 2, dashed: hidden });
    x.draw(
      "series",
      [p, q].map((s) => ({ time: s.time, price: values[s.index] })),
      label,
      sideColor(side),
      detail,
      { pane: name, width: 2, dashed: hidden },
    );
    if (q.confirmed === x.i)
      x.event(id + (hidden ? ".hidden" : ".divergence"), detail, side, { value: values[q.index] });
    x.signal(side, 0.86, label, detail, q.price);
  }
  return active;
}
export function oscillator(
  x: Analysis,
  id: string,
  name: string,
  values: number[],
  lo: number,
  hi: number,
  average?: number[],
) {
  const v = last(values);
  if (!Number.isFinite(v)) return;
  const detail = L(
    name + " ở " + fmt(v, 2) + ". Hai ngưỡng theo dõi là " + lo + " và " + hi + ".",
    name + " is " + fmt(v, 2) + ". Watch the " + lo + " and " + hi + " thresholds.",
  );
  x.series(values, name, cyan, detail, name, [lo, hi]);
  if (average) {
    x.series(average, "%D", gold, L("Đường trung bình của %K.", "Moving average of %K."), name);
    const sign = cross(values, average);
    if (sign) {
      x.indicate(
        id + ".cross",
        dir(sign),
        L(name + " %K / %D"),
        L(
          "%K vừa cắt " + (sign > 0 ? "lên" : "xuống") + " qua %D. " + detail.vi,
          "%K crossed " + (sign > 0 ? "above" : "below") + " %D. " + detail.en,
        ),
        0.67,
        undefined,
        { value: v },
      );
      return;
    }
  }
  if (v <= lo || v >= hi) {
    const side = v <= lo ? "BUY" : "SELL";
    if (last(values, 1) > lo && last(values, 1) < hi)
      x.event(id + ".extreme", detail, side, { value: v });
    x.signal(side, 0.54, L(name), detail);
  }
}
