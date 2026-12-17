import type { TradeSetup } from "@/engine/types";
import type { ManualPosition } from "../types";
import { bound, type Plot, type Tip } from "./Plot";

const buy = "#16C784",
  sell = "#EA3943",
  neutral = "#95A3BD";
const toPrice = (p: Plot, n: number) => n.toFixed(p.digits);

/** Separate true levels from annotation baselines so closely spaced targets remain readable. */
export function labelPositions(y: number[], height: number) {
  const span = Math.min(21, Math.max(0, (height - 24) / Math.max(1, y.length - 1)));
  const order = y.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  let cursor = 12;
  const result: number[] = [];
  for (const { v, i } of order) {
    cursor = Math.max(v, cursor);
    result[i] = cursor;
    cursor += span;
  }
  cursor = height - 12;
  for (const { i } of order.reverse()) {
    result[i] = Math.min(cursor, result[i]);
    cursor = result[i] - span;
  }
  return result;
}

export function positionBox(p: Plot, trade: TradeSetup | ManualPosition, setup?: TradeSetup) {
  const manual = "tp" in trade;
  const { entry, sl, side, time } = trade;
  const x = p.x(time);
  if (!Number.isFinite(x) || x > p.width) return;
  const targets = manual ? [trade.tp] : [trade.tp1, trade.tp2, trade.tp3];
  const handle = manual && !!p.props.onMove;
  const instruction = handle
    ? p.vi
      ? " Kéo đường này để chỉnh mức giá."
      : " Drag this line to adjust the level."
    : "";
  const stop: Tip = {
    title: "SL",
    color: sell,
    handle: handle ? "sl" : undefined,
    detail:
      (p.vi ? "Mức dừng nếu giá đi ngược kịch bản." : "Exit level if the scenario fails.") + instruction,
  };
  const fill: Tip = {
    title: side,
    color: neutral,
    detail: p.vi ? "Giá vào của vị thế mô phỏng." : "Entry price of the simulated position.",
  };
  const levels: { price: number; info: Tip }[] = [
    { price: sl, info: stop },
    { price: entry, info: fill },
  ];
  targets.forEach((price, i) =>
    levels.push({
      price,
      info: {
        title: manual ? "TP" : "TP" + (i + 1),
        color: buy,
        handle: handle ? "tp" : undefined,
        detail: (p.vi ? "Mục tiêu chốt lời mô phỏng." : "Simulated take-profit level.") + instruction,
      },
    }),
  );
  const right = p.width - 4,
    left = bound(x, 0, Math.max(0, right - 109));
  const baseline = p.y(entry);
  p.area(left, baseline, right, p.y(sl), stop, 0.135);
  p.area(left, baseline, right, p.y(targets.at(-1)!), levels.at(-1)!.info, 0.132);
  const ys = levels.map(({ price }) => p.y(price));
  const centers = labelPositions(ys, p.height);
  levels.forEach(({ price, info }, i) => {
    const y = ys[i];
    const name = info.title + "  " + toPrice(p, price);
    const tagInfo = { ...info, title: name };
    p.stroke({ x: 0, y }, { x: right, y }, tagInfo, true, 1.25, 0.88);
    const cx = right - 101;
    if (Math.abs(centers[i] - y) > 3)
      p.stroke({ x: cx - 16, y }, { x: cx, y: centers[i] }, tagInfo, false, 1);
    p.tag(right - 3, centers[i], tagInfo, { align: "right", force: true });
    if (info.handle) {
      p.dot(cx, centers[i], info.color, 4);
      p.dot(cx, centers[i], p.props.light ? "#FFFFFF" : "#0B0E14", 2);
      p.hit(tagInfo, cx - 8, centers[i] - 10, right, centers[i] + 10);
    }
  });
  if (!setup) return;
  const reasons = setup.checklist.filter((c) => c.passed);
  const available = Math.max(1, Math.floor((p.width - 120) / 22));
  const cx = bound(x - 12, 20, Math.max(20, p.width - 122));
  const row = Math.ceil(reasons.length / available);
  const cy = bound(baseline - 30, 12, p.height - 12 - 22 * Math.max(0, row - 1));
  reasons.forEach((r, i) => {
    const dx = cx - 22 * (i % available);
    const tx = dx < 12 ? dx + available * 22 : dx;
    const ty = cy + 22 * Math.floor(i / available);
    const color = "#7C5CFF";
    p.dot(tx, ty, color, 9.5);
    p.ctx.save();
    p.ctx.textAlign = "center";
    p.ctx.textBaseline = "middle";
    p.ctx.fillStyle = "#FFFFFF";
    p.ctx.font = 'bold 11px "Inter Variable", sans-serif';
    p.ctx.fillText(String(i + 1), tx, ty + 0.5);
    p.ctx.restore();
    p.hit(
      { title: i + 1 + ". " + r.label[p.props.lang], detail: r.explain[p.props.lang], color },
      tx - 10,
      ty - 10,
      tx + 10,
      ty + 10,
    );
  });
}
