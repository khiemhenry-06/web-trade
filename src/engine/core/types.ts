export type Local = { vi: string; en: string };
export type Timeframe = "M1" | "M5" | "M15" | "M30" | "H1" | "H4" | "D1";
export type MethodGroup = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export type Side = "BUY" | "SELL";
export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
export type Point = { time: number; price: number };
export type Drawing = {
  type:
    | "zone"
    | "line"
    | "label"
    | "marker"
    | "box"
    | "polyline"
    | "fib"
    | "series"
    | "histogram"
    | "cloud"
    | "profile"
    | "session";
  points: Point[];
  label: Local;
  detail: Local;
  color: string;
  pane?: string;
  dashed?: boolean;
  width?: number;
  levels?: number[];
  role?: "support" | "resistance";
  strength?: number;
  values?: number[];
};
export type Reason = { label: Local; explain: Local };
export type Signal = {
  side: Side;
  strength: number;
  reasons: Reason[];
  suggestedSL: number;
  suggestedTP: number[];
};
export type Observation = {
  side: Side;
  low: number;
  high: number;
  label: Local;
  detail: Local;
  touches?: number;
};
export type ExplainEvent = {
  time: number;
  type: string;
  data: Record<string, string | number>;
  text: Local;
  side?: Side;
};
export type ParamSchema = {
  key: string;
  label: Local;
  default: number | string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
};
export type Params = Record<string, number | string>;
export interface AnalysisContext {
  symbol: string;
  timeframe: Timeframe;
  higher: Candle[];
  atr: number;
  session: string;
  params: Params;
  visible?: { from: number; to: number };
  allParams?: Record<string, Params>;
  fast?: boolean;
  cache?: {
    candles: Candle[];
    swings: Swing[];
    zones: Zone[];
    left: number;
    right: number;
    width: number;
  };
}
export interface MethodResult {
  drawings: Drawing[];
  observations: Observation[];
  signals: Signal[];
  events: ExplainEvent[];
}
export interface MethodModule {
  id: string;
  name: Local;
  group: MethodGroup;
  level: "basic" | "intermediate" | "advanced";
  params: ParamSchema[];
  beta?: boolean;
  analyze(candles: Candle[], ctx: AnalysisContext): MethodResult;
}
export interface Swing extends Point {
  index: number;
  kind: "high" | "low";
  confirmed: number;
}
export interface Zone {
  low: number;
  high: number;
  role: "support" | "resistance";
  start: number;
  last: number;
  touches: number;
  reaction: number;
  score: number;
  flip?: number;
  broken?: number;
}
