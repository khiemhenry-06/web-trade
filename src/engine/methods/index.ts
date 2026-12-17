import { swing } from "./swing";
import { marketStructure } from "./marketStructure";
import { supportResistance } from "./supportResistance";
import { trendline } from "./trendline";
import { pivotPoints } from "./pivotPoints";
import { candlePatterns } from "./candlePatterns";
import { chartPatterns } from "./chartPatterns";
import { smcStructure } from "./smcStructure";
import { orderBlock } from "./orderBlock";
import { fvg } from "./fvg";
import { liquidity } from "./liquidity";
import { premiumDiscount } from "./premiumDiscount";
import { ote } from "./ote";
import { killZones } from "./killZones";
import { supplyDemand } from "./supplyDemand";
import { fibonacci } from "./fibonacci";
import { harmonic } from "./harmonic";
import { movingAverages } from "./movingAverages";
import { rsi } from "./rsi";
import { macd } from "./macd";
import { bollinger } from "./bollinger";
import { stochastic } from "./stochastic";
import { atr } from "./atr";
import { adx } from "./adx";
import { cci } from "./cci";
import { williamsR } from "./williamsR";
import { stochRsi } from "./stochRsi";
import { ichimoku } from "./ichimoku";
import { supertrend } from "./supertrend";
import { parabolicSar } from "./parabolicSar";
import { keltner } from "./keltner";
import { donchian } from "./donchian";
import { vwap } from "./vwap";
import { anchoredVwap } from "./anchoredVwap";
import { volumeProfile } from "./volumeProfile";
import { obv } from "./obv";
import { wyckoff } from "./wyckoff";
import { elliott } from "./elliott";
import { strategies } from "./strategies";
import type { MethodModule } from "../core/types";
export { prepareContext } from "../core/zones";
export const methods: MethodModule[] = [
  swing,
  marketStructure,
  supportResistance,
  trendline,
  pivotPoints,
  candlePatterns,
  chartPatterns,
  smcStructure,
  orderBlock,
  fvg,
  liquidity,
  premiumDiscount,
  ote,
  killZones,
  supplyDemand,
  fibonacci,
  harmonic,
  movingAverages,
  rsi,
  macd,
  bollinger,
  stochastic,
  atr,
  adx,
  cci,
  williamsR,
  stochRsi,
  ichimoku,
  supertrend,
  parabolicSar,
  keltner,
  donchian,
  vwap,
  anchoredVwap,
  volumeProfile,
  obv,
  wyckoff,
  elliott,
  strategies,
];
