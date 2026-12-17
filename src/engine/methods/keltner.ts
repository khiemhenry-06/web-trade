import { L, method, num, last, cyan, gray } from "../core/utils";
import { ema } from "../core/math";
import { atrSeries } from "../core/atr";
import { period } from "../core/momentum";
export const keltner = method(
  "keltner",
  "F",
  L("Kênh Keltner", "Keltner channel"),
  "intermediate",
  [
    period(20),
    num("atr", "Chu kỳ ATR", "ATR period", 10, 2, 80),
    num("width", "Hệ số ATR", "ATR factor", 2, 0.5, 5, 0.25),
  ],
  (x) => {
    const mid = ema(x.closes, x.val("period")),
      vol = atrSeries(x.candles, x.val("atr"));
    const detail = L(
      "Hai biên cách đường EMA " + x.val("width") + " lần ATR.",
      "Bands are " + x.val("width") + " ATR from the EMA.",
    );
    x.series(mid, "EMA", gray, detail);
    for (const d of [1, -1]) {
      const band = mid.map((v, i) => v + d * vol[i] * x.val("width"));
      x.series(band, d > 0 ? "KC +" : "KC −", cyan, detail);
      if (d * (x.close - last(band)) > 0 && d * (x.prev.close - last(band, 1)) <= 0)
        x.indicate(
          "keltner.break",
          d > 0 ? "BUY" : "SELL",
          L("Keltner"),
          L("Giá đóng ngoài kênh. " + detail.vi, "Close outside the channel. " + detail.en),
          0.7,
          last(mid),
        );
    }
  },
);
