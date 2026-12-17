import { L, method, num, select, gold, cyan, purple, last } from "../core/utils";
import { ema, sma, hma, cross } from "../core/math";
export const movingAverages = method(
  "movingAverages",
  "F",
  L("Đường trung bình", "Moving averages"),
  "basic",
  [
    select("kind", "Loại", "Type", ["EMA", "SMA", "HMA"]),
    num("fast", "Nhanh", "Fast", 20, 2, 200),
    num("mid", "Vừa", "Medium", 50, 2, 300),
    num("slow", "Chậm", "Slow", 200, 2, 350),
  ],
  (x) => {
    const kind = x.values.kind,
      calc = kind === "EMA" ? ema : kind === "SMA" ? sma : hma;
    const closes = x.closes;
    const [, mid, slow] = ["fast", "mid", "slow"].map((key, i) => {
      const n = x.val(key),
        values = calc(closes, n);
      x.series(
        values,
        kind + " " + n,
        [gold, cyan, purple][i],
        L(
          kind + " làm mượt giá đóng trong " + n + " nến.",
          kind + " smooths closes over " + n + " bars.",
        ),
      );
      return values;
    });
    const d = last(mid) - last(slow),
      change = cross(mid, slow);
    if (!d) return;
    const label = L(kind + " " + x.val("mid") + "/" + x.val("slow"));
    const head = change > 0 ? "Golden Cross. " : change < 0 ? "Death Cross. " : "";
    const detail = L(
      head +
        kind +
        " " +
        x.val("mid") +
        " nằm " +
        (d > 0 ? "trên" : "dưới") +
        " đường " +
        x.val("slow") +
        ".",
      head +
        kind +
        " " +
        x.val("mid") +
        " is " +
        (d > 0 ? "above" : "below") +
        " the " +
        x.val("slow") +
        " average.",
    );
    const side = d > 0 ? "BUY" : "SELL";
    if (change || !Number.isFinite(last(slow, 1)) || cross(closes, mid))
      x.event(change > 0 ? "ma.golden" : change < 0 ? "ma.death" : "ma.trend", detail, side);
    x.signal(side, change ? 0.9 : 0.67, label, detail);
  },
);
