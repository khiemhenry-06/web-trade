import type { Candle, Local, Side } from "../core/types";
import { L, method, num, green, red, gold, last, fmt } from "../core/utils";
import { touches } from "../core/zones";

export type Pattern = { name: string; side?: Side; why: Local };
const shape = (c: Candle) => {
  const hi = Math.max(c.open, c.close),
    lo = Math.min(c.open, c.close);
  return {
    ...c,
    hi,
    lo,
    b: hi - lo,
    r: c.high - c.low,
    up: c.close > c.open,
    u: c.high - hi,
    l: lo - c.low,
  };
};
export function detectCandles(c: Candle[], tolerance = 0.1): Pattern[] {
  const result: Pattern[] = [];
  if (!c.length) return result;
  const z = shape(last(c)),
    p = c.length > 1 ? shape(last(c, 1)) : undefined,
    q = c.length > 2 ? shape(last(c, 2)) : undefined;
  if (!(z.r > 0)) return result;
  const add = (name: string, vi: string, en: string, side?: Side) => {
    result.push({ name, side, why: L(vi, en) });
  };
  const side = z.up ? "BUY" : "SELL";
  if (p && p.r > 0 && q && q.r > 0) {
    if (
      q.b >= 0.5 * q.r &&
      p.b <= 0.3 * p.r &&
      p.hi <= (q.hi + q.lo) / 2 &&
      !q.up &&
      z.up &&
      z.b >= 0.5 * z.r &&
      z.close > (q.hi + q.lo) / 2
    )
      add(
        "Morning Star",
        "Nến nhỏ chững lại sau nhịp giảm, rồi giá đóng trên nửa thân nến đầu.",
        "A small pause after a decline is followed by a close above the first body midpoint.",
        "BUY",
      );
    if (
      q.b >= 0.5 * q.r &&
      p.b <= 0.3 * p.r &&
      p.lo >= (q.hi + q.lo) / 2 &&
      q.up &&
      !z.up &&
      z.b >= 0.5 * z.r &&
      z.close < (q.hi + q.lo) / 2
    )
      add(
        "Evening Star",
        "Nến nhỏ sau nhịp tăng, rồi giá đóng dưới nửa thân nến đầu.",
        "A small pause after a rise is followed by a close below the first body midpoint.",
        "SELL",
      );
    if (
      [q, p, z].every((b) => b.up === z.up && b.b >= b.r * 0.5) &&
      p.open >= q.lo &&
      p.open <= q.hi &&
      z.open >= p.lo &&
      z.open <= p.hi &&
      (z.up ? z.close > p.close && p.close > q.close : z.close < p.close && p.close < q.close)
    )
      add(
        z.up ? "Three White Soldiers" : "Three Black Crows",
        "Ba thân nến lớn cùng hướng và giá đóng liên tiếp đi xa hơn.",
        "Three large bodies move in the same direction with progressively stronger closes.",
        side,
      );
  }
  if (p && p.r > 0) {
    if (z.up !== p.up && p.b > 0 && z.b > 0) {
      if (z.b >= 0.7 * z.r && p.b >= 0.7 * p.r && (z.up ? z.open > p.hi : z.open < p.lo))
        add(
          "Kicker",
          "Hai thân dài đảo chiều với khoảng trống giữa hai thân.",
          "Two long opposing candles leave a gap between their bodies.",
          side,
        );
      if (z.hi >= p.hi && z.lo <= p.lo && z.b > p.b)
        add(
          "Engulfing",
          "Thân nến mới đổi hướng và bao trọn thân trước.",
          "The new body reverses direction and engulfs the previous body.",
          side,
        );
      if (z.hi < p.hi && z.lo > p.lo && p.b >= p.r * 0.5)
        add(
          "Harami",
          "Thân nhỏ ngược màu nằm trong thân dài trước.",
          "A small opposite body is nested inside the preceding long one.",
          side,
        );
      if (z.up ? Math.abs(z.low - p.low) <= tolerance : Math.abs(z.high - p.high) <= tolerance)
        add(
          z.up ? "Tweezer Bottom" : "Tweezer Top",
          "Hai nến đổi màu tạo hai cực trị gần bằng nhau.",
          "Opposite candles test almost identical extremes.",
          side,
        );
    }
  }
  if (z.b <= 0.1 * z.r)
    add(
      "Doji",
      "Giá mở và đóng gần trùng nhau, chưa xác định hướng.",
      "Open and close nearly coincide, leaving direction undecided.",
    );
  else if (z.b <= 0.35 * z.r) {
    const falling = p && q && p.close < q.close && (c.length < 4 || q.close < last(c, 3).close);
    const rising = p && q && p.close > q.close && (c.length < 4 || q.close > last(c, 3).close);
    if (z.l >= 2 * z.b && z.u <= 0.15 * z.r && z.close >= z.high - z.r / 3)
      add(
        falling ? "Hammer" : "Bullish Pin Bar",
        "Râu dưới dài ít nhất hai thân, giá đóng ở một phần ba trên.",
        "The lower wick spans at least two bodies and the close is in the upper third.",
        "BUY",
      );
    if (z.u >= 2 * z.b && z.l <= 0.15 * z.r && z.close <= z.low + z.r / 3)
      add(
        rising ? "Shooting Star" : "Bearish Pin Bar",
        "Râu trên dài ít nhất hai thân, giá đóng ở một phần ba dưới.",
        "The upper wick spans at least two bodies and the close is in the lower third.",
        "SELL",
      );
  }
  if (z.b >= 0.9 * z.r)
    add(
      "Marubozu",
      "Thân nến chiếm ít nhất 90% toàn bộ biên độ.",
      "The real body covers at least 90% of the range.",
      side,
    );
  if (p && p.r > 0) {
    if (z.high < p.high && z.low > p.low)
      add(
        "Inside Bar",
        "Cả đỉnh lẫn đáy đều nằm trong nến trước.",
        "Both extremes are contained by the prior candle.",
      );
    if (z.high > p.high && z.low < p.low)
      add(
        "Outside Bar",
        "Nến vượt qua cả đỉnh lẫn đáy trước.",
        "The range exceeds both extremes of the preceding candle.",
        z.b > z.r * 0.3 ? side : undefined,
      );
  }
  return result;
}

