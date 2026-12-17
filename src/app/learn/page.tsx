"use client";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CandlestickChart,
  TrendingUp,
  Layers,
  ScanLine,
  Shield,
  Milestone,
  ChartSpline,
  Waves,
  ChartColumn,
  Shapes,
  Boxes,
  Route,
  PanelsTopLeft,
  Droplets,
  Clock3,
  Activity,
  CircleCheck,
  CirclePlay,
  Flame,
  Trophy,
  GraduationCap,
} from "lucide-react";
import { useApp, choose } from "@/store/useApp";
import { chapters, lessons } from "@/content/lessons";
import { StudyTrail } from "@/components/learn/StudyTrail";
import { Button } from "@/components/ui/button";
import css from "@/components/learn/learn.module.css";

const icons = [
  CandlestickChart,
  TrendingUp,
  Layers,
  ScanLine,
  Shield,
  Milestone,
  ChartSpline,
  Waves,
  ChartColumn,
  Shapes,
  Boxes,
  Route,
  PanelsTopLeft,
  Droplets,
  Clock3,
  Activity,
];

export default function LearnPage() {
  const { lang, lessons: done, streak, xp } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const current = lessons.find((item) => !done.includes(item.slug));
  return (
    <main className="page">
      <section className={css.hero}>
        <div>
          <div className="eyebrow">
            <GraduationCap size={18} />
            TradeMentor Academy
          </div>
          <h1>{t("Lộ trình học", "Learning path")}</h1>
          <div className={css.details}>
            <span>
              <BookOpenCheck className="violet" />
              {done.length}/{lessons.length} {t("bài", "lessons")}
            </span>
            <span>
              <Flame className="gold" />
              {streak} {t("ngày", "days")}
            </span>
            <Link href="/achievements" className="gold">
              <Trophy />
              {xp} XP
            </Link>
          </div>
          <div className={css.progress + " max-w-md"}>
            <div style={{ width: (done.length * 100) / lessons.length + "%" }} />
          </div>
          <div className="flex items-center gap-3 flex-wrap mt-5">
            <Button asChild>
              <Link href={current ? "/learn/" + current.slug : "/achievements"}>
                {current
                  ? done.length
                    ? t("Học tiếp", "Continue")
                    : t("Bắt đầu học", "Start learning")
                  : t("Xem huy hiệu", "View badges")}
                <ArrowRight />
              </Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/trade?quiz=trend&method=marketStructure">
                <CirclePlay />
                {t("Quiz trên biểu đồ", "Chart quiz")}
              </Link>
            </Button>
          </div>
        </div>
        <StudyTrail />
      </section>
      {chapters.map((chapter, i) => {
        const group = lessons.slice(i * 4, i * 4 + 4);
        return (
          <section className={css.chapter} key={chapter.en} data-color={i}>
            <header className={css.chapterHead}>
              <span>0{i + 1}</span>
              <h2>{chapter[lang]}</h2>
              <small>
                {group.filter((l) => done.includes(l.slug)).length}/{group.length}
              </small>
            </header>
            <div className={css.cards}>
              {group.map((lesson, j) => {
                const id = i * 4 + j;
                const Icon = icons[id];
                const completed = done.includes(lesson.slug);
                return (
                  <Link
                    key={lesson.slug}
                    href={"/learn/" + lesson.slug}
                    className={css.lesson + " " + (lesson === current ? css.current : "")}
                  >
                    <div className={css.lessonRow}>
                      <span className={css.glyph}>
                        <Icon size={22} />
                      </span>
                      <small>
                        {t("Bài", "Lesson")} {String(id + 1).padStart(2, "0")}
                      </small>
                    </div>
                    <h3>{lesson.title[lang]}</h3>
                    <div className={css.lessonRow + " mt-auto"}>
                      {completed ? (
                        <span className="text-xs positive flex gap-1 items-center">
                          <CircleCheck size={15} />
                          {t("Đã học", "Done")}
                        </span>
                      ) : (
                        <span className="text-xs gold">+25 XP</span>
                      )}
                      <ArrowRight size={17} className="muted" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
