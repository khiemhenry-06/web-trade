import { L, method, num, gray, green, red } from "../core/utils";
export const trendline = method(
  "trendline",
  "A",
  L("Đường xu hướng & kênh", "Trendline & channel"),
  "intermediate",
  [num("tolerance", "Dung sai × ATR", "Tolerance × ATR", 0.35, 0.05, 2, 0.05)],
  (x) => {
    const gap = x.val("tolerance") * x.a;
    for (const rising of [true, false]) {
      const p = x.pivots.filter((s) => s.kind === (rising ? "low" : "high")).slice(-12);
      let best: { from: number; last: number; hits: number; line: (k: number) => number } | undefined;
      for (let j = p.length - 1; j >= 2; j--)
        for (let i = 0; i < j - 1; i++) {
          const a = p[i],
            b = p[j],
            slope = (b.price - a.price) / (b.index - a.index);
          if (rising ? slope <= 0 : slope >= 0) continue;
          const line = (k: number) => a.price + (k - a.index) * slope;
          let hits = 0,
            valid = true;
          for (let k = i; k <= j; k++) {
            const d = (p[k].price - line(p[k].index)) * (rising ? 1 : -1);
            if (d < -gap) {
              valid = false;
              break;
            }
            if (d <= gap) hits++;
          }
          if (valid && hits >= 3 && (!best || hits > best.hits))
            best = { from: a.index, last: b.confirmed, hits, line };
        }
      if (!best) continue;
      const { line, from, hits } = best,
        d = rising ? 1 : -1,
        side = rising ? "BUY" : "SELL";
      let offset = 0,
        broken = -1;
      for (let j = from; j <= x.i; j++) {
        const c = x.candles[j];
        if (j >= best.last && d * (c.close - line(j)) < -gap) {
          broken = j;
          break;
        }
        offset = Math.max(offset, d * ((rising ? c.high : c.low) - line(j)));
      }
      if (broken >= 0 && x.i - broken > 15) continue;
      const y = line(x.i),
        label = L(rising ? "Kênh tăng" : "Kênh giảm", rising ? "Rising channel" : "Falling channel");
      const text = L(
        "Đường nối " + hits + " điểm xoay. Biên còn lại song song và đi qua cực trị đối diện.",
        hits +
          " swing contacts define this line. The parallel edge passes through the opposite extreme.",
      );
      x.line(from, line(from), label, gray, text, false, x.i, y);
      x.line(from, line(from) + d * offset, label, gray, text, true, x.i, y + d * offset);
      const near = x.bar.low <= y + gap && x.bar.high >= y - gap;
      if (broken >= 0) {
        const opposite = rising ? "SELL" : "BUY";
        if (broken === x.i)
          x.indicate(
            "trend.break",
            opposite,
            label,
            L(
              "Giá đóng ngoài kênh " + hits + " điểm chạm.",
              "Close outside the channel built on " + hits + " touches.",
            ),
            0.72,
            y,
          );
        else if (near && d * (x.close - y) < 0)
          x.indicate(
            "trend.retest",
            opposite,
            label,
            L(
              "Giá kiểm tra lại đường xu hướng đã phá từ phía bên kia.",
              "Price retested the broken trendline from its opposite side.",
            ),
            0.83,
            y,
          );
      } else if (near && d * (x.close - y) > 0) {
        x.marker(x.i, y, label, rising ? green : red, text);
        x.indicate("trend.hold", side, label, text, 0.7, y);
      }
    }
  },
);
