import type { Swing } from "../core/types";
import { zigzag } from "../core/swing";
import { L, method, num, blue, gold, last } from "../core/utils";
export function impulse(prices: number[]) {
  if (prices.length < 6) return false;
  const d = prices[1] > prices[0] ? 1 : -1;
  const [s, a, b, c, e, f] = prices.map((p) => d * p);
  // Standard non-diagonal impulse. Wave 2 must not breach the origin;
  // wave 3 cannot be shortest and wave 4 must avoid wave 1 territory.
  return a > s && b > s && b < a && c > a && e > a && e < c && f > c && c - b >= Math.min(a - s, f - e);
}
export function waves(points: Swing[]) {
  for (let j = points.length - 6; j >= Math.max(0, points.length - 9); j--) {
    const q = points.slice(j);
    if (!impulse(q.map((s) => s.price))) continue;
    const d = q[1].price > q[0].price ? 1 : -1;
    if (q[6] && d * (q[6].price - q[5].price) >= 0) continue;
    if (q[7] && (d * (q[7].price - q[6].price) <= 0 || d * (q[7].price - q[5].price) >= 0)) continue;
    if (q[8] && d * (q[8].price - q[6].price) >= 0) continue;
    return q;
  }
}
export const elliott = method(
  "elliott",
  "G",
  L("Sóng Elliott · thử nghiệm", "Elliott waves · experimental"),
  "advanced",
  [num("legs", "Biên độ nhịp tối thiểu × ATR", "Minimum leg × ATR", 0.5, 0, 4, 0.1)],
  (x) => {
    const pts: Swing[] = [];
    for (const s of zigzag(x.pivots)) {
      const recent = last(pts);
      if (!recent || Math.abs(recent.price - s.price) >= x.a * x.val("legs")) pts.push(s);
    }
    const legs = waves(zigzag(pts));
    if (!legs) return;
    const impulseText = L(
      "Đếm sóng thử nghiệm. Sóng 2 giữ gốc, sóng 3 không ngắn nhất, sóng 4 không chồng sóng 1.",
      "Experimental count. Wave 2 holds the origin, 3 is not shortest and 4 avoids wave 1.",
    );
    const correction = L(
      "Sau năm nhịp, các điểm xoay ngược hướng được gắn A, B, C theo giả thuyết điều chỉnh.",
      "After five legs, opposite swings are marked A, B and C as a possible correction.",
    );
    x.draw("polyline", legs.slice(0, 6), L("Elliott 1–5"), blue, impulseText);
    if (legs.length > 6) x.draw("polyline", legs.slice(5), L("ABC"), gold, correction);
    legs
      .slice(1)
      .forEach((p, j) =>
        x.marker(
          p.index,
          p.price,
          L("12345ABC"[j]),
          j < 5 ? blue : gold,
          j < 5 ? impulseText : correction,
        ),
      );
    const end = last(legs);
    if (end.confirmed !== x.i) return;
    const side = end.kind === "high" ? "SELL" : "BUY";
    const text = legs.length === 6 ? impulseText : correction;
    x.event(legs.length === 6 ? "elliott.impulse" : "elliott.correction", text, side);
    if (legs.length === 6 || legs.length === 9) x.signal(side, 0.5, L("Elliott"), text, end.price);
  },
);
