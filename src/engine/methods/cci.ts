import { L, method } from "../core/utils";
import { sma } from "../core/math";
import { period, oscillator } from "../core/momentum";
export const cci = method("cci", "F", L("CCI"), "intermediate", [period(20)], (x) => {
  const n = x.val("period"),
    tp = x.candles.map((b) => (b.high + b.low + b.close) / 3);
  const values = sma(tp, n).map((avg, i) => {
    if (i < n - 1) return NaN;
    let delta = 0;
    for (let j = i - n + 1; j <= i; j++) delta += Math.abs(tp[j] - avg);
    return delta < 1e-10 ? 0 : (tp[i] - avg) / ((0.015 * delta) / n);
  });
  oscillator(x, "cci", "CCI", values, -100, 100);
});
