import { L, method, num, select, fmt, gold, gray } from "../core/utils";
import { zigzag } from "../core/swing";
export const fibonacci = method(
  "fibonacci",
  "E",
  L("Hồi và mở rộng Fibonacci", "Fibonacci retracements"),
  "intermediate",
  [
    select("level", "Mức tín hiệu", "Trigger level", ["all", "0.236", "0.382", "0.5", "0.618", "0.786"]),
    num("tolerance", "Dung sai × ATR", "Tolerance × ATR", 0.1, 0, 0.6, 0.05),
  ],
  (x) => {
    const [a, b] = zigzag(x.pivots).slice(-2);
    if (!b || a.price === b.price) return;
    const up = b.price > a.price,
      side = up ? "BUY" : "SELL",
      swing = b.price - a.price;
    const z = x.zones.filter((t) => t.broken === undefined),
      tol = x.val("tolerance") * x.a;
    x.draw(
      "line",
      [a, b],
      L("Fibonacci"),
      gold,
      L("Hai điểm xoay đã xác nhận gần nhất.", "The last confirmed swing pair."),
      { dashed: true },
    );
    for (const r of [0.618, 0.5, 0.382, 0.786, 0.236, 1.272, 1.618]) {
      const value = r > 1 ? a.price + r * swing : b.price - r * swing;
      const match = z.some((q) => value >= q.low && value <= q.high);
      const label = L(r + (match ? " + S/R" : ""));
      const detail = L(
        (r > 1 ? "Mở rộng " : "Mức hồi ") +
          r +
          " tại " +
          fmt(value) +
          (match ? ", trùng vùng hỗ trợ hoặc kháng cự." : "."),
        (r > 1 ? "Extension " : "Retracement ") +
          r +
          " at " +
          fmt(value) +
          (match ? ", overlapping support or resistance." : "."),
      );
      x.line(b.index, value, label, match || r === 0.618 ? gold : gray, detail, r !== 0.618);
      if (r > 1 || x.r.signals.length || (x.values.level !== "all" && Number(x.values.level) !== r))
        continue;
      if (
        x.bar.low <= value + tol &&
        x.bar.high >= value - tol &&
        (up ? x.close > value : x.close < value)
      )
        x.indicate(
          match ? "fib.confluence" : "fib.touch",
          side,
          label,
          detail,
          match ? 0.9 : 0.65,
          a.price,
          { ratio: r, level: value },
        );
    }
  },
);
