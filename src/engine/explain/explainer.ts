import { vi } from "./templates.vi";
import { en } from "./templates.en";
import type { ExplainEvent } from "../core/types";
import type { Lang, Level } from "../types";
import { fmt } from "../core/utils";
export function explain(event: ExplainEvent, lang: Lang, level: Level) {
  const entry = (lang === "vi" ? vi : en)[event.type];
  const [title, lesson] = entry ?? [event.type, ""];
  const at = typeof event.data.price === "number" ? fmt(event.data.price) : "";
  const detail = event.text[lang].replace(/\{([^}]+)\}/g, (_, k) => String(event.data[k] ?? "—"));
  return {
    title,
    at,
    body:
      level === "pro"
        ? (event.side ?? "") + " · " + at
        : level === "learner"
          ? detail
          : detail + " " + lesson,
  };
}
