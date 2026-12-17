import { L, method, num, select, gold, fmt, sideColor } from "../core/utils";
import { swings } from "../core/swing";
export const liquidity = method(
  "liquidity",
  "C",
  L("Thanh khoản & quét giá", "Liquidity & sweeps"),
  "advanced",
  [
    select("mode", "Kiểu", "Mode", ["all", "sweep"]),
    num("tolerance", "Dung sai × ATR", "Tolerance × ATR", 0.2, 0.02, 1, 0.02),
    num("bars", "Hiệu lực (nến)", "Valid bars", 3, 1, 60),
  ],
  (x) => {
    const raw = x.pivots,
      inside = swings(x.candles, 1, 1);
    for (const hi of [true, false]) {
      const kind = hi ? "high" : "low",
        side = hi ? "SELL" : "BUY",
        d = hi ? 1 : -1;
      const points = raw.filter((s) => s.kind === kind).slice(-12);
      let count = 0;
      for (let j = points.length - 1; j >= 0; j--) {
        const b = points[j];
        const equal = points
          .slice(0, j)
          .reverse()
          .find((a) => Math.abs(a.price - b.price) <= x.val("tolerance") * x.a);
        const level = equal ? d * Math.max(d * b.price, d * equal.price) : b.price;
        const label = L(hi ? "EQH" : "EQL");
        const reason = L(
          "Hai " +
            (hi ? "đỉnh" : "đáy") +
            " gần bằng nhau quanh " +
            fmt(level) +
            ". Đây là vùng theo dõi quét thanh khoản.",
          "Nearly equal " +
            (hi ? "highs" : "lows") +
            " near " +
            fmt(level) +
            " define a possible sweep area.",
        );
        let swept = -1,
          invalid = false;
        for (let k = b.confirmed + 1; k <= x.i; k++) {
          const c = x.candles[k];
          if (d * (c.close - level) > 0) {
            invalid = true;
            break;
          }
          if (d * (c[kind] - level) > 0 && d * (c.close - level) < 0) swept = k;
        }
        if (invalid) continue;
        if (equal && count++ < 2) {
          x.line(equal.index, level, label, gold, reason);
          if (b.confirmed === x.i) x.event("liquidity.equal", reason, side, { level });
          if (Math.abs(level - x.close) < x.a * 0.5)
            x.watch(side, level - x.a * 0.1, level + x.a * 0.1, label, reason);
        }
        if (swept >= 0 && x.i - swept < x.val("bars") && !x.r.signals.some((s) => s.side === side)) {
          const text = L(
            "Giá vượt " +
              fmt(level) +
              " bằng râu nhưng đóng trở lại bên trong. Đây là cú quét, chưa phải phá bằng giá đóng.",
            "Price wicked past " +
              fmt(level) +
              " but closed back inside. This is a sweep without a closing break.",
          );
          x.line(b.index, level, L("Quét", "Sweep"), gold, text, true, swept);
          x.marker(swept, x.candles[swept][kind], L("Quét", "Sweep"), sideColor(side), text);
          if (swept === x.i) x.event("liquidity.sweep", text, side, { level });
          x.signal(
            side,
            equal ? 0.92 : 0.74,
            L("Quét thanh khoản", "Liquidity sweep"),
            text,
            x.candles[swept][kind],
          );
        }
      }
      const outer = points[points.length - 1];
      if (!outer) continue;
      const inner = inside
        .filter((t) => t.index > outer.index && t.kind === kind && d * (t.price - outer.price) < 0)
        .pop();
      if (inner && d * (x.close - outer.price) < 0 && d * (x.close - inner.price) > 0) {
        const detail = L(
          "Giá vượt điểm xoay nhỏ trước cụm thanh khoản lớn. Đây là dấu hiệu dụ giá tiềm năng.",
          "Price crossed a minor pivot before the external liquidity pool. This is possible inducement.",
        );
        x.line(inner.index, inner.price, L("IDM"), gold, detail);
        if (d * (x.prev.close - inner.price) <= 0)
          x.event("liquidity.inducement", detail, side, { level: inner.price });
      }
    }
  },
);
