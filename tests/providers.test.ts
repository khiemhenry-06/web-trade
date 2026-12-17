import { describe, expect, it, vi, afterEach } from "vitest";
import { aggregate, inferTimeframe, parseCSV } from "@/data/csvImport";
import { getSample, tfSeconds } from "@/data/sampleGenerator";
import { providers } from "@/data/providers";
import { validCandle } from "@/data/providers/network";
import { GET as history } from "@/app/api/oanda/history/route";
import { GET as stream } from "@/app/api/oanda/stream/route";
import { GET as twelve } from "@/app/api/twelvedata/route";
import { GET as availability } from "@/app/api/providers/route";
import { POST as ask } from "@/app/api/ai/route";
import type { Timeframe } from "@/engine/core/types";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("offline provider", () => {
  it("simulates overlapping views of the exact same price path", () => {
    const m1 = getSample("M1");
    const m15 = getSample("M15");
    expect(m1.length).toBeGreaterThanOrEqual(20000);
    expect(aggregate(m1, "M15")).toEqual(m15.slice(-m1.length / 15));
    const meanTR =
      m15.reduce(
        (total, c, i) =>
          total +
          Math.max(c.high, m15[i - 1]?.close ?? c.open) -
          Math.min(c.low, m15[i - 1]?.close ?? c.open),
        0,
      ) / m15.length;
    expect(meanTR).toBeGreaterThan(3);
    expect(meanTR).toBeLessThan(6);
    for (const tf of Object.keys(tfSeconds) as Timeframe[]) {
      const bars = getSample(tf);
      expect(bars.every((c) => validCandle(c) && c.low >= 2000 && c.high <= 2700)).toBe(true);
      expect(inferTimeframe(bars)).toBe(tf);
    }
  });
  it("emits partial ticks, closes once, and stops on unsubscribe", () => {
    vi.useFakeTimers();
    const emit = vi.fn();
    const stop = providers.sample.subscribe("XAU/USD", "M1", emit);
    vi.advanceTimersByTime(6750);
    stop();
    vi.advanceTimersByTime(6000);
    expect(emit.mock.calls.map((c) => c[1])).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(emit.mock.calls[8][0].open).toEqual(emit.mock.calls[7][0].close);
  });
  it("loads Dukascopy and MT5, with tick volume, decimal comma, date ordering and offset", () => {
    const a = parseCSV(
      "Gmt time,Open,High,Low,Close,Volume\n04.03.2025 10:00:00.000,1,2,1,1.5,500",
      420,
    );
    const b = parseCSV(
      "<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\t<TICKVOL>\t<VOL>\t<SPREAD>\n2025.03.04\t17:00:00\t1\t2\t1\t1.5\t500\t0\t12",
      420,
    );
    expect(a).toEqual(b);
    expect(a[0].time).toBe(Date.UTC(2025, 2, 4, 10) / 1000);
    expect(parseCSV("2025-03-04 10:00;1;2;1;1,5;500")).toEqual(a);
    expect(parseCSV("2025-03-04 10:01;1;2;1;1,5;500\n2025-03-04 10:00;1;2;1;1,5;500")[0]).toEqual(a[0]);
    expect(() => parseCSV("2025-02-30 10:00;1;2;1;1,5;500")).toThrow();
    expect(() => parseCSV("2025-03-04 10:00;1;2;1;3;500")).toThrow();
    expect(() => parseCSV("2025-03-04 10:00;1;2;1;2;5\n2025-03-04 10:00;1;2;1;2;5")).toThrow(
      /Duplicate/,
    );
  });
});

const start = Date.UTC(2025, 2, 4, 10) / 1000;
const request = (symbol: string) =>
  new Request(
    "https://local.test/api?tf=M1&from=" +
      start +
      "&to=" +
      (start + 59) +
      "&symbol=" +
      encodeURIComponent(symbol),
  );
