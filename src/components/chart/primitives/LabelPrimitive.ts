import type { Drawing, Point } from "@/engine/core/types";
import { bound, type Plot, type Tip, type XY } from "./Plot";

export function engineShape(p: Plot, d: Drawing, info: Tip) {
  const { points, type, values } = d;
  const initial = points[0];
  const last = points.at(-1)!;
  if (type === "profile" && values) {
    points.forEach((q, i) => {
      const y = p.y(q.price);
      if (y < 0 || y > p.height) return;
      const adjacent = points[i + 1] || points[i - 1] || q;
      const h = Math.max(1, Math.abs(p.y(adjacent.price) - y) * 0.85);
      const w = p.width * 0.2 * bound(values[i], 0, 1);
      if (w > 0) p.area(p.width - w, y - h / 2, p.width, y + h / 2, info, 0.3);
    });
    return;
  }
  if (p.x(initial.time) > p.width || p.x(last.time) < 0) return;
  if (type === "cloud" && values) {
    const c = p.ctx;
    const top = points.map((q) => p.project(q));
    const base = values.map((y) => p.y(y));
    for (let i = 1; i < Math.min(top.length, base.length); i++) {
      const a = top[i - 1],
        b = top[i];
      if (b.x < 0 || a.x > p.width) continue;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.lineTo(b.x, base[i]);
      c.lineTo(a.x, base[i - 1]);
      c.closePath();
      c.fillStyle = (a.y <= base[i - 1] ? "#16C784" : "#EA3943") + "30";
      c.fill();
      p.hit(
        info,
        a.x,
        Math.min(a.y, base[i - 1], b.y, base[i]),
        b.x,
        Math.max(a.y, base[i - 1], b.y, base[i]),
      );
    }
    return;
  }
  const a = p.project(initial);
  if (type === "marker" || type === "label") {
    const upper = markerAbove(p, initial);
    const dir = upper ? -1 : 1;
    const y = a.y + dir * 15;
    p.dot(a.x, a.y, p.fg(d.color), 2.3);
    p.hit(info, a.x, a.y, a.x, a.y, 6);
    if (p.tag(a.x, y, info, { align: "center", compact: info.title.length <= 5 })) {
      p.stroke(a, { x: a.x, y: a.y + dir * 6 }, info, false, 1, 0.8);
    }
    return;
  }
  if (type === "fib" && points.length >= 2) {
    fib(p, initial, last, info, d.levels);
    return;
  }
  if (type === "series") {
    // Price overlays are painted in one path instead of many native series.
    const c = p.ctx;
    c.save();
    c.beginPath();
    c.strokeStyle = p.fg(d.color);
    c.lineWidth = d.width || 1.45;
    if (d.dashed) c.setLineDash([5, 4]);
    let previous: XY | undefined;
    for (const point of points) {
      const v = p.project(point);
      if (previous && v.x >= 0) {
        if (previous.x > p.width) break;
        if (previous.x < 0) c.moveTo(previous.x, previous.y);
        c.lineTo(v.x, v.y);
      } else c.moveTo(v.x, v.y);
      previous = v;
    }
    c.stroke();
    c.restore();
    if (previous && previous.x <= p.width) {
      p.tag(previous.x + 6, previous.y, info, { compact: true });
    }
    // A single hit record avoids allocating a closure for every EMA sample.
    p.hit(info, a.x, 0, p.x(last.time), p.height, 3, (x, y) => {
      let lo = 0,
        hi = points.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (p.x(points[mid].time) < x) lo = mid + 1;
        else hi = mid;
      }
      const right = p.project(points[lo]),
        left = p.project(points[Math.max(0, lo - 1)]);
      const t = bound((x - left.x) / (right.x - left.x || 1), 0, 1);
      return Math.abs(y - (left.y + t * (right.y - left.y))) <= 5;
    });
    return;
  }
  let from = a;
  for (const point of points.slice(1)) {
    const next = p.project(point);
    p.stroke(from, next, info, d.dashed, d.width || (type === "polyline" ? 1.7 : 1.1));
    from = next;
  }
  if (type === "line" && from.y === a.y && last.time === p.props.candles.at(-1)?.time) {
    p.stroke(from, { x: p.width, y: a.y }, info, d.dashed, d.width || 1);
  }
  p.tag(Math.min(from.x + 4, p.width - 6), from.y - 8, info, { align: "right", compact: true });
}

function markerAbove(p: Plot, point: Point) {
  const bars = p.props.candles;
  let lo = 0,
    hi = bars.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid].time < point.time) lo = mid + 1;
    else hi = mid;
  }
  return point.price >= (bars[lo].high + bars[lo].low) / 2;
}

export function fib(
  p: Plot,
  start: Point,
  end: Point,
  info: Tip,
  levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618],
) {
  const a = p.project(start),
    b = p.project(end);
  p.stroke(a, b, info, true, 1, 0.75);
  const left = Math.min(a.x, b.x);
  for (const ratio of levels) {
    const price = end.price + (start.price - end.price) * ratio;
    const y = p.y(price);
    const label =
      ratio.toFixed(3).replace(/0+$/, "").replace(/\.$/, "") + " · " + price.toFixed(p.digits);
    const level = { ...info, title: label };
    p.stroke({ x: left, y }, { x: p.width, y }, level, false, 1, 0.72);
    p.tag(p.width - 5, y, level, { align: "right", compact: true });
  }
}

export function commentBubble(p: Plot, q: Point & { text: string }) {
  const { x, y } = p.project(q);
  if (x < 0 || x > p.width || y < 0 || y > p.height) return;
  const c = p.ctx;
  const w = Math.min(224, p.width - 12);
  if (w < 50) return;
  c.font = '500 11px "Inter Variable", sans-serif';
  const lines: string[] = [];
  let line = "";
  for (const word of q.text.split(/\s+/g)) {
    const next = line ? line + " " + word : word;
    if (line && c.measureText(next).width > w - 22) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > 3) {
    lines.length = 3;
    lines[2] = lines[2].replace(/\s+\S+$/, "") + "…";
  }
  const h = lines.length * 15 + 17;
  const left = bound(x - w - 22, 5, p.width - w - 5);
  const top = bound(y - h - 24 >= 38 ? y - h - 24 : y + 24, 4, p.height - h - 4);
  const info = { title: p.vi ? "Giải thích" : "Commentary", detail: q.text, color: "#9D84FF" };
  p.stroke({ x, y }, { x: bound(x, left + 10, left + w - 10), y: top + h / 2 }, info, true, 1.2);
  p.dot(x, y, info.color, 3.5);
  c.save();
  c.beginPath();
  c.roundRect(left, top, w, h, 9);
  c.fillStyle = p.props.light ? "#FFFFFFF5" : "#161A2CF8";
  c.fill();
  c.strokeStyle = "#987CFFB3";
  c.stroke();
  c.fillStyle = p.props.light ? "#382578" : "#E1DCFF";
  c.textAlign = "left";
  c.textBaseline = "middle";
  lines.forEach((s, i) => c.fillText(s, left + 10, top + 16 + i * 15, w - 20));
  c.restore();
  p.hit(info, left, top, left + w, top + h);
}
