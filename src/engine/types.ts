import type {
  Candle,
  Drawing,
  ExplainEvent,
  Local,
  Observation,
  Params,
  Side,
  Timeframe,
  Reason,
} from "./core/types";

export type Lang = "vi" | "en";
export type Level = "newbie" | "learner" | "pro";
export type Check = Reason & { passed: boolean };
export type TradeSetup = {
  side: Side;
  entry: number;
  sl: number;
  tp1: number;
  tp2: number;
  tp3: number;
  rr: number;
  confidence: number;
  checklist: Check[];
  invalidation: Local;
  time: number;
  method: string;
};
export type Condition = {
  field: "trend" | "support" | "resistance" | "rsi" | "price" | "ema" | "signal";
  tf: Timeframe | "chart";
  op: ">" | "<" | "=";
  value: string;
};
export type Strategy = {
  id: string;
  name: Local;
  enabled: string[];
  params: Record<string, Params>;
  weights: Record<string, number>;
  mode: "AND" | "Score";
  required: number;
  threshold: number;
  higher: Timeframe | "";
  target: "zone" | "2" | "3";
  stop: "zone" | "swing" | "atr";
  conditions?: Condition[];
  side?: Side;
};
export type Analysis = {
  drawings: Drawing[];
  events: ExplainEvent[];
  observations: Observation[];
  setup?: TradeSetup;
  checklist: Check[];
  trend: "up" | "down" | "sideways";
  atr: number;
  bias: Side;
  score: number;
};
export type Input = {
  symbol: string;
  timeframe: Timeframe;
  strategy: Strategy;
  visible?: { from: number; to: number };
};
export type Exit = {
  time: number;
  price: number;
  fraction: number;
  result: number;
  kind: "TP1" | "TP2" | "TP3" | "SL" | "BE" | "close";
};
export type Position = {
  id: string;
  symbol: string;
  timeframe: Timeframe;
  side: Side;
  time: number;
  method: string;
  auto: boolean;
  entry: number;
  sl: number;
  initialSL: number;
  tp1: number;
  tp2: number;
  tp3: number;
  remaining: number;
  risk: number;
  exits: Exit[];
  r: number;
  profit: number;
  reasons: Local[];
  grade?: number;
  baseGrade?: number;
  lastTest?: number;
  moveAt?: number;
  closed?: number;
  setup?: TradeSetup;
  /** Round-trip trading cost in price units (spread + entry and exit slippage), charged per closed fraction. */
  cost?: number;
};
export type JournalEntry = Position & {
  note?: string;
  emotion?: string;
  tags?: string;
  image?: string;
  exitImage?: string;
  sessionId?: string;
  archived?: boolean;
};
export type ResultStats = {
  count: number;
  winrate: number;
  factor: number | null;
  avgR: number;
  expectancy: number;
  drawdown: number;
  longWins: number;
  longLosses: number;
  wins: number;
  pnl: number;
};
export type Report = {
  name: Local;
  stats: ResultStats;
  equity: { time: number; equity: number }[];
  groups: {
    method: Record<string, ResultStats>;
    session: Record<string, ResultStats>;
    day: Record<string, ResultStats>;
  };
  trades: Position[];
  open?: Position;
};
/** Trading costs in price units. Spread is paid once per round trip, slippage on entry and on every exit. */
export type Costs = { spread: number; slippage: number };
export type WorkerJob =
  | { type: "search"; input: Input; candles: Candle[]; start: number; method?: string }
  | { type: "analyze"; input: Input; candles: Candle[]; history: number }
  | { type: "backtest"; input: Input; candles: Candle[]; start: number; capital: number; risk: number; costs?: Costs };
