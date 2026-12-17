import { describe, it, expect } from "vitest";
import { badges, levelOf } from "@/content/achievements";
import { chapters, lessons } from "@/content/lessons";
import { glossary } from "@/content/glossary";
import { methods } from "@/engine/methods";

describe("learning library", () => {
  it("binds every lesson to a real method, bilingual markdown, quiz and glossary", () => {
    expect(lessons.length).toBeGreaterThanOrEqual(15);
    expect(lessons.length).toBe(chapters.length * 4);
    expect(new Set(lessons.map((l) => l.slug)).size).toBe(lessons.length);
    expect(new Set(lessons.map((l) => l.quiz))).toEqual(new Set(["entry", "trend", "stop"]));
    for (const item of lessons) {
      expect(
        methods.some((m) => m.id === item.method),
        item.slug,
      ).toBe(true);
      expect(
        glossary.some((d) => d.lesson === item.slug),
        item.slug,
      ).toBe(true);
      for (const lang of ["vi", "en"] as const) {
        expect(item.theory[lang]).toContain("**");
        expect(item.example[lang].length).toBeGreaterThan(20);
        expect(item.choices[item.answer][lang].length).toBeGreaterThan(0);
        expect(new Set(item.choices.map((c) => c[lang])).size).toBe(3);
        expect(item.feedback[lang].length).toBeGreaterThan(20);
      }
    }
  });
  it("covers each method group", () => {
    expect(new Set(lessons.map((l) => methods.find((m) => m.id === l.method)?.group))).toEqual(
      new Set(["A", "B", "C", "D", "E", "F", "G"]),
    );
  });
  it("has distinct bilingual definitions, all linked to valid content", () => {
    expect(glossary.length).toBeGreaterThanOrEqual(60);
    for (const lang of ["vi", "en"] as const) {
      expect(new Set(glossary.map((d) => d.term[lang].toLowerCase())).size).toBe(glossary.length);
      for (const d of glossary) {
        expect(d.definition[lang].length).toBeGreaterThan(12);
        expect(lessons.some((l) => l.slug === d.lesson)).toBe(true);
      }
    }
  });
  it("counts earned achievements and levels from saved progress", () => {
    expect(badges.length).toBeGreaterThanOrEqual(15);
    expect(new Set(badges.map((b) => b.key)).size).toBe(badges.length);
    const initial = { xp: 0, progress: {}, lessons: [], streak: 0 };
    expect(badges.filter((b) => b.count(initial) >= b.goal)).toEqual([]);
    const state = {
      ...initial,
      xp: 203,
      lessons: ["risk"],
      progress: { longestStreak: 7 },
    };
    expect(levelOf(state.xp)).toEqual({ level: 3, progress: 3, left: 97 });
    expect(badges.filter((b) => b.count(state) >= b.goal).map((b) => b.key)).toEqual([
      "first",
      "risk",
      "streak2",
      "streak7",
      "xp50",
      "xp200",
    ]);
  });
});
