import { L, method, num, green, red, gray, last, fmt } from "../core/utils";
import { trend } from "../core/swing";
export const marketStructure = method(
  "marketStructure",
  "A",
  L("Cấu trúc giá", "Market structure"),
  "basic",
  [num("count", "Số nhãn", "Visible labels", 10, 2, 40)],
  (x) => {
    const points = x.pivots;
    for (const kind of ["high", "low"] as const) {
      const subset = points.filter((p) => p.kind === kind).slice(-1 - x.val("count"));
      for (let j = 1; j < subset.length; j++) {
        const p = subset[j],
          q = subset[j - 1],
          up = p.price > q.price,
          eq = p.price === q.price;
        const hi = kind === "high";
        const code = (eq ? "EQ" : up ? "H" : "L") + (hi ? "H" : "L");
        const text = L(
          (hi ? "Đỉnh" : "Đáy") +
            " " +
            fmt(p.price) +
            (eq ? " bằng " : up ? " cao hơn " : " thấp hơn ") +
            (hi ? "đỉnh" : "đáy") +
            " " +
            fmt(q.price) +
            ".",
          (hi ? "High" : "Low") +
            " " +
            fmt(p.price) +
            (eq ? " equals " : up ? " is above " : " is below ") +
            fmt(q.price) +
            ".",
        );
        x.marker(p.index, p.price, L(code), eq ? gray : up ? green : red, text);
        if (p.confirmed === x.i)
          x.event(
            eq ? "structure.range" : "structure." + code.toLowerCase(),
            text,
            eq ? undefined : up ? "BUY" : "SELL",
            { level: p.price, previous: q.price },
          );
      }
    }
    const t = trend(points);
    if (t === "sideways") return;
    const up = t === "up",
      label = L(up ? "HH + HL" : "LH + LL");
    const detail = up
      ? L(
          "Hai đỉnh và hai đáy gần nhất cùng nâng lên.",
          "The latest two highs and lows have both risen.",
        )
      : L(
          "Hai đỉnh và hai đáy gần nhất cùng hạ xuống.",
          "The latest two highs and lows have both fallen.",
        );
    const edge = last(points.filter((p) => p.kind === (up ? "low" : "high"))).price;
    if (up ? x.close > edge : x.close < edge) x.signal(up ? "BUY" : "SELL", 0.72, label, detail, edge);
  },
);
