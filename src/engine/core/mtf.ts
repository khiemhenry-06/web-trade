import type { Candle, Timeframe } from "./types";
import { aggregate } from "@/data/csvImport";
import { tfSeconds } from "@/data/sampleGenerator";

// The open time labels a candle. A larger bucket is usable only after its close.
export function completed(c: Candle[], base: Timeframe, higher: Timeframe) {
  const end = c.at(-1);
  if (!end || tfSeconds[higher] < tfSeconds[base]) return [];
  if (higher === base) return c.slice(-400);
  const recent = c.slice(-Math.ceil(tfSeconds[higher] / tfSeconds[base]) * 402);
  const bars = aggregate(recent, higher);
  return bars
    .filter((b) => b.time >= recent[0].time && b.time + tfSeconds[higher] <= end.time + tfSeconds[base])
    .slice(-400);
}
export function session(time: number) {
  const h = new Date(time * 1000).getUTCHours();
  return h < 7 ? "Tokyo" : h < 12 ? "London" : h < 21 ? "New York" : "Pacific";
}
