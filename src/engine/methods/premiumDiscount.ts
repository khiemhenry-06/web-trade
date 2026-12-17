import { L, method, num, green, red, gray, fmt, last } from "../core/utils";
import { zigzag } from "../core/swing";
export const premiumDiscount = method(
  "premiumDiscount",
  "C",
  L("Nửa giá cao / thấp", "Premium / discount"),
  "intermediate",
  [num("legs", "Số nhịp", "Swing legs", 1, 1, 12)],
  (x) => {
    const points = zigzag(x.pivots).slice(-x.val("legs") - 1);
    if (points.length < 2) return;
    const prices = points.map((p) => p.price);
    const hi = Math.max(...prices),
      lo = Math.min(...prices),
      eq = (hi + lo) / 2;
    if (x.close < lo || x.close > hi || hi === lo) return;
    const text = L(
      "Trung điểm biên dao động là " + fmt(eq) + ". Nửa trên gọi là Premium, nửa dưới là Discount.",
      "The range midpoint is " + fmt(eq) + ". The upper half is premium and the lower half is discount.",
    );
    x.zone(points[0].index, eq, hi, L("Premium"), red, text);
    x.zone(points[0].index, lo, eq, L("Discount"), green, text);
    x.line(points[0].index, eq, L("50%"), gray, text);
    const buy = x.close < eq,
      side = buy ? "BUY" : "SELL";
    if (last(points).confirmed === x.i || (x.close - eq) * (x.prev.close - eq) <= 0)
      x.event(buy ? "price.discount" : "price.premium", text, side, { midpoint: eq });
    if ((buy && x.close > x.bar.open) || (!buy && x.close < x.bar.open))
      x.signal(side, 0.55, L(buy ? "Discount" : "Premium"), text, buy ? lo : hi);
  },
);
