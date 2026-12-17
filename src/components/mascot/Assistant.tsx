"use client";
import { useState } from "react";
import { Send, X, LoaderCircle } from "lucide-react";
import { useApp, choose } from "@/store/useApp";
import { Button } from "../ui/button";
import type { Analysis } from "@/engine/types";
import type { Candle, ExplainEvent } from "@/engine/core/types";
import { explain } from "@/engine/explain/explainer";
import { glossary } from "@/content/glossary";
import { getProviderStatus } from "@/data/providers";
export function BotFace() {
  return (
    <svg width="42" height="42" viewBox="0 0 48 48" aria-hidden>
      <path d="M24 12V5" stroke="#bfcfff" strokeWidth="2" />
      <circle cx="24" cy="5" r="3" fill="#44e2ff" />
      <rect x="3" y="19" width="42" height="13" rx="5" fill="#78bcff" />
      <rect x="6" y="10" width="36" height="30" rx="13" fill="#edf1ff" />
      <rect x="10" y="15" width="28" height="19" rx="9" fill="#171e45" />
      <path d="M18 22v4m12-4v4" stroke="#6df6ff" strokeWidth="3" strokeLinecap="round" />
      <path d="M21 28q3 3 6 0" stroke="#b5a4ff" strokeWidth="2" fill="none" />
    </svg>
  );
}
export function Assistant({
  a,
  event,
  bars,
  open,
  toggle,
}: {
  a: Analysis;
  event?: ExplainEvent;
  bars: Candle[];
  open: boolean;
  toggle: (b: boolean) => void;
}) {
  const { lang, level, symbol, tf } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [thread, set] = useState<{ q: string; r: string }[]>([]),
    [q, type] = useState(""),
    [busy, wait] = useState(false);
  const current = event
    ? explain(event, lang, level).body
    : t("Mình đang quan sát nến cùng bạn.", "Let’s inspect this chart together.");
  async function ask(question: string) {
    if (!question.trim() || busy) return;
    type("");
    wait(true);
    const key = question.toLowerCase();
    const term = glossary
      .filter((g) => key.includes(g.term[lang].toLowerCase()))
      .sort((x, y) => y.term[lang].length - x.term[lang].length)[0];
    const unmet = a.checklist
      .filter((k) => !k.passed)
      .map((k) => k.explain[lang])
      .join(" ");
    let r = /sell|buy|bán|mua/i.test(key)
      ? a.setup
        ? t("Kịch bản hiện tại là ", "The current setup is ") +
          a.setup.side +
          ". " +
          a.setup.checklist
            .filter((k) => k.passed)
            .map((k) => k.explain[lang])
            .join(" ")
        : t("Chưa có tín hiệu đủ điều kiện. ", "No qualified setup yet. ") + unmet
      : (term?.definition[lang] ?? current);
    try {
      if ((await getProviderStatus()).gemini) {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            lang,
            context: {
              symbol,
              tf,
              candles: bars.slice(-10),
              event,
              observations: a.observations.slice(0, 8),
              setup: a.setup,
              checklist: a.checklist.slice(0, 10),
            },
          }),
        });
        if (res.ok) r = (await res.json()).answer;
        else
          r =
            t("Gemini chưa phản hồi. Giải thích tại máy: ", "Gemini unavailable. Local explanation: ") +
            r;
      }
    } catch {
      r = t("Đang dùng từ điển ngoại tuyến. ", "Using offline guidance. ") + r;
    }
    set((h) => [...h.slice(-8), { q: question, r }]);
    wait(false);
  }
  return (
    <div className="assistant">
      {open ? (
        <div className="chat glass">
          <div className="flex gap-2 items-center">
            <BotFace />
            <b>Mentor</b>
            <Button className="ml-auto" size="icon" variant="ghost" onClick={() => toggle(false)}>
              <X />
            </Button>
          </div>
          <div
            className="chatHistory scroll"
            ref={(el) => {
              if (el) el.scrollTop = el.scrollHeight;
            }}
          >
            <p>{current}</p>
            {thread.map(({ q, r }, i) => (
              <div key={i}>
                <b className="violet">{q}</b>
                <p>{r}</p>
              </div>
            ))}
          </div>
          <button className="badge" onClick={() => ask(t("Tại sao chưa SELL?", "Why no SELL?"))}>
            {t("Tại sao chưa SELL?", "Why no SELL?")}
          </button>
          <form
            className="flex items-center gap-2 mt-2"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(q);
            }}
          >
            <input
              maxLength={1500}
              className="flex-1"
              value={q}
              onChange={(e) => type(e.target.value)}
              placeholder={t("Hỏi về nến này…", "Ask about this bar…")}
            />
            <Button size="icon" disabled={busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Send />}
            </Button>
          </form>
        </div>
      ) : (
        <button className="bot" aria-label="Mentor" onClick={() => toggle(true)}>
          <BotFace />
        </button>
      )}
    </div>
  );
}