export const candlePatterns = method(
  "candlePatterns",
  "B",
  L("Mô hình nến", "Candlestick patterns"),
  "basic",
  [num("tolerance", "Sai số Tweezer × ATR", "Tweezer tolerance × ATR", 0.08, 0.01, 0.5, 0.01)],
  (x) => {
    const choices = detectCandles(x.candles, x.a * x.val("tolerance"));
    if (!choices.length) return;
    const main = choices.find((t) => t.side) ?? choices[0];
    const { name, why, side } = main,
      buy = side === "BUY";
    const zone = x.zones
      .filter(
        (z) =>
          z.start < x.i &&
          z.broken === undefined &&
          touches(x.bar, z) &&
          (!side ||
            (buy
              ? z.role === "support" && x.close >= z.low
              : z.role === "resistance" && x.close <= z.high)),
      )
      .sort((a, b) => b.score - a.score)[0];
    const label = L(choices.map((t) => t.name).join(" · "));
    const detail = L(
      name +
        ". " +
        why.vi +
        " " +
        (zone
          ? "Giá phản ứng ngay tại " + fmt(zone.low) + "–" + fmt(zone.high) + "."
          : "Mẫu này không đáng tin khi thiếu vùng hỗ trợ hoặc kháng cự phù hợp."),
      name +
        ". " +
        why.en +
        " " +
        (zone
          ? "Price reacted in " + fmt(zone.low) + "–" + fmt(zone.high) + "."
          : "This pattern is unreliable without a matching support or resistance zone."),
    );
    x.marker(
      x.i,
      buy ? x.bar.low : x.bar.high,
      label,
      !zone || !side ? gold : buy ? green : red,
      detail,
    );
    if (!zone || !side) {
      x.event(!zone ? "candle.weak" : "candle.neutral", detail, undefined, { name });
      return;
    }
    x.indicate(
      buy ? "candle.bull" : "candle.bear",
      side,
      label,
      detail,
      0.55 + zone.score * 0.42,
      buy ? Math.min(zone.low, x.bar.low) : Math.max(zone.high, x.bar.high),
      { name, low: zone.low, high: zone.high },
    );
  },
);
