import { analyzeAt } from "../confluence";
import { L, fmt } from "../core/utils";
import type { Candle, ExplainEvent, Side } from "../core/types";
import type { Analysis, Costs, Exit, Input, Position, TradeSetup } from "../types";
import { report } from "./stats";

/** Price distance lost per round trip: one spread plus slippage on entry and on exit. */
export function roundTrip(costs?: Costs) {
  if (!costs) return 0;
  const { spread, slippage } = costs;
  if (!(spread >= 0) || !(slippage >= 0) || !Number.isFinite(spread + slippage))
    throw Error("Chi phí phải là số không âm / Costs must be non-negative numbers");
  return spread + 2 * slippage;
}
export function fill(
  input: Input,
  plan: TradeSetup,
  bar: Pick<Candle, "open" | "time">,
  amount: number,
  id: string,
  cost = 0,
): Position | undefined {
  const d = plan.side === "BUY" ? 1 : -1,
    entry = bar.open,
    sl = plan.sl,
    risk = d * (entry - sl);
  if (risk <= 0 || !Number.isFinite(risk) || amount <= 0) return;
  const rr =
    input.strategy.target === "zone" && d * (plan.tp2 - entry) > 0
      ? (d * (plan.tp2 - entry)) / risk
      : input.strategy.target === "zone"
        ? 2
        : plan.rr;
  const tp1 = entry + d * risk * Math.min(1, rr / 2),
    tp2 = entry + d * risk * rr,
    tp3 = entry + d * risk * (rr + 1);
  if (tp3 <= 0) return;
  return {
    id,
    symbol: input.symbol,
    timeframe: input.timeframe,
    side: plan.side,
    method: plan.method,
    auto: true,
    entry,
    time: bar.time,
    sl,
    initialSL: sl,
    tp1,
    tp2,
    tp3,
    remaining: 1,
    risk: amount,
    exits: [],
    r: 0,
    profit: 0,
    reasons: plan.checklist.filter((c) => c.passed).map((c) => c.explain),
    ...(cost > 0 ? { cost } : {}),
    setup: { ...plan, entry, sl, tp1, tp2, tp3, rr, time: bar.time },
  };
}
export function manualTrade(
  input: Input,
  analysis: Analysis,
  bar: Candle,
  side: Side,
  risk: number,
  id: string,
): Position {
  const d = side === "BUY" ? 1 : -1,
    entry = bar.close,
    dist = Math.min(entry * 0.2, Math.max(analysis.atr * 1.5, entry * 0.0001));
  const matched = analysis.setup?.side === side;
  const grade = matched ? 100 : analysis.bias === side ? Math.round(analysis.score * 80) : 0;
  const comparison = analysis.setup
    ? L(
        "Hệ thống chọn " +
          analysis.setup.side +
          " tại " +
          fmt(analysis.setup.entry) +
          " với SL " +
          fmt(analysis.setup.sl) +
          ".",
        "System: " +
          analysis.setup.side +
          " at " +
          fmt(analysis.setup.entry) +
          ", SL " +
          fmt(analysis.setup.sl) +
          ".",
      )
    : L("Hệ thống chưa đủ điều kiện vào lệnh.", "The system has no confirmed setup.");
  return {
    id,
    symbol: input.symbol,
    timeframe: input.timeframe,
    side,
    time: bar.time,
    method: "manual",
    auto: false,
    entry,
    sl: entry - d * dist,
    initialSL: entry - d * dist,
    tp1: entry + 2 * d * dist,
    tp2: entry + 2 * d * dist,
    tp3: entry + 2 * d * dist,
    remaining: 1,
    risk,
    exits: [],
    r: 0,
    profit: 0,
    grade,
    baseGrade: grade,
    reasons: [comparison, ...analysis.checklist.map((x) => x.explain)],
  };
}
export function closePart(
  p: Position,
  price: number,
  time: number,
  kind: Exit["kind"],
  fraction = p.remaining,
): Position {
  if (p.remaining <= 0) return p;
  const result =
    (((p.side === "BUY" ? 1 : -1) * (price - p.entry) - (p.cost ?? 0)) / Math.abs(p.entry - p.initialSL)) *
    fraction;
  const remaining = Math.max(0, p.remaining - fraction),
    r = p.r + result;
  return {
    ...p,
    remaining,
    exits: [...p.exits, { time, kind, fraction, price, result }],
    r,
    profit: p.risk * r,
    closed: remaining < 0.000001 ? time : undefined,
  };
}
export function advance(position: Position, bar: Candle) {
  let p = { ...position };
  const events: ExplainEvent[] = [];
  if (p.closed || bar.time < p.time || (!p.auto && bar.time === p.time)) return { position: p, events };
  const d = p.side === "BUY" ? 1 : -1;
  const event = (type: string, vi: string, en: string) =>
    events.push({ type, time: bar.time, side: p.side, text: L(vi, en), data: { price: bar.close } });
  if (p.moveAt && bar.time > p.moveAt) {
    p.sl = p.entry;
    p.moveAt = undefined;
  }
  const take = (i: 1 | 2 | 3) => {
    const target = p[("tp" + i) as "tp1" | "tp2" | "tp3"];
    const kind = ("TP" + i) as Exit["kind"];
    p = closePart(
      p,
      target,
      bar.time,
      kind,
      p.auto && i === 1 ? 0.5 : p.auto && i === 2 ? 0.25 : p.remaining,
    );
    if (i === 1 && !p.closed) p.moveAt = bar.time;
    const msg = p.moveAt && !p.closed;
    event(
      "trade.tp" + i,
      kind + " tại " + fmt(target) + (msg ? ". SL về hòa vốn từ nến sau." : "."),
      kind + " at " + fmt(target) + (msg ? ". Move stop to entry on the next bar." : "."),
    );
  };
  function stop(at: number, ambiguous = false) {
    p = closePart(p, at, bar.time, p.sl === p.entry ? "BE" : "SL");
    event(
      "trade.stop",
      "Thoát tại " +
        fmt(at) +
        " (SL " +
        fmt(p.sl) +
        ")." +
        (ambiguous ? " Cả hai mốc cùng chạm, giả định khớp SL trước." : ""),
      "Exit at " +
        fmt(at) +
        " (stop " +
        fmt(p.sl) +
        ")." +
        (ambiguous ? " Both levels touched. Stop first assumed." : ""),
    );
  }
  function next() {
    return ([1, 2, 3] as const).find((i) => !p.exits.some((e) => e.kind === "TP" + i));
  }
  function crossed(price: number) {
    const i = next();
    return i && d * (price - p[("tp" + i) as "tp1" | "tp2" | "tp3"]) >= 0 ? i : undefined;
  }
  if (d * (bar.open - p.sl) <= 0) stop(bar.open);
  while (!p.closed && crossed(bar.open)) take(crossed(bar.open)!);
  const best = d === 1 ? bar.high : bar.low,
    worst = d === 1 ? bar.low : bar.high;
  if (!p.closed && d * (worst - p.sl) <= 0) stop(p.sl, !!crossed(best));
  while (!p.closed && crossed(best)) take(crossed(best)!);
  if (
    !p.closed &&
    bar.time > p.time &&
    bar.low <= p.entry &&
    bar.high >= p.entry &&
    p.lastTest !== bar.time
  ) {
    p.lastTest = bar.time;
    event(
      "trade.test",
      "Giá kiểm tra lại điểm khớp " + fmt(p.entry) + ".",
      "Price tests the entry again at " + fmt(p.entry) + ".",
    );
  }
  if (p.closed)
    event(
      "trade.closed",
      "Kết quả " +
        p.r.toFixed(2) +
        "R. " +
        (p.r < 0
          ? "Mức dừng đã bị chạm. Kiểm tra lại vùng và hướng trước khi thử lại."
          : "So sánh từng phần chốt với mục tiêu ban đầu."),
      "Result " +
        p.r.toFixed(2) +
        "R. " +
        (p.r < 0
          ? "The stop was hit. Revisit the zone and trend before another attempt."
          : "Compare partial exits against the original target."),
    );
  return { position: p, events };
}
export function runBacktest(
  c: Candle[],
  input: Input,
  start: number,
  capital: number,
  risk: number,
  costs?: Costs,
) {
  if (!c.length || start >= c.length || capital <= 0 || risk <= 0 || risk > 100)
    throw Error("Kiểm tra dữ liệu và vốn / Check history and capital");
  const cost = roundTrip(costs);
  let balance = capital,
    pending: TradeSetup | undefined,
    p: Position | undefined;
  const trades: Position[] = [];
  for (let i = Math.max(0, start); i < c.length; i++) {
    if (pending) {
      p = fill(input, pending, c[i], (balance * risk) / 100, "sim-" + i, cost);
      pending = undefined;
    }
    if (p) {
      p = advance(p, c[i]).position;
      if (p.closed) {
        trades.push(p);
        balance += p.profit;
        p = undefined;
      }
    }
    if (!p && balance > 0) pending = analyzeAt(c, i, input, true).setup;
  }
  return report(input.strategy.name, trades, capital, c[Math.max(0, start)].time, p);
}
