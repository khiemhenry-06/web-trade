import {
  ArrowUpRight,
  ClipboardCheck,
  Eraser,
  Eye,
  EyeOff,
  Magnet,
  Minus,
  MousePointer2,
  RectangleHorizontal,
  TrendingDown,
  TrendingUp,
  Type,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { labels, type Mode } from "./tools/model";
import styles from "./drawing.module.css";

const tools: { mode: Mode; icon?: LucideIcon; path?: string }[] = [
  { mode: "cursor", icon: MousePointer2 },
  { mode: "trend", path: "M5 17 18 6 M2 20h4v-4H2z M17 7h4V3h-4z" },
  { mode: "horizontal", icon: Minus },
  { mode: "zone", icon: RectangleHorizontal },
  { mode: "channel", path: "M3 14 19 4 M5 21 21 11" },
  { mode: "fib", path: "M3 4H21 M3 10H21 M3 14H21 M3 20H21 M3 20 21 4" },
  { mode: "long", icon: TrendingUp },
  { mode: "short", icon: TrendingDown },
  { mode: "text", icon: Type },
  { mode: "arrow", icon: ArrowUpRight },
];
export function DrawingToolbar({
  vi,
  loaded,
  mode,
  choose,
  snap,
  toggleSnap,
  undo,
  score,
  hidden,
  onToggle,
}: {
  vi: boolean;
  loaded: boolean;
  mode: Mode;
  choose: (mode: Mode) => void;
  snap: boolean;
  toggleSnap: () => void;
  undo?: () => void;
  score: () => void;
  hidden?: boolean;
  onToggle?: () => void;
}) {
  const name = (m: Mode) => labels[m][vi ? 0 : 1];
  const magnet = vi ? "Nam châm bám OHLC" : "Snap to OHLC";
  const visibility = hidden
    ? vi
      ? "Hiện phân tích"
      : "Show analysis"
    : vi
      ? "Ẩn phân tích"
      : "Hide analysis";
  const compare = vi ? "Chấm điểm bản vẽ" : "Grade drawings";
  const back = vi ? "Hoàn tác" : "Undo";
  return (
    <div
      role="toolbar"
      aria-label={vi ? "Công cụ vẽ" : "Drawing tools"}
      aria-orientation="vertical"
      className={styles.toolbar}
    >
      <div className={styles.group}>
        {tools.map(({ mode: key, icon: Icon, path }) => (
          <button
            type="button"
            key={key}
            aria-pressed={mode === key}
            disabled={!loaded}
            aria-label={name(key)}
            title={name(key)}
            onClick={() => choose(key)}
          >
            {Icon ? (
              <Icon />
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d={path} />
              </svg>
            )}
          </button>
        ))}
      </div>
      <div className={styles.separator} />
      <div className={styles.group}>
        <button
          type="button"
          onClick={toggleSnap}
          aria-label={magnet}
          title={magnet}
          aria-pressed={snap}
        >
          <Magnet />
        </button>
        <button
          type="button"
          onClick={() => choose("erase")}
          disabled={!loaded}
          aria-label={name("erase")}
          title={name("erase")}
          aria-pressed={mode === "erase"}
        >
          <Eraser />
        </button>
        <button type="button" onClick={undo} title={back} aria-label={back} disabled={!undo}>
          <Undo2 />
        </button>
      </div>
      <div className={styles.separator} />
      <div className={styles.group}>
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            title={visibility}
            aria-label={visibility}
            aria-pressed={!!hidden}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </button>
        )}
        <button
          type="button"
          className={styles.grade}
          onClick={score}
          disabled={!loaded}
          title={compare}
          aria-label={compare}
        >
          <ClipboardCheck />
        </button>
      </div>
    </div>
  );
}
