import type { Plot, Tip, XY } from "../../chart/primitives/Plot";
import { fib } from "../../chart/primitives/LabelPrimitive";
import { labels, type Annotation } from "./model";

export function userShape(p: Plot, mark: Annotation, preview = false) {
  const { tool, anchors, id, text } = mark;
  const [a, b, c] = anchors.map((point) => p.project(point));
  if (!a) return;
  const [vi, en] = labels[tool];
  const value = (v: number) => v.toFixed(p.digits);
  const prices = anchors.map((point) => value(point.price)).join("  →  ");
  const info: Tip = {
    title: text || (p.vi ? vi : en),
    id,
    detail: (p.vi ? "Bản vẽ của bạn · " : "Your drawing · ") + prices,
    color: tool === "fib" ? "#F5C542" : "#9D84FF",
  };
  if (preview)
    anchors.forEach((point) => {
      const { x, y } = p.project(point);
      p.dot(x, y, info.color, 4);
      p.dot(x, y, "#FFFFFF", 1.5);
    });
  if (tool === "text") {
    p.tag(a.x, a.y, info, { force: true });
    return;
  }
  if (tool === "horizontal") {
    p.stroke({ x: 0, y: a.y }, { x: p.width, y: a.y }, info, false, 1.5);
    p.tag(Math.max(0, a.x - 5), a.y, info, { label: value(anchors[0].price), force: true });
    return;
  }
  if (!b) return;
  const stroke = (u: XY, v: XY) => p.stroke(u, v, info, preview, 1.6);
  if (tool === "zone") {
    p.area(a.x, a.y, b.x, b.y, info, 0.15);
    const ab = { x: b.x, y: a.y },
      ba = { x: a.x, y: b.y };
    stroke(a, ab);
    stroke(ab, b);
    stroke(b, ba);
    stroke(ba, a);
    return;
  }
  if (tool === "fib") {
    fib(p, anchors[0], anchors[1], info);
    return;
  }
  if (tool === "short" || tool === "long") {
    const sign = tool === "long" ? 1 : -1;
    const entry = anchors[0].price;
    const risk = Math.abs(anchors[1].price - entry);
    const target = entry + sign * 2 * risk,
      stop = entry - sign * risk;
    info.detail =
      (p.vi ? "Mô phỏng 1:2 · Vào " : "Paper 1:2 · Entry ") +
      value(entry) +
      " · SL " +
      value(stop) +
      " · TP " +
      value(target);
    const levels = [
      { price: target, color: "#16C784", label: "TP " },
      { price: stop, color: "#EA3943", label: "SL " },
    ];
    for (const level of levels) {
      const y = p.y(level.price);
      const part = { ...info, color: level.color };
      p.area(a.x, a.y, b.x, y, part, 0.18);
      p.stroke({ x: a.x, y }, { x: b.x, y }, part, preview, 1.5);
      p.tag((a.x + b.x) / 2, y, part, {
        label: level.label + value(level.price),
        align: "center",
        compact: true,
      });
    }
    stroke(a, { x: b.x, y: a.y });
    p.tag((a.x + b.x) / 2, a.y, info, {
      label: tool === "long" ? "BUY  1:2" : "SELL  1:2",
      align: "center",
      compact: true,
    });
    return;
  }
  stroke(a, b);
  if (tool === "channel" && c) {
    // The third click sets the offset, regardless of where along the channel it falls.
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const scale = ((c.x - a.x) * -dy + (c.y - a.y) * dx) / (dx * dx + dy * dy || 1);
    const offset = (v: XY, k: number) => ({ x: v.x - k * dy * scale, y: v.y + k * dx * scale });
    stroke(offset(a, 1), offset(b, 1));
    p.stroke(offset(a, 0.5), offset(b, 0.5), info, true);
  }
  if (tool === "arrow") {
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    for (const d of [-0.5, 0.5])
      stroke(b, { x: b.x - 11 * Math.cos(angle + d), y: b.y - 11 * Math.sin(angle + d) });
  }
}
