import { L, method, num, gold, purple, last, dir, fmt, type Analysis } from "../core/utils";
import { cross } from "../core/math";
import type { Candle } from "../core/types";
export function vwapValues(c: Candle[], start = 0, reset = true) {
  let qty = 0,
    total = 0;
  return c.map((b, i) => {
    if (i < start) return NaN;
    if (reset && i && Math.floor(b.time / 86400) !== Math.floor(c[i - 1].time / 86400)) qty = total = 0;
    qty += b.volume;
    total += (b.volume * (b.high + b.low + b.close)) / 3;
    return qty > 0 ? total / qty : NaN;
  });
}
export function applyVwap(x: Analysis, anchor?: number) {
  const values = vwapValues(x.candles, anchor, anchor === undefined);
  if ((anchor !== undefined && anchor < 0) || !Number.isFinite(last(values))) return;
  const label = anchor !== undefined ? "Anchored VWAP" : "VWAP";
  const text = L(
    "Giá bình quân theo khối lượng từ " +
      (anchor === undefined ? "đầu ngày UTC" : new Date(x.candles[anchor].time * 1000).toISOString()) +
      " là " +
      fmt(last(values)) +
      ".",
    "Volume-weighted price since " +
      (anchor === undefined ? "UTC midnight" : new Date(x.candles[anchor].time * 1000).toISOString()) +
      " is " +
      fmt(last(values)) +
      ".",
  );
  x.series(values, label, anchor === undefined ? gold : purple, text);
  const d = cross(x.closes, values);
  if (d) x.indicate("vwap.cross", dir(d), L(label), text, 0.7, last(values));
}
export const vwap = method(
  "vwap",
  "F",
  L("VWAP theo ngày", "Daily VWAP"),
  "intermediate",
  [num("startHour", "Giờ bắt đầu UTC", "UTC start hour", 0, 0, 23)],
  (x) => {
    const hours = x.val("startHour");
    if (!hours) {
      applyVwap(x);
      return;
    }
    const start = x.candles.findIndex(
      (c) =>
        Math.floor((c.time - hours * 3600) / 86400) === Math.floor((x.bar.time - hours * 3600) / 86400),
    );
    applyVwap(x, start);
  },
);
