import type { Strategy } from "../types";
import type { Local } from "../core/types";

export const local = (vi: string, en: string): Local => ({ vi, en });
function preset(
  id: string,
  vi: string,
  en: string,
  enabled: string[],
  required: number,
  params: Strategy["params"] = {},
): Strategy {
  return {
    id,
    name: local(vi, en),
    enabled,
    params,
    mode: "AND",
    required,
    threshold: 60,
    weights: {},
    higher: "",
    target: "2",
    stop: "zone",
  };
}
export const presets = [
  preset(
    "beginner",
    "Hỗ trợ & hành động giá",
    "S/R + Price Action",
    ["supportResistance", "candlePatterns"],
    2,
  ),
  preset("smc", "SMC cơ bản", "SMC Basics", ["smcStructure", "orderBlock", "fvg"], 3, {
    smcStructure: { mode: "CHoCH", bars: 20 },
    orderBlock: { bars: 15 },
    fvg: { bars: 15 },
  }),
  preset("ict", "ICT Silver Bullet", "ICT Silver Bullet", ["killZones", "fvg", "liquidity"], 3, {
    killZones: { mode: "Silver Bullet" },
    liquidity: { mode: "sweep", bars: 10 },
    fvg: { bars: 8 },
  }),
  preset(
    "trend",
    "EMA và hồi Fibonacci",
    "EMA & Fibonacci pullback",
    ["movingAverages", "fibonacci"],
    2,
    { movingAverages: { kind: "EMA", mid: 50, slow: 200 }, fibonacci: { level: "0.618" } },
  ),
  preset("retest", "Phá vỡ và kiểm tra lại", "Breakout & Retest", ["strategies"], 1, {
    strategies: { strategy: "breakoutRetest" },
  }),
  preset(
    "reversal",
    "Phân kỳ RSI và hai đỉnh / đáy",
    "RSI divergence & double tops / bottoms",
    ["rsi", "chartPatterns"],
    2,
    { rsi: { mode: "divergence", bars: 8 }, chartPatterns: { mode: "double", bars: 8 } },
  ),
  preset("sd", "Cung và cầu", "Supply & Demand", ["supplyDemand"], 1),
  preset("ichi", "Xu hướng Ichimoku", "Ichimoku Trend", ["ichimoku"], 1),
  preset("harmonic", "Harmonic và RSI", "Harmonic & RSI", ["harmonic", "rsi"], 2),
];
