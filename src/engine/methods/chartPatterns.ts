import type { Candle, Local, Side, Swing } from "../core/types";
import { L, method, num, select, last, gold, sideColor, blue, fmt } from "../core/utils";
import { zigzag } from "../core/swing";
type Formation = {
  points: Swing[];
  name: Local;
  side: Side;
  neck: number;
  size: number;
  edges?: [Swing, Swing][];
};
export function formations(p: Swing[], c: Candle[], tol: number, atr: number) {
  const out: Formation[] = [];
  if (p.length < 3) return out;
  const [a, b, d] = p.slice(-3);
  const high = d.kind === "high",
    side = high ? "SELL" : "BUY",
    sgn = high ? 1 : -1;
  const near = (u: number, v: number) => Math.abs(u - v) <= tol;
  if (near(a.price, d.price) && sgn * (d.price - b.price) > atr)
    out.push({
      name: high ? L("Hai đỉnh", "Double top") : L("Hai đáy", "Double bottom"),
      points: [a, b, d],
      side,
      neck: b.price,
      size: Math.abs((a.price + d.price) / 2 - b.price),
    });
  if (p.length >= 5) {
    const [l, t, h, v, r] = p.slice(-5);
    if (
      near(l.price, r.price) &&
      sgn * (h.price - l.price) > tol &&
      sgn * (h.price - r.price) > tol &&
      Math.abs(t.price - v.price) <= 2 * tol
    ) {
      const neck = v.price + ((v.price - t.price) / (v.index - t.index)) * (c.length - 1 - v.index);
      out.unshift({
        name: high
          ? L("Vai đầu vai", "Head & shoulders")
          : L("Vai đầu vai ngược", "Inverse head & shoulders"),
        points: [l, t, h, v, r],
        side,
        neck,
        size: Math.abs(h.price - (v.price + t.price) / 2),
        edges: [[t, v]],
      });
    }
    if (sgn * (h.price - l.price) > tol && sgn * (t.price - v.price) > tol && near(l.price, r.price))
      out.unshift({
        name: L("Quasimodo"),
        points: [l, t, h, v, r],
        side,
        neck: v.price,
        size: Math.abs(h.price - v.price),
      });
  }
  if (p.length >= 6) {
    const q = p.slice(-6),
      [h1, h2, h3] = q.filter((s) => s.kind === "high"),
      [l1, l2, l3] = q.filter((s) => s.kind === "low");
    const dh = h3.price - h1.price,
      dl = l3.price - l1.price;
    const initial = h1.price - l1.price,
      end = h3.price - l3.price;
    const before = Math.max(0, q[0].index - 10),
      pole = q[0].price - c[before].close;
    const parallel = Math.abs(dl - dh) <= tol;
    const converging = dh < dl - tol;
    const impulse = Math.abs(pole) > Math.max(atr * 3, initial * 1.5);
    const aligned = (a: Swing, b: Swing, d: Swing) =>
      Math.abs(b.price - a.price - ((d.price - a.price) * (b.index - a.index)) / (d.index - a.index)) <=
      tol * 1.5;
    let name: Local | undefined;
    let up = last(c).close > (h3.price + l3.price) / 2;
    if (initial > atr && end > tol * 0.5 && aligned(h1, h2, h3) && aligned(l1, l2, l3)) {
      if (Math.abs(dh) <= tol && Math.abs(dl) <= tol) name = L("Chữ nhật", "Rectangle");
      else if (impulse && parallel && pole * dh < 0) {
        name = L("Cờ", "Flag");
        up = pole > 0;
      } else if (converging) {
        if (Math.abs(dh) <= tol) {
          name = L("Tam giác tăng", "Ascending triangle");
          up = true;
        } else if (Math.abs(dl) <= tol) {
          name = L("Tam giác giảm", "Descending triangle");
          up = false;
        } else if (dh < 0 && dl > 0) {
          name = impulse ? L("Cờ đuôi nheo", "Pennant") : L("Tam giác cân", "Symmetrical triangle");
          if (impulse) up = pole > 0;
        } else if (dh * dl > 0) {
          up = dh < 0;
          name = up ? L("Nêm giảm", "Falling wedge") : L("Nêm tăng", "Rising wedge");
        }
      }
    }
    if (name)
      out.push({
        name,
        points: q,
        side: up ? "BUY" : "SELL",
        neck: up ? h3.price : l3.price,
        size: impulse ? Math.abs(pole) : initial,
        edges: [
          [h1, h3],
          [l1, l3],
        ],
      });
  }
  return out;
}
export const chartPatterns = method(
  "chartPatterns",
  "B",
  L("Mô hình giá", "Chart patterns"),
  "intermediate",
  [
    num("tolerance", "Dung sai × ATR", "Tolerance × ATR", 0.6, 0.1, 2, 0.1),
    select("mode", "Mẫu", "Pattern", ["all", "double"]),
    num("bars", "Hiệu lực (nến)", "Valid bars", 4, 1, 40),
  ],
  (x) => {
    const pts = zigzag(x.pivots);
    for (let i = pts.length; i >= 3 && i > pts.length - 8; i--) {
      const q = pts.slice(0, i),
        end = last(q);
      if (x.i - end.confirmed > 40) break;
      const match = formations(q, x.candles, x.val("tolerance") * x.a, x.a).find(
        (f) => x.values.mode === "all" || f.name.en.startsWith("Double"),
      );
      if (!match) continue;
      const { neck, size, name, side, points, edges } = match;
      const d = side === "BUY" ? 1 : -1,
        target = neck + d * size;
      if (target <= 0) continue;
      const text = L(
        name.vi +
          " theo " +
          points.length +
          " điểm xoay. Đường cổ " +
          fmt(neck) +
          ", mục tiêu theo chiều cao " +
          fmt(target) +
          ".",
        name.en +
          " across " +
          points.length +
          " pivots. Neckline " +
          fmt(neck) +
          ", measured objective " +
          fmt(target) +
          ".",
      );
      x.draw("polyline", points, name, blue, text, { width: 2 });
      for (const e of edges ?? []) x.draw("line", e, name, gold, text);
      x.line(points[0].index, neck, L("Đường cổ", "Neckline"), gold, text);
      x.line(end.index, target, L("Mục tiêu", "Target"), sideColor(side), text);
      const broke = d * (x.close - neck) > 0;
      if (x.i === end.confirmed || (broke && d * (x.prev.close - neck) <= 0))
        x.event(broke ? "pattern.break" : "pattern.form", text, side, { name: name.en, neck, target });
      if (
        x.i - end.confirmed < x.val("bars") &&
        d * (x.close - target) < 0 &&
        !x.candles.slice(end.confirmed).some((c) => d * (c.close - end.price) < 0)
      )
        x.signal(side, broke ? 0.85 : 0.55, name, text, end.price);
      break;
    }
  },
);
