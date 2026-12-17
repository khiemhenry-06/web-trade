import { L, method, select, blue, gold, purple, fmt, last } from "../core/utils";
// Fixed UTC session windows. Silver Bullet uses New York local time (US DST
// since 2007) so that the three one-hour study windows follow the clock.
export function nyHour(time: number) {
  const year = new Date(time * 1000).getUTCFullYear();
  const sunday = (month: number) => 1 + ((7 - new Date(Date.UTC(year, month, 1)).getUTCDay()) % 7);
  const dst =
    time >= Date.UTC(year, 2, sunday(2) + 7, 7) / 1000 &&
    time < Date.UTC(year, 10, sunday(10), 6) / 1000;
  return (Math.floor(time / 3600) + 24 - (dst ? 4 : 5)) % 24;
}
export const killZones = method(
  "killZones",
  "C",
  L("Phiên & Kill Zones", "Sessions & kill zones"),
  "advanced",
  [select("mode", "Khung giờ", "Window", ["Sessions", "Silver Bullet"])],
  (x) => {
    if (x.ctx.timeframe === "D1") return;
    const c = x.candles,
      mode = x.values.mode === "Silver Bullet";
    const hour = (i: number) => Math.floor((c[i].time % 86400) / 3600);
    const session = (j: number) => {
      const h = hour(j);
      return h < 7 ? 0 : h < 12 ? 1 : h < 21 ? 2 : -1;
    };
    const names = [L("Châu Á", "Asia"), L("London"), L("New York")];
    const colors = [purple, blue, gold];
    const desc = L(
      "Các phiên minh họa cố định theo UTC. Á 00–07, London 07–12, New York 12–21.",
      "Illustrative UTC windows. Asia 00–07, London 07–12, New York 12–21.",
    );
    if (!x.ctx.fast) {
      let start = 0;
      for (let i = 1; i <= c.length; i++) {
        const sid = session(start);
        if (i === c.length || session(i) !== sid || c[i].time - c[i - 1].time > 14400) {
          if (sid >= 0)
            x.draw(
              "session",
              [
                { time: c[start].time, price: c[start].low },
                { time: c[Math.min(i, x.i)].time, price: c[i - 1].high },
              ],
              names[sid],
              colors[sid],
              desc,
            );
          start = i;
        }
      }
    }
    const sid = session(x.i),
      day = Math.floor(x.bar.time / 86400);
    if (sid >= 0 && (!x.i || session(x.i - 1) !== sid))
      x.event(
        "session.open",
        L(
          "Bắt đầu phiên " + names[sid].vi + ". " + desc.vi,
          "Start of " + names[sid].en + ". " + desc.en,
        ),
        undefined,
        { session: names[sid].en },
      );
    if (mode && [3, 10, 14].includes(nyHour(x.bar.time))) {
      const why = L(
        "Khung Silver Bullet lúc " +
          nyHour(x.bar.time) +
          " giờ New York. Đây chỉ là điều kiện thời gian.",
        "Silver Bullet window at " +
          nyHour(x.bar.time) +
          ":00 New York time. This is a time condition only.",
      );
      for (const side of ["BUY", "SELL"] as const) x.signal(side, 0.5, L("Silver Bullet"), why);
    }
    let from = x.i;
    while (from > 0 && Math.floor(c[from - 1].time / 86400) === day) from--;
    const asia = c.slice(from).filter((b) => b.time % 86400 < 7 * 3600);
    if (asia.length < 2) return;
    const high = Math.max(...asia.map((b) => b.high)),
      low = Math.min(...asia.map((b) => b.low));
    const range = L(
      "Biên châu Á " + fmt(low) + "–" + fmt(high) + ".",
      "Asian range " + fmt(low) + "–" + fmt(high) + ".",
    );
    x.line(from, high, L("Đỉnh Á", "Asia high"), purple, range);
    x.line(from, low, L("Đáy Á", "Asia low"), purple, range);
    if (sid === 0) return;
    if (last(asia) === x.prev) x.event("session.range", range, undefined, { low, high });
    const up = x.close > high && x.prev.close <= high,
      down = x.close < low && x.prev.close >= low;
    const after = c.slice(from + asia.length, x.i);
    const amd = (up && after.some((b) => b.low < low)) || (down && after.some((b) => b.high > high));
    if ((up || down) && (sid === 1 || amd)) {
      const side = up ? "BUY" : "SELL";
      const detail = amd
        ? L(
            "AMD thử nghiệm. Sau vùng tích lũy châu Á, giá quét một đầu rồi thoát đầu còn lại.",
            "Experimental AMD. After Asian consolidation price swept one edge and exited the other.",
          )
        : L(
            "Nến London đóng ngoài biên châu Á. " + range.vi,
            "A London candle closed outside Asia. " + range.en,
          );
      x.event(amd ? "session.amd" : "session.break", detail, side, { low, high });
      if (!mode)
        x.signal(side, amd ? 0.8 : 0.7, L(amd ? "AMD" : "London breakout"), detail, up ? low : high);
    }
  },
);
