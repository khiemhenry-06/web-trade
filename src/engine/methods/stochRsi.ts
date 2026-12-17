import { L, method, num } from "../core/utils";
import { stochastic, sma, rsiSeries } from "../core/math";
import { period, oscillator } from "../core/momentum";
export const stochRsi = method(
  "stochRsi",
  "F",
  L("Stochastic RSI"),
  "intermediate",
  [
    period(),
    num("window", "Khoảng RSI", "RSI range", 14, 2, 100),
    num("smooth", "Làm mượt K", "Smooth K", 3, 1, 30),
    num("signal", "Chu kỳ D", "D period", 3, 1, 30),
  ],
  (x) => {
    const values = rsiSeries(x.closes, x.val("period"));
    const k = sma(stochastic(values, values, values, x.val("window")), x.val("smooth"));
    oscillator(x, "stochRsi", "Stoch RSI", k, 20, 80, sma(k, x.val("signal")));
  },
);
