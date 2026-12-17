import { L, method, num, select, green, red, gold, fmt, last } from "../core/utils";
import { ema } from "../core/math";
import { bollingerValues } from "./bollinger";
export const strategies = method(
  "strategies",
  "G",
  L("Chiến lược · thử nghiệm", "Strategies · experimental"),
  "intermediate",
  [
    select("strategy", "Quy tắc", "Rule", [
      "breakoutRetest",
      "orb",
      "meanReversion",
      "range",
      "pullback",
    ]),
    num("period", "Số nến tham chiếu", "Reference bars", 20, 5, 120),
    num("hour", "Giờ mở UTC", "UTC opening hour", 7, 0, 23),
    num("minutes", "Phút đầu phiên", "Opening minutes", 60, 5, 240, 5),
  ],
  (x) => {
    const mode = x.values.strategy,
      c = x.candles,
      n = x.val("period");
    if (x.n < n + 2) return;
    const range = (i: number, j: number) => {
      let high = -Infinity,
        low = Infinity;
      for (let k = i; k < j; k++) {
        high = Math.max(high, c[k].high);
        low = Math.min(low, c[k].low);
      }
      return { high, low };
    };
    if (mode === "breakoutRetest") {
      for (let j = x.i; j >= Math.max(n, x.i - 15); j--) {
        const { high, low } = range(j - n, j),
          up = c[j].close > high,
          down = c[j].close < low;
        if (!up && !down) continue;
        const level = up ? high : low,
          side = up ? "BUY" : "SELL",
          tol = 0.2 * x.a,
          d = up ? 1 : -1;
        if (c.slice(j + 1, x.i).some((b) => d * (b.close - level) < -tol)) continue;
        const text = L(
          "Thử nghiệm. Giá phá biên " +
            n +
            " nến tại " +
            fmt(level) +
            ". Chờ quay lại và đóng ở phía mới.",
          "Experimental. Price broke a " +
            n +
            "-bar range at " +
            fmt(level) +
            ". Look for a retest closing on the new side.",
        );
        x.line(j - n, level, L("Breakout"), gold, text);
        if (
          j < x.i &&
          x.bar.low <= level + tol &&
          x.bar.high >= level - tol &&
          d * (x.close - level) > 0
        ) {
          const why = L(
            "Giá đã quay lại kiểm tra " +
              fmt(level) +
              " sau " +
              (x.i - j) +
              " nến và giữ được phía mới.",
            "Price retested " + fmt(level) + " after " + (x.i - j) + " bars and held the new side.",
          );
          x.indicate("strategy.retest", side, L("Breakout + Retest"), why, 0.8, level, { level });
          return;
        }
        if (j < x.i) return;
      }
    } else if (mode === "orb") {
      const time = Math.floor(x.bar.time / 86400) * 86400 + x.val("hour") * 3600;
      const end = time + x.val("minutes") * 60;
      const i = c.findIndex((b) => b.time >= time),
        j = c.findIndex((b) => b.time >= end);
      if (i < 0 || j <= i || (i + 1 < c.length && c[i + 1].time - c[i].time > end - time)) return;
      const { high, low } = range(i, j);
      const detail = L(
        "Biên " +
          x.val("minutes") +
          " phút đầu từ " +
          x.val("hour") +
          " giờ UTC. Chỉ xét lần đóng vượt đầu tiên.",
        "The first " +
          x.val("minutes") +
          " minutes after " +
          x.val("hour") +
          ":00 UTC. Only the first closing breakout counts.",
      );
      x.zone(i, low, high, L("ORB"), gold, detail, {}, j);
      if (c.slice(j, x.i).some((b) => b.close > high || b.close < low)) return;
      if (x.close > high || x.close < low)
        x.indicate(
          "strategy.orb",
          x.close > high ? "BUY" : "SELL",
          L("ORB"),
          detail,
          0.75,
          x.close > high ? low : high,
        );
    } else if (mode === "meanReversion") {
      const { upper, lower, mid } = bollingerValues(x.closes, n, 2);
      const detail = L(
        "Giá trở lại trong hai độ lệch chuẩn, theo dõi khả năng hồi về trung bình.",
        "Price returned inside two standard deviations, a possible move toward the mean.",
      );
      x.series(upper, "+2σ", red, detail);
      x.series(lower, "−2σ", green, detail);
      x.series(mid, "SMA", gold, detail);
      const up = x.prev.close < last(lower, 1) && x.close >= last(lower) && x.close < last(mid);
      const down = x.prev.close > last(upper, 1) && x.close <= last(upper) && x.close > last(mid);
      if (up || down)
        x.indicate(
          "strategy.revert",
          up ? "BUY" : "SELL",
          L("Hồi trung bình", "Mean reversion"),
          detail,
          0.7,
          up ? x.prev.low : x.prev.high,
        );
    } else if (mode === "range") {
      const { high, low } = range(x.i - n, x.i),
        margin = (high - low) * 0.18;
      if (high - low < 2 * x.a || high - low > 7 * x.a) return;
      const detail = L(
        "Kiểm tra phản ứng trong 18% ngoài cùng của biên " + n + " nến.",
        "Watch the outer 18% of the " + n + "-bar range for rejections.",
      );
      x.zone(x.i - n, low, low + margin, L("Đáy biên", "Range floor"), green, detail);
      x.zone(x.i - n, high - margin, high, L("Đỉnh biên", "Range roof"), red, detail);
      const up = x.bar.low <= low + margin && x.close > low + margin && x.close > x.bar.open;
      const down = x.bar.high >= high - margin && x.close < high - margin && x.close < x.bar.open;
      if (up || down)
        x.indicate(
          "strategy.range",
          up ? "BUY" : "SELL",
          L("Đi ngang", "Range"),
          detail,
          0.7,
          up ? low : high,
        );
    } else {
      const fast = ema(x.closes, n),
        slow = ema(x.closes, 2 * n);
      const detail = L(
        "Đợi giá chạm EMA nhanh rồi đóng theo hướng hai đường trung bình.",
        "Watch a pullback to the fast EMA and a close aligned with the averages.",
      );
      x.series(fast, "EMA " + n, gold, detail);
      x.series(slow, "EMA " + 2 * n, red, detail);
      const up =
        last(fast) > last(slow) &&
        x.bar.low <= last(fast) &&
        x.close > last(fast) &&
        x.close > x.bar.open;
      const down =
        last(fast) < last(slow) &&
        x.bar.high >= last(fast) &&
        x.close < last(fast) &&
        x.close < x.bar.open;
      if (up || down)
        x.indicate(
          "strategy.pullback",
          up ? "BUY" : "SELL",
          L("Hồi theo xu hướng", "Trend pullback"),
          detail,
          0.75,
          last(slow),
        );
    }
  },
);
