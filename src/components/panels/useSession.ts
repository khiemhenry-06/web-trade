"use client";
import { useState, useRef, useCallback, useEffect, type RefObject } from "react";
import { toast } from "sonner";
import { advance, closePart, fill, manualTrade } from "@/engine/backtest/simulator";
import type { JournalEntry, Analysis, Input, TradeSetup, Position } from "@/engine/types";
import type { Side, Candle } from "@/engine/core/types";
import type { ChartHandle } from "@/components/chart/ChartContainer";
import { captureSnapshot } from "@/components/chart/snapshot";
import { useApp, choose } from "@/store/useApp";
import { db, type Book } from "@/lib/db";
import { alertEvent } from "@/lib/alerts";
import { L } from "@/engine/core/utils";

const initial = (): Book => ({ history: [], log: [] });
function push(book: Book, bar: Candle, type: string, vi: string, en: string) {
  book.log = [...book.log, { time: bar.time, type, text: L(vi, en), data: { price: bar.close } }].slice(
    -100,
  );
}
export function useSession(chart: RefObject<ChartHandle | null>, key: string) {
  const [book, render] = useState<Book>(initial);
  const current = useRef(book),
    snapshots = useRef(new Map<number, Book>()),
    session = useRef("");
  // `time` is the latest saved state, `cursor` the Replay position written by the trade page.
  const [loaded, restore] = useState<{ key: string; time: number; cursor: number }>();
  const restoredTime = loaded?.key === key ? loaded.time : undefined;
  const restoredCursor = loaded?.key === key ? loaded.cursor : undefined;
  const failed = useRef(false);
  const { capital, lang, award } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const update = useCallback(
    (b: Book, time: number) => {
      current.current = b;
      snapshots.current.set(time, b);
      render(b);
      if (key)
        void db.sessions
          .put({ key, session: session.current, book: b, time, snapshots: snapshots.current })
          .catch(() => {
            if (!failed.current) toast.error("IndexedDB · Không lưu được phiên / Session not saved");
            failed.current = true;
          });
    },
    [key],
  );
  const save = useCallback(
    (p: Position, first = false, snapshot?: string) => {
      const row: JournalEntry = { ...p, sessionId: session.current };
      if (first) row.image = snapshot ?? chart.current?.screenshot();
      if (p.closed) row.exitImage = snapshot ?? chart.current?.screenshot();
      db.transaction("rw", db.journal, async () => {
        const existing = await db.journal.get(row.id);
        // Keep user annotations and entry image, but never merge future execution state on rewind.
        await db.journal.put({
          note: existing?.note,
          tags: existing?.tags,
          emotion: existing?.emotion,
          image: existing?.image,
          ...row,
        });
      }).catch(() =>
        toast.error(
          "IndexedDB · " +
            (useApp.getState().lang === "vi" ? "Không lưu được lệnh" : "Unable to save trade"),
        ),
      );
    },
    [chart],
  );
  const reset = useCallback(() => {
    session.current = crypto.randomUUID();
    snapshots.current.clear();
    current.current = initial();
    render(current.current);
    if (key) {
      void db.sessions.delete(key);
      localStorage.removeItem(key);
    }
  }, [key]);
  useEffect(() => {
    let active = true;
    session.current = crypto.randomUUID();
    if (!key) {
      restore({ key, time: 0, cursor: 0 });
      return;
    }
    db.sessions
      .get(key)
      .then((row) => {
        if (!active) return;
        if (row) {
          session.current = row.session;
          snapshots.current = row.snapshots;
          current.current = row.book;
          render(row.book);
        }
        const cursor = Number(localStorage.getItem(key)) || 0;
        restore({ key, time: Math.max(row?.time ?? 0, cursor), cursor });
      })
      .catch(() => {
        if (active) restore({ key, time: 0, cursor: 0 });
      });
    return () => {
      active = false;
    };
  }, [key]);
  const rewind = useCallback(
    (time: number) => {
      const known = [...snapshots.current.keys()].filter((k) => k <= time).sort((a, b) => b - a);
      const restored = { ...(snapshots.current.get(known[0]) ?? initial()) };
      for (const k of snapshots.current.keys()) if (k > time) snapshots.current.delete(k);
      // Rewinding forks an already-completed trade. The original journal and its notes stay intact.
      const original = restored.position;
      const previous = current.current.position;
      if (previous && previous.id !== original?.id)
        void db.journal.update(previous.id, { archived: true });
      if (original && original.id === previous?.id) save(original);
      if (original && original.id !== previous?.id) {
        const fork = { ...original, id: crypto.randomUUID() };
        restored.position = fork;
        void db.transaction("rw", db.journal, async () => {
          const prior = await db.journal.get(original.id);
          await db.journal.put({ ...fork, image: prior?.image, sessionId: session.current });
        });
      }
      update(restored, time);
    },
    [update, save],
  );
  const finalize = useCallback(
    (b: Book, p: Position, snapshot?: string) => {
      b.position = undefined;
      b.history = [...b.history, p];
      save(p, false, snapshot);
      if (p.profit > 0) {
        award("win", 15);
        void import("canvas-confetti").then(({ default: confetti }) =>
          confetti({ particleCount: 42, spread: 64, disableForReducedMotion: true }),
        );
      }
      if (b.history.length >= 3 && b.history.slice(-3).every((t) => t.r < 0))
        toast.warning(
          useApp.getState().lang === "vi"
            ? "Ba lệnh thua liên tiếp. Hãy nghỉ một chút."
            : "Three losses in a row. Consider a break.",
        );
    },
    [award, save],
  );
  const process = useCallback(
    (bars: Candle[], input: Input, known: Candle[]) => {
      const settings = useApp.getState();
      for (const bar of bars) {
        const b = { ...current.current };
        if (!b.pending && !b.position) break;
        const snapshot = (atOpen = false) => {
          const i = known.findLastIndex((c) => c.time === bar.time);
          const prior = known.slice(Math.max(0, i - 99), i);
          const last = atOpen
            ? { ...bar, close: bar.open, high: bar.open, low: bar.open, volume: 0 }
            : bar;
          return captureSnapshot([...prior, last], input.symbol, input.timeframe, settings.light);
        };
        if (b.pending && bar.time > b.pending.time) {
          const risk =
            ((settings.capital + b.history.reduce((sum, p) => sum + p.profit, 0)) * settings.risk) / 100;
          b.position = fill(input, b.pending, bar, risk, crypto.randomUUID());
          b.pending = undefined;
          if (b.position) {
            push(
              b,
              bar,
              "trade.fill",
              "Khớp " + b.position.side + " tại " + bar.open + ".",
              "Filled " + b.position.side + " at " + bar.open + ".",
            );
            save(b.position, true, snapshot(true));
            award("trade", 5);
          } else
            push(
              b,
              bar,
              "trade.cancel",
              "Giá mở đã vượt mức dừng hoặc vốn không đủ.",
              "The open crossed the stop or capital is insufficient.",
            );
        }
        if (b.position) {
          const res = advance(b.position, bar);
          b.position = res.position;
          if (res.events.length) b.log = [...b.log, ...res.events].slice(-100);
          for (const e of res.events)
            if (e.type.startsWith("trade.tp") || e.type === "trade.stop" || e.type === "trade.closed")
              alertEvent(e);
          if (b.position.closed) finalize(b, b.position, snapshot());
          else if (res.events.length || b.position.sl !== current.current.position?.sl) save(b.position);
        }
        if (
          b.log !== current.current.log ||
          b.pending !== current.current.pending ||
          b.position?.sl !== current.current.position?.sl
        )
          update(b, bar.time);
      }
    },
    [update, finalize, award, save],
  );
  function follow(s: TradeSetup) {
    const b = current.current;
    if (!b.position) update({ ...b, pending: s }, s.time);
  }
  function skip(bar: Candle) {
    const b = { ...current.current, pending: undefined };
    push(b, bar, "trade.cancel", "Đã bỏ qua kịch bản này.", "This setup was skipped.");
    update(b, bar.time);
  }
  const balance = capital + book.history.reduce((sum, p) => sum + p.profit, 0);
  function manual(input: Input, a: Analysis, bar: Candle, side: Side) {
    if (balance <= 0) {
      toast.error(t("Hết vốn mô phỏng", "No remaining demo funds"));
      return;
    }
    const p = manualTrade(
      input,
      a,
      bar,
      side,
      (balance * useApp.getState().risk) / 100,
      crypto.randomUUID(),
    );
    const b = { ...current.current, position: p, pending: undefined };
    push(b, bar, "trade.fill", p.reasons[0].vi, p.reasons[0].en);
    update(b, bar.time);
    save(p, true);
    award("trade", 5);
  }
  function move(sl: number, tp: number, time: number) {
    const p = current.current.position;
    if (
      !p ||
      p.auto ||
      sl <= 0 ||
      tp <= 0 ||
      (p.side === "BUY" ? sl >= p.entry || tp <= p.entry : sl <= p.entry || tp >= p.entry)
    )
      return;
    const rr = Math.abs((tp - p.entry) / (sl - p.entry)),
      grade = Math.min(100, Math.round((p.baseGrade ?? 0) * 0.8 + (rr >= 2 ? 20 : rr * 10)));
    const adjusted = {
      ...p,
      initialSL: p.time === time ? sl : p.initialSL,
      sl,
      tp1: tp,
      tp2: tp,
      tp3: tp,
      grade,
    };
    update({ ...current.current, position: adjusted }, time);
    save(adjusted);
  }
  function close(bar: Candle) {
    const b = { ...current.current };
    if (!b.position) {
      skip(bar);
      return;
    }
    const p = closePart(b.position, bar.close, bar.time, "close");
    push(
      b,
      bar,
      "trade.closed",
      "Chủ động đóng lệnh tại " + bar.close + " · " + p.r.toFixed(2) + "R.",
      "Closed manually at " + bar.close + " · " + p.r.toFixed(2) + "R.",
    );
    finalize(b, p);
    update(b, bar.time);
  }
  return {
    book,
    balance,
    follow,
    skip,
    manual,
    move,
    close,
    process,
    rewind,
    reset,
    current,
    restoredTime,
    restoredCursor,
  };
}
