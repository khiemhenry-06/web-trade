import { session } from "../core/mtf";
import type { Position, Report, ResultStats } from "../types";
import type { Local } from "../core/types";
export function stats(list: Position[], initial: number): ResultStats {
  let balance = initial,
    peak = initial,
    drawdown = 0,
    longWins = 0,
    longLosses = 0,
    won = 0,
    lost = 0,
    gains = 0,
    losses = 0,
    wins = 0,
    rs = 0;
  const count = list.length;
  for (const t of list) {
    balance += t.profit;
    peak = Math.max(peak, balance);
    drawdown = Math.max(drawdown, peak > 0 ? (peak - balance) / peak : 0);
    rs += t.r;
    if (t.profit > 0) {
      won++;
      wins++;
      gains += t.profit;
    } else won = 0;
    if (t.profit < 0) {
      lost++;
      losses -= t.profit;
    } else lost = 0;
    longWins = Math.max(longWins, won);
    longLosses = Math.max(longLosses, lost);
  }
  return {
    count,
    wins,
    winrate: count ? wins / count : 0,
    factor: losses ? gains / losses : null,
    avgR: count ? rs / count : 0,
    expectancy: count ? (balance - initial) / count : 0,
    drawdown,
    longWins,
    longLosses,
    pnl: balance - initial,
  };
}
export function report(
  name: Local,
  trades: Position[],
  initial: number,
  start: number,
  open?: Position,
): Report {
  const group = (fn: (p: Position) => string) => {
    const d = new Map<string, Position[]>();
    for (const p of trades) {
      const k = fn(p);
      if (!d.has(k)) d.set(k, []);
      d.get(k)!.push(p);
    }
    return Object.fromEntries(Array.from(d, ([k, v]) => [k, stats(v, initial)]));
  };
  let eq = initial;
  const equity = [
    { time: start, equity: eq },
    ...trades.map((t) => ({ time: t.closed!, equity: (eq += t.profit) })),
  ];
  return {
    name,
    trades,
    open,
    stats: stats(trades, initial),
    equity,
    groups: {
      method: group((t) => t.method),
      session: group((t) => session(t.time)),
      day: group((t) => String(new Date((t.time + 25200) * 1000).getUTCDay())),
    },
  };
}
