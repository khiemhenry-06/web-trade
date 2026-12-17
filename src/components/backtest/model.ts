import type { Candle, Timeframe } from "@/engine/core/types";
import type { Report, Strategy } from "@/engine/types";
import { dateInput, unix } from "@/lib/utils";

export type Run = {
  symbol: string;
  tf: Timeframe;
  provider: string;
  capital: number;
  risk: number;
  /** Trading costs in price units; see runBacktest. */
  spread: number;
  slippage: number;
  start: number;
  end: number;
  count: number;
  strategies: Strategy[];
  reports: Report[];
  automatic: boolean;
  token: string;
};

export const date = (ts: number) => dateInput(ts).slice(0, 10);
export const formatWhen = (ts: number) => dateInput(ts).replace("T", " ");
export const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const percent = (n: number) => (100 * n).toFixed(1) + "%";
export const signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2);
export const palette = [
  "#9173FF",
  "#15B7DF",
  "#EB9A39",
  "#27BB8B",
  "#EF657F",
  "#D964DA",
  "#667EF1",
  "#42A2A1",
  "#A78357",
];

export function windowFor(candles: Candle[], from: string, through: string) {
  const since = unix(from),
    until = unix(through) + 86400;
  const start = candles.findIndex((b) => b.time >= since);
  const stop = candles.findIndex((b) => b.time >= until);
  const end = stop < 0 ? candles.length : stop;
  if (start < 0 || end - start < 2) return undefined;
  // Preserve warm-up history before the selected start but never any later data.
  return { candles: candles.slice(0, end), start };
}

/** Align disjoint closing times by carrying forward each strategy's realized equity. */
export function curves(run: Run) {
  const times = new Set([run.start, run.end]);
  const indexes = run.reports.map(() => 0);
  for (const report of run.reports) for (const dot of report.equity) times.add(dot.time);
  return Array.from(times)
    .sort((a, b) => a - b)
    .map((time) => {
      const row: Record<string, number> = { time };
      run.reports.forEach((report, i) => {
        const points = report.equity;
        while (indexes[i] + 1 < points.length && points[indexes[i] + 1].time <= time) indexes[i]++;
        row["r" + i] = points[indexes[i]]?.equity ?? run.capital;
      });
      return row;
    });
}
