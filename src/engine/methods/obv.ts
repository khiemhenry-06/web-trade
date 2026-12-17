import { L, method, num, last, cyan, dir, fmt } from "../core/utils";
import { addDivergence, divergenceSettings } from "../core/momentum";
export const obv = method(
  "obv",
  "F",
  L("Khối lượng cân bằng OBV", "On-balance volume"),
  "intermediate",
  [num("period", "Nến so sánh", "Lookback", 10, 2, 100), ...divergenceSettings],
  (x) => {
    let total = 0;
    const values = x.candles.map((b, i) => {
      if (i) total += Math.sign(b.close - x.candles[i - 1].close) * b.volume;
      return total;
    });
    const change = last(values) - last(values, x.val("period"));
    x.series(
      values,
      "OBV",
      cyan,
      L(
        "Cộng khối lượng khi giá tăng, trừ khi giảm.",
        "Adds volume on gains and subtracts it on declines.",
      ),
      "OBV",
    );
    if (addDivergence(x, "obv", "OBV", values) || !change || x.values.mode === "divergence") return;
    const prior = last(values, 1) - last(values, x.val("period") + 1);
    const text = L(
      "OBV thay đổi " + fmt(change, 0) + " trong " + x.val("period") + " nến.",
      "OBV changed by " + fmt(change, 0) + " over " + x.val("period") + " bars.",
    );
    if (change * prior <= 0) x.event("obv.trend", text, dir(change), { value: last(values) });
    x.signal(dir(change), 0.58, L("OBV"), text);
  },
);
