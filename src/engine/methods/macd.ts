import { L, method, num, cyan, gold, green, last, fmt, dir } from "../core/utils";
import { ema, cross } from "../core/math";
import { addDivergence, divergenceSettings } from "../core/momentum";
export function macdValues(closes: number[], fast = 12, slow = 26, signal = 9) {
  const base = ema(closes, slow),
    line = ema(closes, fast).map((v, i) => v - base[i]);
  const average = ema(line, signal);
  return { line, average, hist: line.map((v, i) => v - average[i]) };
}
export const macd = method(
  "macd",
  "F",
  L("MACD & phân kỳ", "MACD & divergence"),
  "basic",
  [
    num("fast", "EMA nhanh", "Fast EMA", 12, 2, 100),
    num("slow", "EMA chậm", "Slow EMA", 26, 3, 200),
    num("signal", "Tín hiệu", "Signal", 9, 2, 50),
    ...divergenceSettings,
  ],
  (x) => {
    const { line, average, hist } = macdValues(x.closes, x.val("fast"), x.val("slow"), x.val("signal"));
    const value = last(hist);
    if (!Number.isFinite(value)) return;
    x.series(
      hist,
      "Histogram",
      green,
      L("Khoảng cách MACD đến đường tín hiệu.", "Distance from MACD to its signal."),
      "MACD",
      [0],
      true,
    );
    x.series(
      line,
      "MACD",
      cyan,
      L("Hiệu của hai đường EMA nhanh và chậm.", "Fast EMA minus slow EMA."),
      "MACD",
    );
    x.series(average, "Signal", gold, L("Đường EMA của MACD.", "EMA of the MACD line."), "MACD");
    const div = addDivergence(x, "macd", "MACD", line);
    const d = cross(line, average),
      turn = (value - last(hist, 1)) * (last(hist, 1) - last(hist, 2)) < 0;
    const detail = L(
      "MACD " + (value > 0 ? "trên" : "dưới") + " đường tín hiệu. Histogram = " + fmt(value) + ".",
      "MACD is " + (value > 0 ? "above" : "below") + " its signal. Histogram = " + fmt(value) + ".",
    );
    if (d || turn) x.event(d ? "macd.cross" : "macd.histogram", detail, dir(value), { value });
    if (d && !div && x.values.mode !== "divergence") x.signal(dir(d), 0.76, L("MACD"), detail);
  },
);
