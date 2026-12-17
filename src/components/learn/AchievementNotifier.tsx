"use client";
import { useEffect } from "react";
import { toast } from "sonner";
import { badges } from "@/content/achievements";
import { useApp } from "@/store/useApp";

export function AchievementNotifier() {
  useEffect(
    () =>
      useApp.subscribe((state, prev) => {
        if (!useApp.persist.hasHydrated() || state.progress === prev.progress) return;
        const earned = badges.filter((b) => b.count(state) >= b.goal && b.count(prev) < b.goal);
        if (!earned.length) return;
        toast.success(state.lang === "vi" ? "Đã nhận huy hiệu" : "New badge unlocked", {
          description: earned.map((b) => b.title[state.lang]).join(" · "),
        });
        void import("canvas-confetti").then(({ default: burst }) => {
          void burst({
            disableForReducedMotion: true,
            particleCount: 100,
            spread: 94,
            origin: { y: 0.65 },
            colors: ["#7C5CFF", "#00D4FF", "#F5C542", "#16C784"],
          });
        });
      }),
    [],
  );
  return null;
}
