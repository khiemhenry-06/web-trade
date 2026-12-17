import { L, method, num, green, red, blue, fmt } from "../core/utils";
import { mean } from "../core/math";
export const wyckoff = method(
  "wyckoff",
  "G",
  L("Wyckoff · thử nghiệm", "Wyckoff · experimental"),
  "advanced",
  [
    num("range", "Số nến nền", "Range length", 30, 12, 120),
    num("width", "Biên tối đa × ATR", "Maximum range × ATR", 7, 2, 20, 0.5),
  ],
  (x) => {
    const n = x.val("range"),
      from = x.i - n;
    if (from < n || !x.ctx.atr) return;
    const c = x.candles.slice(from, x.i);
    const high = Math.max(...c.map((b) => b.high)),
      low = Math.min(...c.map((b) => b.low));
    const width = high - low;
    if (width > x.a * x.val("width") || width < x.a) return;
    const prior = x.candles[from].open - x.candles[from - n].open;
    const accumulation = prior < 0;
    const label = accumulation ? L("Tích lũy?", "Accumulation?") : L("Phân phối?", "Distribution?");
    const detail = L(
      "Thử nghiệm. Biên ngang rộng " +
        fmt(width / x.a, 2) +
        " ATR sau nhịp " +
        (accumulation ? "giảm." : "tăng."),
      "Experimental. A " +
        fmt(width / x.a, 2) +
        " ATR range followed a " +
        (accumulation ? "decline." : "rally."),
    );
    x.zone(from, low, high, label, blue, detail);
    const spring = x.bar.low < low && x.close > low && x.close <= high;
    const upthrust = x.bar.high > high && x.close < high && x.close >= low;
    const sos =
      x.close > high && x.bar.volume > mean(c.map((b) => b.volume)) * 1.2 && x.close > x.bar.open;
    if (spring && upthrust) return;
    if (spring || upthrust || sos) {
      const name = L(sos ? "SOS" : spring ? "Spring" : "Upthrust"),
        side = upthrust ? "SELL" : "BUY";
      const text = sos
        ? L(
            "Thử nghiệm SOS. Giá đóng vượt biên trên với khối lượng cao hơn trung bình ít nhất 20%.",
            "Experimental SOS. Price closed above the range on volume over 20% above average.",
          )
        : L(
            "Thử nghiệm " +
              name.vi +
              ". Râu xuyên " +
              (spring ? "đáy" : "đỉnh") +
              " rồi giá đóng trong biên.",
            "Experimental " +
              name.en +
              ". A wick swept the " +
              (spring ? "low" : "high") +
              " before a close back inside the range.",
          );
      x.marker(x.i, upthrust ? x.bar.high : x.bar.low, name, upthrust ? red : green, text);
      x.indicate(
        sos ? "wyckoff.sos" : spring ? "wyckoff.spring" : "wyckoff.upthrust",
        side,
        name,
        text,
        0.63,
        upthrust ? high : low,
        { low, high },
      );
    } else if (x.close >= low && x.close <= high && x.pivots.some((s) => s.confirmed === x.i))
      x.event("wyckoff.range", detail, undefined, { low, high });
  },
);
