import { L, method, num, cyan, gray, last, fmt } from "../core/utils";
import { sma } from "../core/math";
import { period } from "../core/momentum";
export function bollingerValues(closes: number[], n = 20, m = 2) {
  const mid = sma(closes, n);
  const deviation = mid.map((mean, i) => {
    if (!Number.isFinite(mean)) return NaN;
    let variance = 0;
    for (let j = i - n + 1; j <= i; j++) variance += (closes[j] - mean) ** 2;
    return Math.sqrt(variance / n) * m;
  });
  return {
    mid,
    upper: mid.map((v, i) => v + deviation[i]),
    lower: mid.map((v, i) => v - deviation[i]),
    width: deviation.map((d, i) => (2 * d) / mid[i]),
  };
}
export const bollinger = method(
  "bollinger",
  "F",
  L("Dải Bollinger", "Bollinger bands"),
  "basic",
  [period(20), num("deviation", "Độ lệch chuẩn", "Standard deviations", 2, 0.5, 4, 0.1)],
  (x) => {
    const { upper, mid, lower, width } = bollingerValues(x.closes, x.val("period"), x.val("deviation"));
    const text = L(
      "Hai dải cách trung bình " + x.val("deviation") + " độ lệch chuẩn.",
      "Each band is " + x.val("deviation") + " standard deviations from the mean.",
    );
    x.series(mid, "SMA", gray, text);
    x.series(upper, "BB +", cyan, text);
    x.series(lower, "BB −", cyan, text);
    if (!Number.isFinite(last(width))) return;
    if (x.n >= x.val("period") + 30 && last(width) <= Math.min(...width.slice(-31, -1)))
      x.event(
        "bb.squeeze",
        L(
          "Độ rộng dải còn " + fmt(last(width) * 100, 2) + "%, thấp nhất trong 31 nến.",
          "Band width fell to " + fmt(last(width) * 100, 2) + "%, a 31-bar low.",
        ),
      );
    const above = x.close > last(upper),
      below = x.close < last(lower),
      prevHigh = x.prev.close > last(upper, 1),
      prevLow = x.prev.close < last(lower, 1);
    if ((above && !prevHigh) || (below && !prevLow))
      x.indicate(
        "bb.break",
        above ? "BUY" : "SELL",
        L("Bollinger"),
        L(
          "Nến vừa đóng ngoài dải " + (above ? "trên." : "dưới."),
          "The candle closed outside the " + (above ? "upper" : "lower") + " band.",
        ),
        0.7,
      );
    else if (!above && !below && (prevHigh || prevLow))
      x.indicate(
        "bb.revert",
        prevHigh ? "SELL" : "BUY",
        L("Bollinger"),
        L(
          "Giá từ ngoài dải quay vào trong, có thể trở về đường trung bình.",
          "Price returned inside the envelope, a possible mean reversion.",
        ),
        0.66,
      );
  },
);
