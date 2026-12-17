"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { LoaderCircle, Eye, EyeOff, X, RotateCcw } from "lucide-react";
import { presets } from "@/engine/confluence/presets";
import { useApp, choose } from "@/store/useApp";
import type { Analysis, Input, Strategy } from "@/engine/types";
import type { ExplainEvent, Timeframe } from "@/engine/core/types";
import { methods } from "@/engine/methods";
import { sessionMethods } from "@/engine/confluence";
import { EngineClient } from "@/lib/worker";
import { alertEvent, unlock } from "@/lib/alerts";
import { useMarket } from "@/data/useMarket";
import { tfSeconds } from "@/data/sampleGenerator";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import ChartContainer, { type ChartHandle } from "@/components/chart/ChartContainer";
import { MarketBar } from "@/components/panels/MarketBar";
import { MethodPanel } from "@/components/panels/MethodPanel";
import { ExplainPanel } from "@/components/panels/ExplainPanel";
import { TradeCard } from "@/components/panels/TradeCard";
import { ReplayControls } from "@/components/panels/ReplayControls";
import { TradeDock } from "@/components/panels/TradeDock";
import { Tour } from "@/components/panels/Tour";
import { useSession } from "@/components/panels/useSession";
import { Assistant } from "@/components/mascot/Assistant";
import { ChartQuiz } from "@/components/panels/ChartQuiz";
import { explain } from "@/engine/explain/explainer";
import { price } from "@/lib/utils";
import "./trade.css";

