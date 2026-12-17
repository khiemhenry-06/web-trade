import { L, method, num, blue, orange, gray } from "../core/utils";
import { touches, distance } from "../core/zones";
import { breaks } from "./smcStructure";
export const orderBlock = method(
  "orderBlock",
  "C",
  L("Khối lệnh & Breaker", "Order & breaker blocks"),
  "advanced",
  [
    num("search", "Tìm nến gốc", "Origin lookback", 12, 2, 40),
    num("bars", "Hiệu lực (nến)", "Valid bars", 5, 1, 60),
  ],
  (x) => {
    const c = x.candles;
    for (const b of breaks(c, x.pivots).slice(-6).reverse()) {
      const buy = b.side === "BUY";
      let j = b.index - 1;
      while (j >= 0 && (buy ? c[j].close >= c[j].open : c[j].close <= c[j].open)) j--;
      if (j < 0 || b.index - j > x.val("search")) continue;
      const { low, high } = c[j];
      if (buy ? c[b.index].close <= high : c[b.index].close >= low) continue;
      let test = -1,
        broken = -1,
        breaker = -1,
        dead = false;
      for (let k = b.index + 1; k <= x.i; k++) {
        if (broken >= 0) {
          if (buy ? c[k].close > high : c[k].close < low) {
            dead = true;
            break;
          }
          if (touches(c[k], c[j]) && (buy ? c[k].close < low : c[k].close > high)) breaker = k;
        } else if (buy ? c[k].close < low : c[k].close > high) broken = k;
        else if (touches(c[k], c[j])) test = k;
      }
      if (dead) continue;
      const status =
        broken >= 0 ? L("đã phá", "broken") : test >= 0 ? L("đã chạm", "tested") : L("mới", "fresh");
      const label = L("OB · " + status.vi, "OB · " + status.en);
      const detail = L(
        "Nến ngược hướng cuối trước khi phá " + b.type + ". Khối lệnh " + status.vi + ".",
        "Last opposite candle before " + b.type + ". The order block is " + status.en + ".",
      );
      x.zone(
        j,
        low,
        high,
        label,
        broken >= 0 ? gray : buy ? blue : orange,
        detail,
        {},
        broken >= 0 ? broken : x.i,
      );
      if (b.index === x.i) x.event("ob.new", detail, b.side, { low, high });
      if (test === x.i && broken < 0 && !touches(x.prev, c[j]))
        x.event("ob.touch", detail, b.side, { low, high });
      if (broken === x.i) x.event("ob.break", detail, buy ? "SELL" : "BUY", { low, high });
      const side = broken < 0 ? b.side : buy ? "SELL" : "BUY";
      const heading = broken < 0 ? label : L("Breaker Block");
      const why =
        broken < 0
          ? detail
          : L(
              "Khối lệnh bị xuyên thủng. Lần thử lại từ bên kia có thể xác nhận đổi vai.",
              "The broken block can change role after a retest from its opposite side.",
            );
      if (broken >= 0) {
        x.zone(broken, low, high, heading, breaker >= 0 ? (buy ? orange : blue) : gray, why);
        if (breaker === x.i) x.event("ob.breaker", why, side, { low, high });
      }
      if (distance(x.close, c[j]) < 0.5 * x.a) x.watch(side, low, high, heading, why);
      const mark = broken < 0 ? Math.max(test, b.index) : breaker;
      if (mark >= 0 && x.i - mark < x.val("bars") && !x.r.signals.some((s) => s.side === side))
        x.signal(side, mark === test ? 0.8 : 0.7, heading, why, side === "BUY" ? low : high);
    }
  },
);
