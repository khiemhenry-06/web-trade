import type { Candle, Timeframe } from "@/engine/core/types";
import { tfSeconds } from "./sampleGenerator";

function fields(line: string, delimiter: string): string[] {
  return line.split(delimiter).map((x) => x.trim().replace(/^"|"$/g, ""));
}

function parseTime(input: string, offset: number): number {
  if (/^\d{10}(?:\d{3})?$/.test(input)) return Number(input.slice(0, 10));
  // Dukascopy DD.MM.YYYY, MT5 YYYY.MM.DD and ISO-like UTC exports.
  const parts =
    /^(\d{1,4})[.\/-](\d{1,2})[.\/-](\d{1,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?)?\s*(?:GMT|UTC)?(Z|[+-]\d{2}:?\d{2})?$/i.exec(
      input,
    );
  if (!parts) return NaN;
  const [, a, m, b, hh = "0", mm = "0", ss = "0", zone] = parts;
  const [year, month, day] = a.length === 4 ? [+a, +m, +b] : [+b, +m, +a];
  if (zone) {
    const sign = zone[0] === "-" ? -1 : 1;
    offset = zone.toUpperCase() === "Z" ? 0 : sign * (+zone.slice(1, 3) * 60 + +zone.slice(-2));
  }
  const ms = Date.UTC(year, month - 1, day, +hh, +mm, +ss);
  const date = new Date(ms);
  if (
    year < 1970 ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day ||
    +hh > 23 ||
    +mm > 59 ||
    +ss > 59 ||
    Math.abs(offset) > 840
  )
    return NaN;
  return ms / 1000 - offset * 60;
}

/** Headered Dukascopy/MT5 OHLC, or headerless date[,time],O,H,L,C[,volume]. */
export function parseCSV(text: string, utcOffsetMinutes = 0): Candle[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim());
  if (start < 0) throw new Error("CSV trống / Empty file");
  const first = lines[start];
  const delimiter = first.includes("\t") ? "\t" : first.includes(";") ? ";" : ",";
  const columns = fields(first, delimiter).map((s) => s.toLowerCase().replace(/[<>_ ]/g, ""));
  const header = columns.includes("open");
  const hasSeparateTime = header
    ? columns.includes("date") && columns.includes("time")
    : /^\d{1,2}:\d{2}/.test(columns[1] ?? "");
  const offset = hasSeparateTime ? 2 : 1;
  const dateIndex = header
    ? columns.findIndex(
        (c) =>
          /^(gmt|local|utc)?time(stamp)?$|^date(time)?$/.test(c) && !(hasSeparateTime && c === "time"),
      )
    : 0;
  const timeIndex = header ? columns.indexOf("time") : 1;
  const [o, h, l, c] = ["open", "high", "low", "close"].map((name, i) =>
    header ? columns.indexOf(name) : offset + i,
  );
  const v = header ? columns.findIndex((c) => /^(tickvol(ume)?|vol(ume)?)$/.test(c)) : offset + 4;
  if (Math.min(dateIndex, o, h, l, c) < 0)
    throw new Error("Thiếu cột / Missing column: date/time, open, high, low, close");
  if (header && /^(gmt|utc)time$/.test(columns[dateIndex])) utcOffsetMinutes = 0;
  const bars: Candle[] = [];
  const times = new Set<number>();
  for (let i = start + Number(header); i < lines.length; ++i) {
    if (!lines[i].trim()) continue;
    const row = fields(lines[i], delimiter);
    const stamp = (row[dateIndex] ?? "") + (hasSeparateTime ? " " + row[timeIndex] : "");
    const time = parseTime(stamp, utcOffsetMinutes);
    const number = (k: number) => (row[k] ? Number(row[k].replace(",", ".")) : NaN);
    const open = number(o),
      high = number(h),
      low = number(l),
      close = number(c);
    const volume = row[v] ? number(v) : 0;
    if (
      ![time, open, high, low, close, volume].every(Number.isFinite) ||
      volume < 0 ||
      low <= 0 ||
      low > Math.min(open, close) ||
      high < Math.max(open, close) ||
      time % 60 !== 0
    ) {
      throw new Error("CSV sai dữ liệu / Invalid OHLCV or time: " + (i + 1));
    }
    if (times.has(time)) throw new Error("CSV trùng giờ / Duplicate time: " + (i + 1));
    times.add(time);
    bars.push({ time, open, high, low, close, volume });
  }
  if (!bars.length) throw new Error("CSV không có nến / No candles in file");
  return bars.sort((a, b) => a.time - b.time);
}

export function inferTimeframe(candles: Candle[]): Timeframe {
  if (candles.length < 2) throw new Error("Cần ít nhất hai nến / At least two candles required");
  const counts = new Map<number, number>();
  for (let i = 1; i < candles.length; i++) {
    const gap = candles[i].time - candles[i - 1].time;
    counts.set(gap, (counts.get(gap) ?? 0) + 1);
  }
  const [seconds] = [...counts].sort(([a, x], [b, y]) => y - x || a - b)[0];
  const tf = (Object.keys(tfSeconds) as Timeframe[]).find((k) => tfSeconds[k] === seconds);
  if (!tf) throw new Error("Khung không hỗ trợ / Unsupported interval: " + seconds + "s");
  return tf;
}

/** Aggregate chronologically sorted bars, preserving the current partial bucket. */
export function aggregate(candles: Candle[], tf: Timeframe) {
  const seconds = tfSeconds[tf];
  const result: Candle[] = [];
  for (const c of candles) {
    const time = Math.floor(c.time / seconds) * seconds;
    const prev = result[result.length - 1];
    if (prev && time === prev.time) {
      prev.low = Math.min(prev.low, c.low);
      prev.high = Math.max(prev.high, c.high);
      prev.close = c.close;
      prev.volume += c.volume;
    } else result.push({ ...c, time });
  }
  return result;
}