const blank: Analysis = {
  drawings: [],
  events: [],
  observations: [],
  atr: 0,
  trend: "sideways",
  bias: "BUY",
  score: 0,
  checklist: [],
};
function Workspace({
  live,
  toggle,
  example,
  question,
  start,
  loadDate,
}: {
  live: boolean;
  toggle: (v: boolean) => void;
  example: string;
  question: string;
  start?: number;
  loadDate: (time: number) => void;
}) {
  const { symbol, tf, strategy, lang, level, light, hidden, displays, provider, set, toured, award } =
      useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const market = useMarket(live, start);
  const { candles, partial, busy, error } = market;
  const chart = useRef<ChartHandle>(null);
  const storage = useMemo(() => {
    if (!candles.length || example || question || (live && provider === "sample")) return "";
    const feed =
      provider === "csv"
        ? [candles[0].time, candles.at(-1)?.time, candles[0].open, candles.at(-1)?.close].join("-")
        : "";
    return ["tm-session", provider, symbol, tf, live, feed || start || ""].join(":");
  }, [candles, example, question, live, provider, symbol, tf, start]);
  const session = useSession(chart, storage);
  const { book, balance } = session;
  const [cursor, jump] = useState(-1),
    [running, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [searching, search] = useState(false);
  const [left, showLeft] = useState(true),
    [right, showRight] = useState(true),
    [drawer, slide] = useState("");
  const [assistant, chat] = useState(false),
    [popup, showPopup] = useState(false),
    [resetPrompt, askReset] = useState(false),
    [branch, fork] = useState(0);
  const [quiz, ask] = useState(question),
    [guess, pick] = useState<number>();
  const [range, setRange] = useState<{ from: number; to: number }>();
  const [analysis, render] = useState(blank),
    [marks, mark] = useState<number[]>([]),
    [history, record] = useState<ExplainEvent[]>([]);
  const [processed, done] = useState(-1);
  const index = live ? candles.length - 1 : Math.min(cursor, candles.length - 1);
  const bar = candles[index];
  const executionBar = live && partial && bar && partial.time > bar.time ? partial : bar;
  const engine = useRef<EngineClient | null>(null),
    scanner = useRef<EngineClient | null>(null);
  const previous = useRef(-1),
    lastStrategy = useRef<Strategy | undefined>(undefined),
    handled = useRef(-1);
  const visible = strategy.enabled.includes("volumeProfile") ? range : undefined;
  const input = useMemo<Input>(
    () => ({ symbol, timeframe: tf, strategy, visible }),
    [symbol, tf, strategy, visible],
  );
  const prefix = useMemo(() => candles.slice(0, index + 1), [candles, index]);
  const displayed = useMemo(
    () => (partial && bar && partial.time > bar.time ? [...prefix, partial] : prefix),
    [prefix, partial, bar],
  );
  const rewinding = index < previous.current;
  const position = rewinding ? undefined : book.position;
  const ready = processed === index && !!bar;
  const a = ready ? analysis : blank;
  const plan = rewinding ? undefined : (position?.setup ?? book.pending ?? a.setup);
  const events = useMemo(
    () =>
      [...history, ...book.log].filter((e) => bar && e.time <= bar.time).sort((x, y) => x.time - y.time),
    [history, book.log, bar],
  );
  const latest = events.at(-1);
  const muted = !!quiz;
  const nextMode = (v: boolean) => {
    if (v && index >= candles.length - 1) return;
    if (
      v &&
      a.setup &&
      !quiz &&
      !position &&
      !book.pending &&
      useApp.getState().auto &&
      !book.log.some((e) => e.time === bar.time && e.type === "trade.cancel")
    )
      session.follow(a.setup);
    unlock();
    play(v);
  };
  const updateRange = useCallback(
    (r: { from: number; to: number }) => setRange((q) => (q?.from === r.from && q?.to === r.to ? q : r)),
    [],
  );
  useEffect(() => {
    engine.current = new EngineClient();
    return () => {
      engine.current?.dispose();
      scanner.current?.dispose();
    };
  }, []);
  const seek = useCallback(
    (target: number) => {
      const k = Math.max(0, Math.min(candles.length - 1, target));
      play(false);
      showPopup(false);
      chart.current?.reset();
      jump(k);
    },
    [candles],
  );
  function scan(start: number, method?: string) {
    if (scanner.current) {
      scanner.current.dispose();
      scanner.current = null;
      search(false);
      return;
    }
    const client = new EngineClient();
    scanner.current = client;
    search(true);
    play(false);
    client
      .run({ type: "search", input: { ...input, visible: undefined }, candles, start, method })
      .then((k) => {
        if (scanner.current !== client) return;
        if (k >= 0) seek(k);
        else
          toast.info(
            t("Không còn tín hiệu phù hợp trong đoạn này.", "No more matching signals in this range."),
          );
      })
      .catch((e) => {
        if (e.message !== "Cancelled") toast.error(e.message);
      })
      .finally(() => {
        if (scanner.current === client) {
          search(false);
          scanner.current = null;
        }
        client.dispose();
      });
  }
  const remember = useCallback(
    (time: number) => {
      if (!storage) return;
      try {
        localStorage.setItem(storage, String(time));
      } catch {
        /* Session remains usable in memory. */
      }
    },
    [storage],
  );
  const init = useRef(false);
  useEffect(() => {
    if (busy || !candles.length || init.current || session.restoredTime === undefined) return;
    init.current = true;
    // Replay may have stepped back and been reloaded before the worker caught the book up.
    // The saved cursor wins and the book is rewound to it, as the interrupted analysis would have done.
    const cursor = live ? 0 : (session.restoredCursor ?? 0);
    if (cursor && cursor < session.restoredTime) session.rewind(cursor);
    const startAt = cursor || session.restoredTime || start || 0;
    const savedIndex = candles.findLastIndex((c) => c.time <= startAt);
    const k = startAt
      ? Math.max(0, savedIndex)
      : Math.max(0, Math.floor((candles.length - 1) * 0.62) - 1);
    if (!live) jump(k);
    if (live && session.restoredTime && savedIndex < candles.length - 1)
      session.process(candles.slice(savedIndex + 1), input, candles);
    if (example || question) scan(k, question && question !== "trend" ? undefined : example);
    // A lesson seeks once, never on subsequent changes of indicators or cursor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles, busy, session.restoredTime]);
  const liveEvents = useRef(new Set<number>());
  useEffect(() => {
    if (!bar || !engine.current || !init.current) return;
    let active = true;
    const old = previous.current;
    const changed = lastStrategy.current !== strategy;
    const stepped = old === index - 1 && old >= 0 && !changed;
    const historyLength = stepped || (old === index && !changed) ? 0 : 32;
    const longWindow =
      !!strategy.higher ||
      !!strategy.conditions?.length ||
      strategy.enabled.some(
        (m) => m === "volumeProfile" || m === "anchoredVwap" || sessionMethods.includes(m),
      );
    const offset = longWindow ? 0 : Math.max(0, prefix.length - 400 - historyLength);
    const sent = offset ? prefix.slice(offset) : prefix;
    // The book only catches up once the worker answers. Persist the earliest candle it can be
    // reconciled to right away, so a reload in between cannot land on a later candle.
    if (!live && old >= 0 && candles[Math.min(old, index)])
      remember(candles[Math.min(old, index)].time);
    engine.current
      .run({ type: "analyze", input, candles: sent, history: historyLength })
      .then(({ a: result, marks: newMarks }) => {
        if (!active) return;
        if (old > index) {
          session.rewind(bar.time);
          handled.current = -1;
          fork((i) => i + 1);
          chat(false);
        } else if (old >= 0 && old < index)
          session.process(candles.slice(old + 1, index + 1), input, prefix);
        const priorEvents = (list: ExplainEvent[]) =>
          changed || (!stepped && old !== index) ? [] : list.filter((e) => e.time < bar.time);
        record((list) => [...priorEvents(list), ...result.events].slice(-90));
        mark((existing) =>
          Array.from(
            new Set([
              ...(changed ? [] : existing.filter((i) => i < index)),
              ...newMarks.map((k) => k + offset),
            ]),
          ),
        );
        previous.current = index;
        lastStrategy.current = strategy;
        render(result);
        done(index);
        const settings = useApp.getState();
        remember(bar.time);
        const fresh = old < index && old >= 0 && !changed && !quiz;
        if (fresh) {
          const hit = result.events.find(
            (e) =>
              e.time === bar.time &&
              (e.type.startsWith("zone.approach") ||
                e.type === "zone.touch" ||
                e.type === "supply.test" ||
                e.type === "ob.touch"),
          );
          if (hit && !liveEvents.current.has(bar.time) && (live || settings.sound)) alertEvent(hit);
          if (result.setup && !session.current.current.position && handled.current !== bar.time) {
            handled.current = bar.time;
            const signal = result.events.find((e) => e.type === "signal.ready" && e.time === bar.time);
            if (signal && (live || settings.sound)) alertEvent(signal);
            if (settings.auto) session.follow(result.setup);
            if (settings.pauseOnSignal && !live) play(false);
            if (settings.displays.includes("card") && (settings.pauseOnSignal || live)) showPopup(true);
          }
        }
      })
      .catch((e) => {
        if (active && e.message !== "Cancelled") {
          toast.error(e.message);
          play(false);
        }
      });
    return () => {
      active = false;
    };
    // Only a closed candle, a method setting or a changed profile window can schedule analysis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, prefix, index, session.restoredTime]);
  useEffect(() => {
    if (!live || !partial || liveEvents.current.has(partial.time)) return;
    const zone = analysis.drawings.find(
      (d) =>
        d.type === "zone" &&
        d.points.length >= 2 &&
        partial.low <= Math.max(d.points[0].price, d.points[1].price) &&
        partial.high >= Math.min(d.points[0].price, d.points[1].price),
    );
    if (zone) {
      liveEvents.current.add(partial.time);
      alertEvent({
        type: "zone.touch",
        text: zone.detail,
        time: partial.time,
        data: { price: partial.close },
      });
    }
  }, [live, partial, analysis]);
  useEffect(() => {
    if (!running || live || !ready || quiz || searching) return;
    if (index >= candles.length - 1) {
      play(false);
      return;
    }
    const id = setTimeout(() => jump((i) => i + 1), 1000 / speed);
    return () => clearTimeout(id);
  }, [index, running, ready, speed, live, candles.length, quiz, searching]);
  useEffect(() => {
    if (!live) showPopup(false);
  }, [index, live]);
  useEffect(() => {
    const unsubscribe = useApp.subscribe((s, prev) => {
      if (
        (s.strategy !== prev.strategy || s.auto !== prev.auto) &&
        session.current.current.pending &&
        bar
      )
        session.skip(bar);
    });
    return unsubscribe;
  }, [session, bar]);
  useEffect(() => {
    if (!live) play(false);
    showPopup(false);
    handled.current = -1;
    scanner.current?.dispose();
    scanner.current = null;
    search(false);
  }, [strategy, live]);
  function focus(time: number) {
    slide("");
    chart.current?.focus(time);
  }
  const actions = {
    filled: !!position,
    ask: () => {
      showPopup(false);
      chat(true);
    },
    follow: () => {
      if (plan && !position) {
        session.follow(plan);
        showPopup(false);
        nextMode(true);
      }
    },
    skip: () => {
      if (bar) session.skip(bar);
      showPopup(false);
    },
  };
  const narrow = () => window.matchMedia("(max-width: 1023px)").matches;
  const presentation = position?.setup ? { ...position.setup, sl: position.sl } : plan;
  return (
    <main className="tradePage">
      <MarketBar
        live={live}
        quiz={muted}
        toggle={toggle}
        toggleLeft={() => (narrow() ? slide("left") : showLeft(!left))}
        toggleRight={() => (narrow() ? slide("right") : showRight(!right))}
      />
      <div className="workbench">
        {drawer && <button className="drawerShade" aria-label="Close" onClick={() => slide("")} />}
        <div
          className={
            "panelSlot leftSlot " + (!left ? "collapsed " : "") + (drawer === "left" ? "drawer" : "")
          }
        >
          <MethodPanel />
        </div>
        <div className="chartColumn">
          <div className="chartTop">
            <div className="flex items-center gap-2">
              <span className={"statusLight " + (live ? "isLive" : "")} />
              {provider === "sample"
                ? t("Dữ liệu mô phỏng", "Synthetic data")
                : provider.toUpperCase()}{" "}
              · {live ? "LIVE" : "REPLAY"}
            </div>
            <span className="numeral chartPrice">
              {bar ? price((partial ?? bar).close, symbol) : "—"}
            </span>
            <span className="chartTrend">
              {muted
                ? "Quiz"
                : a.trend === "up"
                  ? t("Xu hướng tăng", "Uptrend")
                  : a.trend === "down"
                    ? t("Xu hướng giảm", "Downtrend")
                    : t("Đi ngang", "Range")}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto"
              title={t("Ẩn / hiện phân tích", "Toggle analysis")}
              onClick={() => set({ hidden: !hidden })}
            >
              {hidden ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          {error && (
            <div className="errorRow">
              {error}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  init.current = false;
                  market.retry();
                }}
              >
                <RotateCcw />
                {t("Thử lại", "Retry")}
              </Button>
              {!!start && (
                <Button size="sm" onClick={() => loadDate(0)}>
                  {t("Về dữ liệu mới nhất", "Latest history")}
                </Button>
              )}
            </div>
          )}
          <div className="mainChart" data-tour="chart">
            {busy ? (
              <div className="flex items-center justify-center h-full">
                <LoaderCircle className="animate-spin violet" />
              </div>
            ) : (
              <ChartContainer
                ref={chart}
                candles={displayed}
                symbol={symbol}
                timeframe={tf}
                lang={lang}
                level={level}
                light={light}
                hidden={hidden || muted}
                drawings={rewinding ? [] : analysis.drawings}
                setup={!muted && (!position || position.auto) ? presentation : undefined}
                onToggle={() => set({ hidden: !hidden })}
                onScore={(score) => award("draw", Math.round(score / 5))}
                onRange={updateRange}
                manual={
                  position && !position.auto
                    ? {
                        entry: position.entry,
                        sl: position.sl,
                        tp: position.tp1,
                        side: position.side,
                        time: position.time,
                      }
                    : undefined
                }
                onMove={(sl, tp) => session.move(sl, tp, executionBar.time)}
                onPick={quiz && quiz !== "trend" ? (v) => pick(v) : undefined}
                bubble={
                  latest && displays.includes("bubble")
                    ? {
                        time: latest.time,
                        price: Number(latest.data.price),
                        text: explain(latest, lang, level).title,
                      }
                    : undefined
                }
              />
            )}
          </div>
          {quiz && ready && !searching && (
            <ChartQuiz
              key={quiz}
              type={quiz}
              a={a}
              bar={bar}
              guess={guess}
              finish={() => {
                ask("");
                nextMode(true);
              }}
            />
          )}
          {!live && !quiz && (
            <ReplayControls
              candles={candles}
              index={index}
              running={running}
              play={nextMode}
              seek={seek}
              speed={speed}
              setSpeed={setSpeed}
              next={() => scan(index + 1)}
              searching={searching}
              marks={marks}
              loadDate={loadDate}
            />
          )}
          {bar && !quiz && !rewinding && (
            <TradeDock
              position={position}
              history={book.history}
              pending={!!book.pending}
              balance={balance}
              close={() => session.close(executionBar)}
              manual={(side) => {
                play(false);
                session.manual(input, a, executionBar, side);
              }}
              reset={() => askReset(true)}
            />
          )}
        </div>
        <div
          className={
            "panelSlot rightSlot " + (!right ? "collapsed " : "") + (drawer === "right" ? "drawer" : "")
          }
        >
          {quiz ? (
            <p className="p-5 muted">
              {t("Hoàn thành bài tập để xem lời giải.", "Finish the exercise to see explanations.")}
            </p>
          ) : (
            <ExplainPanel analysis={a} events={events} focus={focus} plan={plan} {...actions} />
          )}
          {drawer === "right" && (
            <button className="closeSheet" onClick={() => slide("")}>
              <X size={18} />
            </button>
          )}
        </div>
      </div>
      {popup && plan && !position && (
        <Modal title={t("Tín hiệu mô phỏng", "Simulated setup")} open onClose={() => showPopup(false)}>
          <TradeCard {...actions} setup={plan} />
        </Modal>
      )}
      <Modal
        open={resetPrompt}
        title={t("Đặt lại tài khoản demo?", "Reset demo account?")}
        onClose={() => askReset(false)}
      >
        <p className="mb-4">
          {t(
            "Kết thúc phiên và đưa vốn về 10.000 USD. Lịch sử trong nhật ký vẫn được giữ.",
            "End this session and restore $10,000. Existing journal entries are preserved.",
          )}
        </p>
        <Button
          onClick={() => {
            play(false);
            if (position) session.close(executionBar);
            session.reset();
            set({ capital: 10000 });
            askReset(false);
          }}
        >
          Reset
        </Button>
      </Modal>
      {(assistant || displays.includes("assistant")) && !quiz && !rewinding && (
        <Assistant key={branch} a={a} event={latest} bars={prefix} open={assistant} toggle={chat} />
      )}
      {!toured && !quiz && !busy && bar && <Tour />}
    </main>
  );
}
function Trade() {
  const params = useSearchParams();
  const { provider, symbol, tf, set, strategy } = useApp();
  const [live, change] = useState(false),
    [initialized, init] = useState(false);
  const method = params.get("method") ?? "",
    question = params.get("quiz") ?? "";
  useEffect(() => {
    const selected = methods.find((m) => m.id === method);
    if (selected || question) {
      const chosen =
        question && question !== "trend"
          ? presets[0]
          : selected
            ? { ...presets[0], id: "lesson", name: selected.name, enabled: [selected.id], required: 1 }
            : presets[0];
      set({ strategy: chosen, provider: "sample", symbol: "XAU/USD", tf: "M15", hidden: false });
    }
    init(true);
  }, [method, question, set]);
  useEffect(() => {
    if (provider === "csv") change(false);
    if (strategy.higher && tfSeconds[strategy.higher as Timeframe] <= tfSeconds[tf])
      set({ strategy: { ...strategy, higher: "" } });
  }, [tf, provider, strategy, set]);
  const windows = useApp((s) => s.replayWindows);
  const feed = [provider, symbol, tf].join("/");
  const start = live ? undefined : windows[feed] || undefined;
  if (!initialized) return null;
  return (
    <Workspace
      key={[feed, live, question, method, start].join("/")}
      live={live}
      toggle={change}
      example={method}
      question={question}
      start={start}
      loadDate={(at) => set({ replayWindows: { ...windows, [feed]: at } })}
    />
  );
}
export default function Page() {
  return (
    <Suspense>
      <Trade />
    </Suspense>
  );
}
