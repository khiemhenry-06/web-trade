import type { WorkerJob } from "./types";
import { analyzeAt } from "./confluence";
import { runBacktest } from "./backtest/simulator";
import { methods } from "./methods";
export function runJob(job: WorkerJob) {
  const { candles: c, input } = job;
  if (job.type === "backtest") return runBacktest(c, input, job.start, job.capital, job.risk, job.costs);
  if (job.type === "search") {
    for (let i = job.start; i < c.length; i++) {
      const a = analyzeAt(c, i, input, !job.method);
      if (
        job.method
          ? a.events.length > 0 ||
            a.drawings.some((d) => d.type === "zone" || d.type === "polyline") ||
            (i - job.start >= 20 && a.drawings.length > 0)
          : !!a.setup
      )
        return i;
    }
    return -1;
  }
  const last = c.length - 1;
  const a = analyzeAt(c, last, input);
  const marks: number[] = [];
  const past = [];
  for (let i = Math.max(2, last - job.history); i < last; i++) {
    const r = analyzeAt(c, i, input, true);
    past.push(...r.events);
    if (r.setup) marks.push(i);
  }
  if (a.setup) marks.push(last);
  a.events = [...past, ...a.events].sort((a, b) => a.time - b.time);
  return { a, marks };
}
export const knownMethods = methods.map((m) => m.id);
