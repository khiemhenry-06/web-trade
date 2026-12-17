"use client";
import { useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  ArrowRight,
  BookA,
  ChartCandlestick,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { chapters, lessons } from "@/content/lessons";
import { glossary } from "@/content/glossary";
import { choose, useApp } from "@/store/useApp";
import { Button } from "@/components/ui/button";
import css from "./learn.module.css";

export function LessonReader({ index }: { index: number }) {
  const { lang, award, lessons: completed } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const [selected, select] = useState<number>();
  const lesson = lessons[index];
  const { slug, title, theory, example, question, method, quiz } = lesson;
  const correct = selected === lesson.answer;
  const next = lessons[index + 1];
  const done = completed.includes(slug);
  const words = glossary.filter((entry) => entry.lesson === slug);
  const challenge = {
    trend: t("Xác định xu hướng", "Identify the trend"),
    entry: t("Chọn điểm vào", "Pick an entry"),
    stop: t("Đặt mức dừng", "Choose a stop"),
  };
  function check(i: number) {
    if (selected !== undefined) return;
    select(i);
    if (i === lesson.answer) award("lesson", 25, slug);
  }
  return (
    <main className="page">
      <div className={css.reading}>
        <Link className="inline-flex gap-2 items-center muted mb-6 text-sm" href="/learn">
          <ArrowLeft size={16} />
          {t("Lộ trình học", "Learning path")}
        </Link>
        <div className={css.columns}>
          <article>
            <div className="eyebrow">
              {chapters[Math.floor(index / 4)][lang]} · {t("Bài", "Lesson")} {index + 1}/{lessons.length}
            </div>
            <h1>{title[lang]}</h1>
            <div className={css.details}>
              {done ? (
                <span className="positive">
                  <CheckCircle2 />
                  {t("Đã hoàn thành", "Completed")}
                </span>
              ) : (
                <span className="gold">
                  <Sparkles />
                  {t("+25 XP khi hoàn thành", "+25 XP on completion")}
                </span>
              )}
              {lesson.source && (
                <a href={lesson.source} className="muted" rel="noopener noreferrer" target="_blank">
                  {t("Đọc thêm", "Further reading")}
                  <ExternalLink />
                </a>
              )}
            </div>
            <div className={css.longform}>
              <ReactMarkdown>{theory[lang]}</ReactMarkdown>
            </div>
            <section className={css.example}>
              <h3 className="violet flex items-center gap-2">
                <Lightbulb size={18} />
                {t("Ví dụ minh họa", "Worked example")}
              </h3>
              <p className="mb-4 mt-2">{example[lang]}</p>
              <Button variant="secondary" asChild>
                <Link href={"/trade?lesson=" + slug + "&method=" + method}>
                  <ChartCandlestick />
                  {t("Xem trên chart", "View on chart")}
                </Link>
              </Button>
            </section>
            <section className={css.challenge}>
              <div className="eyebrow">
                <CircleHelp size={17} />
                {t("Tự kiểm tra", "Quick check")}
              </div>
              <h2>{question[lang]}</h2>
              <div className="mt-4 grid gap-2">
                {lesson.choices.map((choice, i) => (
                  <button
                    key={i}
                    disabled={selected !== undefined}
                    data-mark={selected === i ? (correct ? "right" : "wrong") : undefined}
                    className={css.answer}
                    onClick={() => check(i)}
                  >
                    <span className="numeral text-sm">{String.fromCharCode(65 + i)}</span>
                    {choice[lang]}
                    {selected === i &&
                      (correct ? (
                        <CheckCircle2 className="ml-auto" size={19} />
                      ) : (
                        <XCircle className="ml-auto" size={19} />
                      ))}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                {selected !== undefined && (
                  <p className="mt-3 leading-relaxed">
                    <b className={correct ? "positive" : "negative"}>
                      {correct
                        ? t("Chính xác! ", "Correct! ")
                        : t("Xem lại nhé. ", "Take another look. ")}
                    </b>
                    {lesson.feedback[lang]}
                  </p>
                )}
              </div>
              {selected !== undefined && !correct && (
                <Button size="sm" className="mt-3" variant="secondary" onClick={() => select(undefined)}>
                  <RotateCcw />
                  {t("Thử lại", "Try again")}
                </Button>
              )}
            </section>
            <nav className="flex items-center justify-between flex-wrap gap-3">
              <Button asChild variant="secondary">
                <Link href={"/trade?quiz=" + quiz + "&method=" + method}>
                  <Target />
                  {challenge[quiz]}
                </Link>
              </Button>
              <Button asChild>
                <Link href={next ? "/learn/" + next.slug : "/learn"}>
                  {next ? t("Bài kế tiếp", "Next lesson") : t("Về lộ trình", "Back to path")}
                  <ArrowRight />
                </Link>
              </Button>
            </nav>
          </article>
          <aside className={css.aside}>
            <h3 className="flex items-center gap-2 mb-1">
              <BookA size={17} />
              {t("Thuật ngữ trong bài", "Key terms")}
            </h3>
            {words.slice(0, 6).map((word) => (
              <details key={word.term.en}>
                <summary>{word.term[lang]}</summary>
                <p>{word.definition[lang]}</p>
              </details>
            ))}
            <Button variant="ghost" size="sm" asChild>
              <Link href={"/glossary?lesson=" + slug}>
                {t("Tra từ điển", "Open glossary")}
                <ArrowRight />
              </Link>
            </Button>
          </aside>
        </div>
      </div>
    </main>
  );
}
