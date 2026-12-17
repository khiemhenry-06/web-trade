import { L, method, num, green, red, gray, fmt } from "../core/utils";
import { distance, touches } from "../core/zones";
export const supportResistance = method(
  "supportResistance",
  "A",
  L("Hỗ trợ & kháng cự", "Support & resistance"),
  "basic",
  [
    num("width", "Độ rộng × ATR", "Width × ATR", 0.5, 0.1, 3, 0.05),
    num("zones", "Số vùng mỗi bên", "Zones per side", 2, 1, 8),
    num("minTouches", "Số lần chạm tối thiểu", "Minimum touches", 1, 1, 6),
    num("round", "Mốc tròn (0 = tự động)", "Round step (0 = auto)", 0, 0, 10000, 0.0001),
  ],
  (x) => {
    const zones = x.zones;
    for (const role of ["support", "resistance"] as const) {
      const buy = role === "support",
        side = buy ? "BUY" : "SELL";
      const name = buy ? L("Hỗ trợ", "Support") : L("Kháng cự", "Resistance");
      const count = x.val("zones");
      const list = zones.filter(
        (z) => z.role === role && (z.touches >= x.val("minTouches") || z.flip !== undefined),
      );
      const priority = (z: (typeof list)[number]) => distance(x.close, z) / x.a - z.score * 1.5;
      list.sort((a, b) => priority(a) - priority(b));
      let shown = 0,
        called = false,
        alerted = false;
      for (const z of list) {
        const { low, high, touches: n, score } = z;
        const range = fmt(low) + "–" + fmt(high);
        const detail = L(
          name.vi +
            " " +
            range +
            " đã có " +
            n +
            " lần phản ứng. Điểm vùng " +
            Math.round(score * 100) +
            "/100 dựa trên số lần chạm, lực bật, độ mới và khung nến.",
          name.en +
            " " +
            range +
            " has " +
            n +
            " confirmed reactions. Score " +
            Math.round(score * 100) +
            "/100 reflects touches, rebound, freshness and timeframe.",
        );
        const extra = { low, high, touches: n, score };
        if (z.broken === x.i) {
          const text = L(
            "Giá đóng vượt " +
              name.vi.toLowerCase() +
              " " +
              range +
              " hơn 0,25 ATR. Chờ kiểm tra lại vùng.",
            "The close cleared " +
              name.en.toLowerCase() +
              " " +
              range +
              " by more than 0.25 ATR. Watch for a retest.",
          );
          x.event("zone.break", text, buy ? "SELL" : "BUY", extra);
          continue;
        }
        if (z.flip === x.i)
          x.event(
            "zone.flip",
            L(
              "Giá thử lại " +
                range +
                " và đóng ở phía mới. Đây là " +
                name.vi.toLowerCase() +
                " sau đổi vai.",
              range +
                " was retested and held on the new side. It now acts as " +
                name.en.toLowerCase() +
                ".",
            ),
            side,
            extra,
          );
        if (shown++ >= count) continue;
        const label = L(name.vi + " · " + n + "×", name.en + " · " + n + "×");
        x.zone(z.start, low, high, label, buy ? green : red, detail, { role, strength: score });
        const hit = touches(x.bar, z);
        if (distance(x.close, z) <= 0.5 * x.a || hit) {
          x.watch(side, low, high, label, detail, n);
          if (
            !alerted &&
            (z.start === x.i || (hit ? !touches(x.prev, z) : distance(x.prev.close, z) > 0.5 * x.a))
          ) {
            x.event(hit ? "zone.touch" : "zone.approach." + role, detail, side, extra);
            alerted = true;
          }
        }
        if (
          !called &&
          hit &&
          z.start < x.i &&
          (buy ? x.close >= low && x.close > x.bar.open : x.close <= high && x.close < x.bar.open)
        ) {
          x.signal(
            side,
            0.45 + 0.55 * score,
            label,
            detail,
            buy ? Math.min(low, x.bar.low) : Math.max(high, x.bar.high),
          );
          called = true;
        }
      }
    }
    const step =
      x.val("round") ||
      (/XAU|PAXG/i.test(x.ctx.symbol) ? 50 : Math.pow(10, Math.floor(Math.log10(x.a * 8))));
    const rounded = Math.round(x.close / step) * step;
    x.line(
      x.i - 60,
      rounded,
      L("Mốc " + fmt(rounded), "Round " + fmt(rounded)),
      gray,
      L(
        "Mức giá tròn gần nhất, chỉ dùng để tham khảo.",
        "Nearest round-number reference, without a directional signal.",
      ),
    );
  },
);
export { buildZones, zoneScore } from "../core/zones";
