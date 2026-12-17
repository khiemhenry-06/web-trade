import { L, method, num } from "../core/utils";
import { stochastic as raw, sma } from "../core/math";
import { period, oscillator } from "../core/momentum";
export const stochastic = method(
  "stochastic",
  "F",
  L("Stochastic"),
  "basic",
  [
    period(),
    num("smooth", "Làm mượt K", "Smooth K", 3, 1, 30),
    num("signal", "Chu kỳ D", "D period", 3, 1, 30),
  ],
  (x) => {
    const k = sma(
      raw(
        x.closes,
        x.candles.map((c) => c.high),
        x.candles.map((c) => c.low),
        x.val("period"),
      ),
      x.val("smooth"),
    );
    oscillator(x, "stochastic", "Stochastic", k, 20, 80, sma(k, x.val("signal")));
  },
);
