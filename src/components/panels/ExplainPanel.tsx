"use client";
import { useState } from "react";
import { Sparkles, Crosshair, ArrowUpRight, ArrowDownRight, Info } from "lucide-react";
import Link from "next/link";
import { useApp, choose } from "@/store/useApp";
import { glossary, type GlossaryEntry } from "@/content/glossary";
import type { Analysis, TradeSetup } from "@/engine/types";
import type { ExplainEvent } from "@/engine/core/types";
import { clock } from "@/lib/utils";
import { explain } from "@/engine/explain/explainer";
import { Modal } from "../ui/dialog";
import { TradeCard, type CardActions } from "./TradeCard";
import { Checklist } from "./Checklist";
function Annotated({ text }: { text: string }) {
  const { lang, level } = useApp();
  const [entry, show] = useState<GlossaryEntry>();
  if (level === "pro") return <>{text}</>;
  const words = glossary.map((g) => g.term[lang]).sort((a, b) => b.length - a.length);
  const re = new RegExp(
    "(?<![\\p{L}0-9])(" +
      words.map((s) => s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&")).join("|") +
      ")(?![\\p{L}0-9])",
    "giu",
  );
  return (
    <>
      {text.split(re).map((part, i) => {
        const g =
          i % 2 === 1 ? glossary.find((g) => g.term[lang].toLowerCase() === part.toLowerCase()) : null;
        return g ? (
          <button className="term" key={i} title={g.definition[lang]} onClick={() => show(g)}>
            {part}
          </button>
        ) : (
          part
        );
      })}
      {entry && (
        <Modal open title={entry.term[lang]} onClose={() => show(undefined)}>
          <p className="mb-4 leading-relaxed">{entry.definition[lang]}</p>
          <Link href={"/learn/" + entry.lesson} className="violet">
            {lang === "vi" ? "Xem bài học" : "View lesson"} →
          </Link>
        </Modal>
      )}
    </>
  );
}
export function ExplainPanel({
  analysis: a,
  events,
  focus,
  plan,
  ...actions
}: {
  analysis: Analysis;
  events: ExplainEvent[];
  focus: (t: number) => void;
  plan?: TradeSetup;
} & CardActions) {
  const { lang, level, displays } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [tab, change] = useState(0);
  const selected = tab === 0 && !displays.includes("timeline") ? 2 : tab;
  return (
    <aside className="explainPanel" data-tour="explain">
      <div className="sideTitle">
        <Sparkles size={17} />
        {t("Giải thích", "Insights")}
        <span className="ml-auto badge">{t("Theo nến", "Bar by bar")}</span>
      </div>
      <div className="tabs">
        {[t("Diễn biến", "Timeline"), "Trade Card", t("Hợp lưu", "Checklist")].map((text, i) =>
          i || displays.includes("timeline") ? (
            <button className={selected === i ? "active" : ""} key={i} onClick={() => change(i)}>
              {text}
            </button>
          ) : null,
        )}
      </div>
      <div className="scroll flex-1">
        {selected === 0 && (
          <div className="timeline">
            {!events.length && (
              <div className="muted text-sm p-4">
                {t(
                  "Chờ nến mới. Bật một phương pháp để xem lời giải.",
                  "Waiting for events. Enable a method for commentary.",
                )}
              </div>
            )}
            {events
              .slice(-50)
              .reverse()
              .map((e, i) => {
                const { title, body, at } = explain(e, lang, level),
                  color = e.side === "BUY" ? "positive" : e.side ? "negative" : "violet";
                return (
                  <article key={e.time + e.type + i} className="event">
                    <div className={"dot " + color}>
                      {e.side === "BUY" ? <ArrowUpRight /> : e.side ? <ArrowDownRight /> : <Info />}
                    </div>
                    <button
                      className="eventTime"
                      onClick={() => focus(e.time)}
                      title={t("Tìm nến", "Locate bar")}
                    >
                      <time>{clock(e.time)}</time>
                      <span>{at}</span>
                      <Crosshair size={12} />
                    </button>
                    <b className={color}>{title}</b>
                    <div className="eventCopy">
                      <Annotated text={body} />
                    </div>
                  </article>
                );
              })}
          </div>
        )}
        {selected === 1 &&
          (plan ? (
            <TradeCard {...actions} setup={plan} />
          ) : (
            <div className="muted p-4">
              {t(
                "Chưa có tín hiệu. Kiểm tra điều kiện còn thiếu trong tab Hợp lưu.",
                "No setup yet. Review missing conditions on the Checklist tab.",
              )}
            </div>
          ))}
        {selected === 2 && <Checklist analysis={a} />}
      </div>
    </aside>
  );
}
