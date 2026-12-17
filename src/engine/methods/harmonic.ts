import { zigzag } from "../core/swing";
import { L, method, num, fmt, purple, gold } from "../core/utils";
import type { Swing } from "../core/types";
export function classifyHarmonic(prices: number[], tolerance = 0.06) {
  if (prices.length < 4) return;
  const [d, c, b, a, x] = prices.slice(-5).reverse();
  const ab = Math.abs(a - b),
    bc = Math.abs(c - b),
    cd = Math.abs(d - c),
    xa = Math.abs(a - x);
  if (!ab || !bc || !cd || (a - b) * (b - c) >= 0 || (b - c) * (c - d) >= 0) return;
  const inRange = (v: number, lo: number, hi = lo) =>
    v >= lo * (1 - tolerance) && v <= hi * (1 + tolerance);
  const retrace = bc / ab,
    ext = cd / bc;
  if (xa > 0 && (x - a) * (a - b) < 0) {
    const ratio = ab / xa,
      ad = Math.abs(a - d) / xa;
    if (inRange(retrace, 0.382, 0.886)) {
      if (inRange(ratio, 0.618) && inRange(ad, 0.786) && inRange(ext, 1.13, 1.618)) return "Gartley";
      if (inRange(ratio, 0.382, 0.5) && inRange(ad, 0.886) && inRange(ext, 1.618, 2.618)) return "Bat";
      if (inRange(ratio, 0.786) && inRange(ad, 1.27, 1.618) && inRange(ext, 1.618, 2.618))
        return "Butterfly";
      if (inRange(ratio, 0.382, 0.618) && inRange(ad, 1.618) && inRange(ext, 2.24, 3.618)) return "Crab";
    }
    // Shark uses the 0-X-A-B-C convention mapped to the last five swings.
    const xc = Math.abs(c - x);
    if (inRange(retrace, 1.13, 1.618) && inRange(ext, 1.618, 2.24) && inRange(cd / xc, 0.886, 1.13))
      return "Shark";
    if (inRange(ratio, 0.382, 0.618) && inRange(xc / xa, 1.272, 1.414) && inRange(cd / xc, 0.786))
      return "Cypher";
  }
  if (inRange(retrace, 0.382, 0.886) && inRange(ext, 1.13, 2.618) && inRange(cd / ab, 1)) return "ABCD";
}
export function harmonicMatches(points: Swing[], tolerance: number) {
  for (let i = points.length; i >= 4; i--) {
    const q = points.slice(Math.max(0, i - 5), i);
    const name = classifyHarmonic(
      q.map((s) => s.price),
      tolerance,
    );
    if (name) return { name, points: name === "ABCD" ? q.slice(-4) : q };
  }
}
export const harmonic = method(
  "harmonic",
  "E",
  L("Mô hình Harmonic", "Harmonic patterns"),
  "advanced",
  [
    num("tolerance", "Sai số tỷ lệ", "Ratio tolerance", 0.06, 0.01, 0.2, 0.01),
    num("bars", "Hiệu lực (nến)", "Valid bars", 6, 1, 30),
  ],
  (x) => {
    const match = harmonicMatches(zigzag(x.pivots), x.val("tolerance"));
    if (!match) return;
    const { name, points } = match,
      d = points[points.length - 1],
      buy = d.kind === "low",
      side = buy ? "BUY" : "SELL";
    const [a, b, c] = points.slice(-4);
    const margin = Math.max(x.a * 0.2, Math.abs(c.price - d.price) * x.val("tolerance"));
    const low = d.price - margin,
      high = d.price + margin;
    const ratio = fmt(Math.abs((d.price - c.price) / (b.price - a.price)), 3);
    const text = L(
      name + " với CD/AB = " + ratio + ". Vùng PRZ quanh D là vùng đảo chiều giả định.",
      name + " with CD/AB = " + ratio + ". The PRZ around D is a possible reversal area.",
    );
    x.draw("polyline", points, L(name), purple, text, { width: 2 });
    points.forEach((s, i) =>
      x.marker(s.index, s.price, L((name === "ABCD" ? "ABCD" : "XABCD")[i]), gold, text),
    );
    x.zone(d.index, low, high, L("PRZ"), purple, text);
    if (x.i === d.confirmed) x.event("harmonic.prz", text, side, { name, low, high });
    if (
      x.i - d.confirmed < x.val("bars") &&
      !x.candles.slice(d.confirmed).some((b) => (buy ? b.close < low : b.close > high))
    )
      x.signal(side, 0.82, L(name), text, buy ? low : high);
  },
);
