"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import {
  ChartCandlestick,
  BookOpen,
  NotebookPen,
  FlaskConical,
  BookA,
  Workflow,
  Trophy,
  Settings,
  Sun,
  Moon,
  Menu,
  Flame,
  X,
} from "lucide-react";
import { Toaster } from "sonner";
import { useApp } from "@/store/useApp";
import vi from "@/i18n/vi.json";
import en from "@/i18n/en.json";
import { Button } from "./ui/button";
import { AchievementNotifier } from "./learn/AchievementNotifier";

export const links = [
  ["trade", ChartCandlestick],
  ["backtest", FlaskConical],
  ["learn", BookOpen],
  ["journal", NotebookPen],
  ["builder", Workflow],
  ["glossary", BookA],
] as const;
export function Shell({ children }: { children: React.ReactNode }) {
  const { lang, light, set, streak, xp } = useApp();
  const path = usePathname(),
    [open, toggle] = useState(false);
  const t = lang === "vi" ? vi : en;
  // Restore preferences before effects on lesson and quiz deep links write to the store.
  useLayoutEffect(() => {
    void useApp.persist.rehydrate();
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.classList.toggle("dark", !light);
  }, [lang, light]);
  useEffect(() => {
    toggle(false);
  }, [path]);
  return (
    <div className={"app" + (light ? " light" : "")}>
      <header className="header">
        <Button
          variant="ghost"
          size="icon"
          className="navtrigger"
          onClick={() => toggle(!open)}
          aria-label="Menu"
        >
          {open ? <X /> : <Menu />}
        </Button>
        <Link className="brand" href="/">
          <svg width={33} height={33} viewBox="0 0 40 40" fill="none">
            <defs>
              <linearGradient id="brandFill" x2="1" y2="0.8">
                <stop stopColor="#8a61ff" />
                <stop offset="1" stopColor="#00c8ff" />
              </linearGradient>
            </defs>
            <rect width="40" height="40" rx="12" fill="url(#brandFill)" />
            <path
              stroke="white"
              strokeLinecap="round"
              strokeWidth="3.7"
              d="M9 14v14m7-17v10m7-2v10m7-18v14"
            />
          </svg>
          Trade<span>Mentor</span>
        </Link>
        <nav className={open ? "nav open" : "nav"}>
          {links.map(([slug, I]) => (
            <Link
              key={slug}
              href={"/" + slug}
              onClick={() => toggle(false)}
              className={path.startsWith("/" + slug) ? "selected" : ""}
            >
              <I size={16} />
              {t[slug]}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex gap-1 items-center">
          <Link className="xpLink" href="/achievements" title={t.achievements}>
            <Flame size={15} fill="currentColor" />
            {streak}
            <i />
            <Trophy size={14} />
            {xp} XP
          </Link>
          <Button
            variant="ghost"
            size="icon"
            title={lang === "vi" ? "English" : "Tiếng Việt"}
            onClick={() => set({ lang: lang === "vi" ? "en" : "vi" })}
          >
            {lang.toUpperCase()}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={lang === "vi" ? "Đổi giao diện" : "Toggle theme"}
            onClick={() => set({ light: !light })}
          >
            {light ? <Moon /> : <Sun />}
          </Button>
          <Link className="btn square ghost" href="/settings" title={t.settings}>
            <Settings size={18} />
          </Link>
        </div>
      </header>
      {children}
      <AchievementNotifier />
      <footer>
        <span>{t.disclaimer}</span>
        <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">
          Lightweight Charts™ by TradingView
        </a>
      </footer>
      <Toaster richColors position="bottom-center" theme={light ? "light" : "dark"} closeButton />
    </div>
  );
}
