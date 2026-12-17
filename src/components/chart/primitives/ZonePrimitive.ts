import type { Drawing } from "@/engine/core/types";
import type { Plot, Tip } from "./Plot";

type Motion = { start: number; touched?: number };

/** All zones share a redraw clock. Animate only new regions or a first touch. */
export class ZonePrimitive {
  private motion = new Map<string, Motion>();
  private key(d: Drawing) {
    return [d.type, d.color, d.points[0].time, d.points[0].price].join("_");
  }
  update(drawings: Drawing[], now: number) {
    const active = new Map<string, Motion>();
    for (const d of drawings) {
      if (d.type === "zone" && d.points.length >= 2) {
        const key = this.key(d);
        active.set(key, this.motion.get(key) ?? { start: now });
      }
    }
    this.motion = active;
  }
  draw(p: Plot, d: Drawing, info: Tip, now: number, animate: boolean) {
    const first = d.points[0];
    const second = d.points[1];
    if (!second) return false;
    const left = p.x(first.time);
    const latest = p.props.candles.at(-1)!;
    const right = second.time === latest.time && d.type !== "session" ? p.width : p.x(second.time);
    if (right < 0 || left > p.width) return false;
    const session = d.type === "session";
    const lo = Math.min(first.price, second.price);
    const hi = Math.max(first.price, second.price);
    const y0 = session ? 0 : p.y(hi);
    const y1 = session ? p.height : Math.max(y0 + 1, p.y(lo));
    if (y1 < 0 || y0 > p.height) return false;
    const m = this.motion.get(this.key(d));
    const touch = latest.low <= hi && latest.high >= lo && second.time >= latest.time;
    if (m) m.touched = touch ? (m.touched ?? now) : undefined;
    const fade = animate && m ? Math.min(1, 0.3 + (now - m.start) / 300) : 1;
    const dt = animate && m?.touched !== undefined ? now - m.touched : Infinity;
    const pulse = dt < 1500 ? Math.sin((dt / 750) * Math.PI) ** 2 : 0;
    const opacity = session ? 0.065 : 0.15 + 0.16 * pulse + 0.05 * ((d.strength ?? 0.5) - 0.5);
    p.area(left, y0, right, y1, info, opacity * fade);
    if (!session) {
      for (const y of [y0, y1]) {
        p.stroke(
          { x: left, y },
          { x: right, y },
          info,
          !!d.dashed,
          d.width || 1,
          (0.52 + 0.38 * pulse) * fade,
        );
      }
      const anchor = Math.min(right, p.width) - 5;
      if (!p.tag(anchor, (y0 + y1) / 2, info, { align: "right" })) {
        p.tag(Math.max(left + 4, 5), (y0 + y1) / 2, info);
      }
    } else {
      p.tag((left + right) / 2, p.height - 15, info, { align: "center", compact: true });
    }
    return fade < 1 || dt < 1500;
  }
}
