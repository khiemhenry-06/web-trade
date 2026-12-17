"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Lang, Level, Strategy } from "@/engine/types";
import type { Timeframe } from "@/engine/core/types";
import { presets } from "@/engine/confluence/presets";

export const frames: Timeframe[] = ["M1", "M5", "M15", "M30", "H1", "H4", "D1"];
export type Display = "timeline" | "card" | "bubble" | "assistant";
type State = {
  lang: Lang;
  light: boolean;
  level: Level;
  sound: boolean;
  notifications: boolean;
  pauseOnSignal: boolean;
  hidden: boolean;
  displays: Display[];
  provider: string;
  symbol: string;
  tf: Timeframe;
  strategy: Strategy;
  strategies: Strategy[];
  capital: number;
  risk: number;
  auto: boolean;
  xp: number;
  streak: number;
  lastDay: string;
  progress: Record<string, number>;
  lessons: string[];
  toured: boolean;
  csvSymbol: string;
  csvTf: Timeframe;
  replayWindows: Record<string, number>;
};
type Actions = {
  set: (patch: Partial<State>) => void;
  changeLevel: (l: Level) => void;
  award: (event: string, points: number, lesson?: string) => void;
};
export const defaults: State = {
  lang: "vi",
  light: false,
  level: "newbie",
  sound: false,
  notifications: false,
  pauseOnSignal: true,
  hidden: false,
  displays: ["timeline", "card", "assistant"],
  provider: "sample",
  symbol: "XAU/USD",
  tf: "M15",
  strategy: presets[0],
  strategies: [],
  capital: 10000,
  risk: 1,
  auto: true,
  xp: 0,
  streak: 0,
  lastDay: "",
  progress: {},
  lessons: [],
  toured: false,
  csvSymbol: "",
  csvTf: "M1",
  replayWindows: {},
};
function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}
export const useApp = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...defaults,
      set: (patch) => set(patch),
      changeLevel: (level) => set({ level, pauseOnSignal: level === "newbie", hidden: level === "pro" }),
      award: (event, points, lesson) => {
        const s = get(),
          today = dayKey(new Date()),
          yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const duplicate = lesson && s.lessons.includes(lesson);
        const streak =
          s.lastDay === today ? s.streak : s.lastDay === dayKey(yesterday) ? s.streak + 1 : 1;
        set({
          xp: s.xp + (duplicate ? 0 : points),
          lastDay: today,
          streak,
          progress: {
            ...s.progress,
            longestStreak: Math.max(s.progress.longestStreak || 0, streak),
            [event]: (s.progress[event] || 0) + (duplicate ? 0 : 1),
          },
          lessons: lesson && !duplicate ? [...s.lessons, lesson] : s.lessons,
        });
      },
    }),
    {
      name: "tradementor-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (state && ![dayKey(yesterday), dayKey(new Date())].includes(state.lastDay))
          state.set({ streak: 0 });
      },
    },
  ),
);
export const choose = (lang: Lang, vi: string, en: string) => (lang === "vi" ? vi : en);
