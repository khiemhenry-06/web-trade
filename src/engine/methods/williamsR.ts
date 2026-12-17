import { L, method } from "../core/utils";
import { stochastic } from "../core/math";
import { period, oscillator } from "../core/momentum";
export const williamsR = method("williamsR", "F", L("Williams %R"), "basic", [period()], (x) => {
  const values = stochastic(
    x.closes,
    x.candles.map((c) => c.high),
    x.candles.map((c) => c.low),
    x.val("period"),
  ).map((v) => v - 100);
  oscillator(x, "williams", "Williams %R", values, -80, -20);
});
