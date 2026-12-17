import { L, method, num, gold, fmt } from "../core/utils";
import { zigzag } from "../core/swing";
import { distance, touches } from "../core/zones";
export const ote = method(
  "ote",
  "C",
  L("Vùng hồi OTE", "OTE retracement"),
  "advanced",
  [
    num("start", "Từ tỷ lệ", "From ratio", 0.62, 0.5, 0.78, 0.01),
    num("end", "Đến tỷ lệ", "To ratio", 0.79, 0.63, 0.95, 0.01),
  ],
  (x) => {
    const [a, b] = zigzag(x.pivots).slice(-2);
    if (!b || b.price === a.price) return;
    const up = b.price > a.price,
      side = up ? "BUY" : "SELL";
    const y = (r: number) => b.price + (a.price - b.price) * r;
    const edges = [y(x.val("start")), y(x.val("end"))],
      low = Math.min(...edges),
      high = Math.max(...edges);
    const label = L("OTE"),
      text = L(
        "Nhịp giá hồi từ " +
          fmt(x.val("start") * 100) +
          " đến " +
          fmt(x.val("end") * 100) +
          "% của sóng gần nhất.",
        "The retracement band covers " +
          fmt(x.val("start") * 100) +
          " to " +
          fmt(x.val("end") * 100) +
          "% of the latest swing.",
      );
    x.zone(b.index, low, high, label, gold, text);
    if (distance(x.close, { low, high }) < x.a * 0.5) x.watch(side, low, high, label, text);
    if (touches(x.bar, { low, high })) {
      if (!touches(x.prev, { low, high }) || b.confirmed === x.i)
        x.event("ote.touch", text, side, { low, high });
      if (up ? x.close >= low : x.close <= high) x.signal(side, 0.7, label, text, a.price);
    }
  },
);
