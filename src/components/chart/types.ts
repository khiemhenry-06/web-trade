import type { Candle, Drawing, Timeframe } from "@/engine/core/types";
import type { TradeSetup } from "@/engine/types";

export type Language = "vi" | "en";
export type PricePoint = { time: number; price: number };
export type ManualPosition = {
  side: "BUY" | "SELL";
  entry: number;
  sl: number;
  tp: number;
  time: number;
};
export type ChartProps = {
  candles: Candle[];
  symbol: string;
  timeframe: Timeframe;
  lang: Language;
  light: boolean;
  level: "newbie" | "learner" | "pro";
  drawings: Drawing[];
  setup?: TradeSetup;
  hidden?: boolean;
  bubble?: PricePoint & { text: string };
  manual?: ManualPosition;
  onToggle?: () => void;
  onMove?: (sl: number, tp: number) => void;
  onPick?: (price: number, time: number) => void;
  onRange?: (range: { from: number; to: number }) => void;
  onScore?: (score: number) => void;
  compact?: boolean;
};
export type ChartHandle = {
  screenshot: () => string;
  focus: (time: number) => void;
  reset: () => void;
};

export function precision(symbol: string) {
  const normalized = symbol.toUpperCase().replace(/[^A-Z]/g, "");
  if (normalized === "USDJPY") return 3;
  return ["EURUSD", "GBPUSD", "AUDUSD", "NZDUSD", "USDCHF", "USDCAD"].includes(normalized) ? 5 : 2;
}