const oanda = () => {
  vi.stubEnv("OANDA_API_KEY", "test-key");
  vi.stubEnv("OANDA_ACCOUNT_ID", "practice-123");
};
describe("provider HTTP and streaming contracts", () => {
  it("does not expose secrets or call remote APIs when no key is configured", async () => {
    for (const key of ["OANDA_API_KEY", "OANDA_ACCOUNT_ID", "GEMINI_API_KEY", "TWELVEDATA_API_KEY"])
      vi.stubEnv(key, "");
    expect(await availability().json()).toEqual({
      oanda: false,
      gemini: false,
      twelvedata: false,
    });
    expect((await history(request("EUR_USD"))).status).toBe(503);
    expect((await stream(request("EUR_USD"))).status).toBe(503);
    expect((await ask(request(""))).status).toBe(503);
    expect((await twelve(request("XAU/USD"))).status).toBe(503);
  });
  it("paginates Binance records, accepts only closed history, dispatches WebSocket kline closure", async () => {
    const rows = Array.from({ length: 1001 }, (_, i) => [
      (start + 60 * i) * 1000,
      "2",
      "3",
      "1",
      "3",
      "10",
    ]);
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json(rows.slice(0, 1000)))
      .mockResolvedValueOnce(Response.json(rows.slice(1000)));
    vi.stubGlobal("fetch", fetch);
    const result = await providers.binance.getHistory("BTCUSDT", "M1", start, start + 60000);
    expect(result.length).toBe(1001);
    expect(fetch.mock.calls[1][0]).toContain("startTime=" + (start + 60000) * 1000);
    const message = JSON.stringify({
      k: { t: start * 1000, o: "2", h: "3", l: "1", c: "3", v: "10", x: true },
    });
    const sockets: WS[] = [];
    class WS {
      url: string;
      onmessage?: (e: { data: string }) => void;
      close = vi.fn();
      constructor(url: string) {
        this.url = url;
        sockets.push(this);
      }
    }
    vi.stubGlobal("WebSocket", WS);
    const emit = vi.fn();
    const stop = providers.binance.subscribe("BTCUSDT", "M1", emit);
    const instance = sockets[0];
    expect(instance?.url).toBe("wss://stream.binance.com:9443/ws/btcusdt@kline_1m");
    instance?.onmessage?.({ data: message });
    instance?.onmessage?.({ data: message });
    expect(emit).toHaveBeenCalledExactlyOnceWith(result[0], true);
    stop();
    expect(instance?.close).toHaveBeenCalled();
  });
  it("normalizes practice candles and validates symbols before contacting OANDA", async () => {
    oanda();
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        candles: [
          {
            time: "2025-03-04T10:00:00.000000000Z",
            mid: { o: "1", h: "2", l: "1", c: "1.1" },
            volume: 100,
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetch);
    expect((await history(request("INVALID"))).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
    expect(await (await history(request("EUR_USD"))).json()).toEqual([
      { time: start, open: 1, high: 2, low: 1, close: 1.1, volume: 100 },
    ]);
    expect(fetch.mock.calls[0][0]).toContain(
      "https://api-fxpractice.oanda.com/v3/accounts/practice-123/instruments/EUR_USD/candles?",
    );
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer test-key");
    expect(await availability().text()).not.toContain("test-key");
  });
  it("reassembles OANDA records split across arbitrary HTTP chunks and exposes only time/midpoint", async () => {
    oanda();
    const records = [
      {
        type: "PRICE",
        time: "2025-03-04T10:00:00.000Z",
        instrument: "EUR_USD",
        extra: "hidden",
        asks: [{ price: "1.02" }],
        bids: [{ price: "1.00" }],
      },
      { type: "HEARTBEAT", time: "2025-03-04T10:01:00.000Z" },
    ]
      .map((x) => JSON.stringify(x) + "\n")
      .join("");
    const response = new Response(
      new ReadableStream({
        start(controller) {
          for (const piece of [records.slice(0, 23), records.slice(23)])
            controller.enqueue(new TextEncoder().encode(piece));
          controller.close();
        },
      }),
    );
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    const sse = await stream(request("EUR_USD"));
    expect(sse.headers.get("content-type")).toContain("text/event-stream");
    const events = (await sse.text())
      .split("\n")
      .filter((l) => l.startsWith("data: "))
      .map((l) => JSON.parse(l.slice(6)));
    expect(events).toEqual([{ time: start, price: 1.01 }, { time: start + 60 }]);
  });
  it("keeps Twelve Data keys out of URLs and parses missing volume", async () => {
    vi.stubEnv("TWELVEDATA_API_KEY", "test-secret");
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        values: [
          {
            datetime: "2025-03-04 10:00:00",
            open: "1",
            high: "2",
            low: "1",
            close: "1.1",
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const res = await twelve(request("XAU/USD"));
    expect(await res.json()).toEqual([{ time: start, open: 1, high: 2, low: 1, close: 1.1, volume: 0 }]);
    expect(fetch.mock.calls[0][0]).not.toContain("test-secret");
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe("apikey test-secret");
  });
  it("forwards bounded chart context to Gemini and returns only its final answer", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-secret");
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        candidates: [
          {
            content: {
              parts: [{ thought: true, text: "ignore" }, { text: "Demo" }],
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const response = await ask(
      new Request("https://local.test/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lang: "en",
          question: "Why?",
          context: { symbol: "XAU/USD" },
        }),
      }),
    );
    expect(await response.json()).toEqual({ answer: "Demo" });
    expect(fetch.mock.calls[0][0]).not.toContain("test-secret");
    expect(fetch.mock.calls[0][1].body).toContain("XAU/USD");
  });
});
