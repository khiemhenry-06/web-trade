import { L, method, num, red, green, gray, fmt } from "../core/utils";
import { distance, touches } from "../core/zones";
import { atrSeries } from "../core/atr";
export const supplyDemand = method(
  "supplyDemand",
  "D",
  L("Vùng cung & cầu", "Supply & demand"),
  "intermediate",
  [
    num("base", "Nến nền tối đa", "Maximum base bars", 5, 1, 10),
    num("impulse", "Lực thoát × ATR", "Departure × ATR", 1, 0.3, 3, 0.1),
  ],
  (x) => {
    const c = x.candles,
      v = atrSeries(c);
    let count = 0;
    for (let i = x.i; i > 15 && i >= x.i - 160; i--) {
      const out = c[i].close - c[i].open,
        a = v[i - 1];
      if (!(a > 0) || Math.abs(out) < a * x.val("impulse")) continue;
      let j = i - 1,
        low = Infinity,
        high = -Infinity;
      while (
        j > 0 &&
        i - j <= x.val("base") &&
        Math.abs(c[j].close - c[j].open) < a * 0.48 &&
        c[j].high - c[j].low < 1.3 * a
      ) {
        low = Math.min(low, c[j].low);
        high = Math.max(high, c[j].high);
        j--;
      }
      const n = i - j - 1,
        enter = c[j].close - c[j].open,
        buy = out > 0,
        side = buy ? "BUY" : "SELL";
      if (!n || Math.abs(enter) < 0.45 * a || (buy ? c[i].close <= high : c[i].close >= low)) continue;
      const code = (enter > 0 ? "R" : "D") + "B" + (buy ? "R" : "D");
      let broken = -1,
        test = -1;
      for (let k = i + 1; k <= x.i; k++) {
        if (buy ? c[k].close < low : c[k].close > high) {
          broken = k;
          break;
        }
        if (test < 0 && touches(c[k], { low, high })) test = k;
      }
      if (broken >= 0 && broken < x.i) continue;
      const status =
        broken >= 0 ? L("đã phá", "broken") : test >= 0 ? L("đã thử", "tested") : L("mới", "fresh");
      const label = L(code + " · " + status.vi, code + " · " + status.en);
      const power = Math.abs(out) / a;
      const detail = L(
        code +
          " có " +
          n +
          " nến nền, lực thoát " +
          fmt(power, 2) +
          " ATR. Vùng " +
          (buy ? "cầu " : "cung ") +
          status.vi +
          ".",
        code +
          " has " +
          n +
          " base bars and a " +
          fmt(power, 2) +
          " ATR departure. The " +
          (buy ? "demand" : "supply") +
          " zone is " +
          status.en +
          ".",
      );
      const strength = Math.min(1, 0.5 + power * 0.2 - n * 0.03 + (test < 0 ? 0.15 : 0));
      if (count++ < 6)
        x.zone(j + 1, low, high, label, broken >= 0 ? gray : buy ? green : red, detail, { strength });
      if (i === x.i || broken === x.i || test === x.i)
        x.event(
          i === x.i ? "supply.fresh" : broken === x.i ? "supply.break" : "supply.test",
          detail,
          side,
          { code, power, base: n, low, high },
        );
      if (broken >= 0) continue;
      if (distance(x.close, { low, high }) < x.a * 0.5) x.watch(side, low, high, label, detail);
      if (test === x.i && (buy ? x.close >= low : x.close <= high))
        x.signal(side, strength, label, detail, buy ? low : high);
    }
  },
);
