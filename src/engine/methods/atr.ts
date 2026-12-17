import { L, method, orange, last, fmt } from "../core/utils";
import { atrSeries } from "../core/atr";
import { period } from "../core/momentum";
export const atr = method(
  "atr",
  "F",
  L("ATR · biến động", "ATR · volatility"),
  "basic",
  [period()],
  (x) => {
    const values = atrSeries(x.candles, x.val("period")),
      v = last(values),
      prev = last(values, 1);
    if (!Number.isFinite(v)) return;
    const detail = L(
      "ATR " + fmt(v) + " đo mức dao động trung bình, không chỉ hướng giá.",
      "ATR " + fmt(v) + " measures average range, without a directional bias.",
    );
    x.series(values, "ATR", orange, detail, "ATR");
    if (Math.abs(v - prev) > prev * 0.05)
      x.event(v > prev ? "atr.rise" : "atr.fall", detail, undefined, { value: v });
  },
);
