import { oandaConfig } from "../shared";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    {
      oanda: Boolean(oandaConfig()),
      twelvedata: Boolean(process.env.TWELVEDATA_API_KEY?.trim()),
      gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
