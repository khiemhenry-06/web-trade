import { SampleProvider } from "./SampleProvider";
import { BinanceProvider } from "./BinanceProvider";
import { OandaProvider } from "./OandaProvider";
import { TwelveDataProvider } from "./TwelveDataProvider";
import type { DataProvider } from "./types";

export type { DataProvider } from "./types";
export { SampleProvider, BinanceProvider, OandaProvider, TwelveDataProvider };
export const providers: Record<string, DataProvider> = {
  sample: new SampleProvider(),
  binance: new BinanceProvider(),
  oanda: new OandaProvider(),
  twelvedata: new TwelveDataProvider(),
};

export type ProviderStatus = {
  oanda: boolean;
  twelvedata: boolean;
  gemini: boolean;
};
export async function getProviderStatus(): Promise<ProviderStatus> {
  try {
    const res = await fetch("/api/providers", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) return await res.json();
  } catch {
    // Static samples and local templates still work when the server is unreachable.
  }
  return { oanda: false, twelvedata: false, gemini: false };
}
