import { L, method, last, green, red, gray } from "../core/utils";
import { extrema } from "../core/math";
import { period } from "../core/momentum";
export const donchian = method(
  "donchian",
  "F",
  L("Kênh Donchian · Turtle", "Donchian · Turtle"),
  "intermediate",
  [period(20)],
  (x) => {
    const n = x.val("period");
    // The channel must exclude the triggering bar, otherwise a close can never
    // exceed its own high or fall below its own low.
    const band = (upper: boolean) => [
      NaN,
      ...extrema(
        x.candles.map((b) => (upper ? b.high : b.low)),
        n,
        upper,
      ).slice(0, -1),
    ];
    const hi = band(true),
      lo = band(false);
    const detail = L(
      "Biên cao và thấp của " + n + " nến trước, không tính nến vừa đóng.",
      "Highest high and lowest low of the previous " + n + " bars, excluding the latest close.",
    );
    x.series(hi, "DC +", green, detail);
    x.series(lo, "DC −", red, detail);
    x.series(
      hi.map((v, i) => (v + lo[i]) / 2),
      "DC",
      gray,
      detail,
    );
    if (x.close > last(hi) || x.close < last(lo))
      x.indicate(
        "donchian.break",
        x.close > last(hi) ? "BUY" : "SELL",
        L("Donchian"),
        L("Giá đóng vượt kênh. " + detail.vi, "The close broke the channel. " + detail.en),
        0.75,
      );
  },
);
