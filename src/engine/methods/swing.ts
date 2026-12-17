import { L, method, num, fmt, red, green } from "../core/utils";
export const swing = method(
  "swing",
  "A",
  L("Đỉnh và đáy", "Swing pivots"),
  "basic",
  [num("left", "Nến trái", "Left bars", 3, 1, 25), num("right", "Nến phải", "Right bars", 3, 1, 25)],
  (x) => {
    for (const p of x.pivots.slice(-16)) {
      const hi = p.kind === "high";
      const label = hi ? L("Đỉnh", "High") : L("Đáy", "Low");
      const detail = L(
        label.vi +
          " " +
          fmt(p.price) +
          " được xác nhận sau " +
          (p.confirmed - p.index) +
          " nến bên phải.",
        label.en +
          " " +
          fmt(p.price) +
          " confirmed after " +
          (p.confirmed - p.index) +
          " bars on the right.",
      );
      x.marker(p.index, p.price, label, hi ? red : green, detail);
      if (p.confirmed === x.i)
        x.indicate("swing." + p.kind, hi ? "SELL" : "BUY", label, detail, 0.5, p.price, {
          level: p.price,
        });
    }
  },
);
