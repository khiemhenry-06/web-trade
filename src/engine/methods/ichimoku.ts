import { L, method, num, blue, red, green, purple, last, pt, dir } from "../core/utils";
import { extrema, cross } from "../core/math";
import type { Candle, Point } from "../core/types";
export function cloud(c: Candle[], t = 9, k = 26, s = 52, shift = 26) {
  const highs = c.map((b) => b.high),
    lows = c.map((b) => b.low);
  const midpoint = (n: number) => {
    const hi = extrema(highs, n, true),
      lo = extrema(lows, n, false);
    return hi.map((v, i) => (v + lo[i]) / 2);
  };
  const tenkan = midpoint(t),
    kijun = midpoint(k),
    span = midpoint(s);
  // Align each span to its display bar. Never use Chikou's visual offset
  // in decisions: its plotted points are current closes shifted backwards.
  const a = c.map((_, i) => (tenkan[i - shift] + kijun[i - shift]) / 2),
    b = c.map((_, i) => span[i - shift] ?? NaN);
  return { tenkan, kijun, a, b };
}
export const ichimoku = method(
  "ichimoku",
  "F",
  L("Mây Ichimoku", "Ichimoku cloud"),
  "advanced",
  [
    num("tenkan", "Tenkan", "Tenkan", 9, 2, 60),
    num("kijun", "Kijun", "Kijun", 26, 3, 100),
    num("span", "Senkou B", "Senkou B", 52, 4, 180),
    num("shift", "Dịch nến", "Displacement", 26, 1, 100),
  ],
  (x) => {
    const shift = x.val("shift"),
      c = x.candles;
    const { tenkan, kijun, a, b } = cloud(c, x.val("tenkan"), x.val("kijun"), x.val("span"), shift);
    if (!x.ctx.fast) {
      const points: Point[] = [],
        values: number[] = [];
      for (let i = 0; i < c.length; i++)
        if (Number.isFinite(a[i]) && Number.isFinite(b[i])) {
          points.push(pt(c[i], a[i]));
          values.push(b[i]);
        }
      x.draw(
        "cloud",
        points,
        L("Kumo"),
        purple,
        L(
          "Hai đường Senkou A và B tạo mây, dịch về phía trước " + shift + " nến.",
          "The two Senkou spans form the cloud, shifted forward " + shift + " bars.",
        ),
        { values },
      );
      x.series(tenkan, "Tenkan", blue, L("Trung điểm biên độ ngắn hạn.", "Short range midpoint."));
      x.series(kijun, "Kijun", red, L("Trung điểm biên độ dài hơn.", "Longer range midpoint."));
      x.series(
        x.closes.slice(shift),
        "Chikou",
        green,
        L(
          "Giá đóng hiện tại dịch lùi " + shift + " nến để đối chiếu.",
          "Current close plotted " + shift + " bars back for comparison.",
        ),
      );
    }
    const tk = cross(tenkan, kijun);
    if (tk)
      x.event(
        "ichi.cross",
        L(
          "Tenkan cắt " + (tk > 0 ? "lên" : "xuống") + " Kijun.",
          "Tenkan crossed " + (tk > 0 ? "above" : "below") + " Kijun.",
        ),
        dir(tk),
      );
    const above = x.close > Math.max(last(a), last(b)),
      below = x.close < Math.min(last(a), last(b));
    if (!above && !below) return;
    const broke = above
      ? x.prev.close <= Math.max(last(a, 1), last(b, 1))
      : x.prev.close >= Math.min(last(a, 1), last(b, 1));
    const detail = L(
      "Giá đóng " +
        (above ? "trên" : "dưới") +
        " mây Kumo. Kiểm tra Tenkan và Kijun có cùng hướng không.",
      "The close is " +
        (above ? "above" : "below") +
        " the cloud. Check whether Tenkan and Kijun agree.",
    );
    const side = above ? "BUY" : "SELL";
    if (broke || tk || !Number.isFinite(last(b, 1)))
      x.event(broke ? "ichi.break" : "ichi.trend", detail, side);
    if (above ? last(tenkan) > last(kijun) : last(tenkan) < last(kijun)) {
      const reason = L(
        above ? "Giá trên mây và Tenkan trên Kijun." : "Giá dưới mây và Tenkan dưới Kijun.",
        above
          ? "Price above cloud with Tenkan above Kijun."
          : "Price below cloud with Tenkan below Kijun.",
      );
      x.signal(side, broke || tk ? 0.88 : 0.66, L("Ichimoku"), reason, last(kijun));
    }
  },
);
