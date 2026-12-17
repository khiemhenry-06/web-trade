"use client";
import Link from "next/link";
import { CircleCheck, Flame, Lock, Medal, Sparkles, Trophy } from "lucide-react";
import { useApp, choose } from "@/store/useApp";
import { badges, levelOf } from "@/content/achievements";
import { StudyTrail } from "@/components/learn/StudyTrail";
import css from "@/components/learn/learn.module.css";

export default function Achievements() {
  const state = useApp();
  const { lang, xp, streak } = state;
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const { level, progress, left } = levelOf(xp);
  const unlocked = badges.filter((b) => b.count(state) >= b.goal).length;
  return (
    <main className="page">
      <div className={css.hero}>
        <div>
          <div className="eyebrow">
            <Medal size={17} />
            {t("Thành tích", "Achievements")}
          </div>
          <h1>
            {t("Cấp độ ", "Level ")}
            {level}
          </h1>
          <div className={css.details}>
            <span className="gold">
              <Sparkles />
              {xp} XP
            </span>
            <span>
              <Flame className="gold" />
              {streak} {t("ngày liên tiếp", "days in a row")}
            </span>
            <span>
              <Trophy className="gold" />
              {unlocked}/{badges.length} {t("huy hiệu", "badges")}
            </span>
          </div>
          <div className={css.progress + " max-w-md"}>
            <div style={{ width: progress + "%" }} />
          </div>
          <p className="text-xs muted mt-2">
            {t("Còn " + left + " XP để lên cấp " + (level + 1), left + " XP to level " + (level + 1))}
          </p>
        </div>
        <StudyTrail />
      </div>
      <h2 className="mt-8">{t("Bộ sưu tập huy hiệu", "Badge collection")}</h2>
      <p className="muted mt-1">
        {t(
          "Chọn một huy hiệu để mở hoạt động tương ứng.",
          "Select a badge to open the related activity.",
        )}
      </p>
      <div className={css.badges}>
        {badges.map((b) => {
          const Icon = b.icon,
            count = Math.min(b.count(state), b.goal),
            earned = count === b.goal;
          return (
            <Link href={b.href} key={b.key} data-earned={earned} className={css.medal}>
              <span>
                <Icon size={32} strokeWidth={1.8} />
                {earned ? <CircleCheck size={24} className="positive" /> : <Lock size={23} />}
              </span>
              <h3>{b.title[lang]}</h3>
              <p>{b.task[lang]}</p>
              <div className="w-full mt-auto">
                <div className={css.progress}>
                  <div style={{ width: (count * 100) / b.goal + "%" }} />
                </div>
                <small className={earned ? "positive" : "muted"}>
                  {earned ? t("Đã nhận", "Unlocked") : count + " / " + b.goal}
                </small>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
