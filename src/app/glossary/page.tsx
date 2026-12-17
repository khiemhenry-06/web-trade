"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, BookA, Search, X } from "lucide-react";
import { useApp, choose } from "@/store/useApp";
import { glossary } from "@/content/glossary";
import { lessons } from "@/content/lessons";
import { Button } from "@/components/ui/button";
import css from "@/components/learn/learn.module.css";

function normalized(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .trim();
}

function Dictionary() {
  const lang = useApp((s) => s.lang);
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const params = useSearchParams();
  const [q, setQuery] = useState(params.get("q") ?? "");
  const [slug, filter] = useState(lessons.find((l) => l.slug === params.get("lesson"))?.slug || "");
  const text = normalized(q);
  const items = glossary.filter(
    (e) =>
      (!slug || e.lesson === slug) &&
      [e.term.en, e.term.vi, e.definition.vi, e.definition.en].some((entry) =>
        normalized(entry).includes(text),
      ),
  );
  const rank = (item: (typeof items)[number]) => {
    const names = [normalized(item.term.en), normalized(item.term.vi)];
    return names.includes(text) ? 0 : names.some((term) => term.startsWith(text)) ? 1 : 2;
  };
  items.sort((a, b) => rank(a) - rank(b) || a.term[lang].localeCompare(b.term[lang], lang));
  const clear = () => {
    filter("");
    setQuery("");
  };
  return (
    <main className="page">
      <div className="eyebrow">
        <BookA size={17} />
        {t("Tra cứu", "Reference")}
      </div>
      <h1>{t("Từ điển giao dịch", "Trading glossary")}</h1>
      <p className="page-intro">
        {t(
          "Tìm theo tên, từ viết tắt hay định nghĩa bằng tiếng Việt và tiếng Anh.",
          "Look up a name, abbreviation or definition in English or Vietnamese.",
        )}
      </p>
      <div className="grid md:grid-cols-[1fr_280px] gap-3">
        <label className="relative">
          <Search size={18} className="muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            className="w-full h-11"
            style={{ paddingLeft: 40 }}
            aria-label={t("Tìm thuật ngữ", "Search terms")}
            placeholder={t("Tìm FVG, hỗ trợ, phân kỳ…", "Find FVG, support, divergence…")}
            value={q}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          value={slug}
          className="h-11"
          onChange={(e) => filter(e.target.value)}
          aria-label={t("Lọc theo bài", "Filter by lesson")}
        >
          <option value="">{t("Tất cả bài học", "All lessons")}</option>
          {lessons.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.title[lang]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-3 my-4 min-h-8">
        <span aria-live="polite" className="text-sm muted">
          {items.length}/{glossary.length} {t("thuật ngữ", "terms")}
        </span>
        {(q || slug) && (
          <Button size="sm" variant="ghost" onClick={clear}>
            <X />
            {t("Xóa lọc", "Clear filters")}
          </Button>
        )}
      </div>
      {!items.length && (
        <p>{t("Không tìm thấy. Hãy thử một từ ngắn hơn.", "No matches. Try a shorter term.")}</p>
      )}
      <div className={css.dictionary}>
        {items.map(({ term, definition, lesson }) => (
          <article className={css.word + " panel"} key={term.en}>
            <div className="flex flex-wrap items-baseline gap-2">
              <h2>{term[lang]}</h2>
              {term.vi.toLowerCase() !== term.en.toLowerCase() && (
                <span className="muted text-xs">{lang === "vi" ? term.en : term.vi}</span>
              )}
            </div>
            <p>{definition[lang]}</p>
            <Link href={"/learn/" + lesson}>
              {lessons.find((l) => l.slug === lesson)?.title[lang]}
              <ArrowUpRight size={15} />
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
export default function GlossaryPage() {
  return (
    <Suspense
      fallback={
        <main className="page" aria-busy="true">
          TradeMentor
        </main>
      }
    >
      <Dictionary />
    </Suspense>
  );
}
