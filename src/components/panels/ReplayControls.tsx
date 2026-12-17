"use client";
import {
  Pause,
  Play,
  StepBack,
  StepForward,
  FastForward,
  Dices,
  CalendarDays,
  LoaderCircle,
} from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useApp, choose } from "@/store/useApp";
import { dateInput, unix, clock } from "@/lib/utils";
import type { Candle } from "@/engine/core/types";
export type ReplayProps = {
  candles: Candle[];
  index: number;
  seek: (index: number) => void;
  running: boolean;
  play: (run: boolean) => void;
  speed: number;
  setSpeed: (s: number) => void;
  next: () => void;
  searching: boolean;
  marks: number[];
  loadDate: (time: number) => void;
};
export function ReplayControls({
  candles,
  index,
  seek,
  running,
  play,
  speed,
  setSpeed,
  next,
  searching,
  marks,
  loadDate,
}: ReplayProps) {
  const { lang, provider } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const end = candles.length - 1;
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("[role=dialog]")
      )
        return;
      if (e.target instanceof HTMLElement) {
        if (e.target.closest("input,textarea,select,[contenteditable=true]")) return;
        if (e.key === " " && e.target.closest("button,a") && !e.target.closest(".replay")) return;
      }
      if (e.key === " ") {
        e.preventDefault();
        play(!running);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        seek(index + (e.key === "ArrowLeft" ? -1 : 1));
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [play, seek, index, running]);
  if (!candles[index]) return null;
  const date = dateInput(candles[index].time);
  const local = provider === "sample" || provider === "csv";
  return (
    <div className="replay" data-tour="replay">
      <div className="flex gap-1 items-center">
        <Button
          size="icon"
          variant="ghost"
          disabled={!index}
          onClick={() => seek(index - 1)}
          title={t("Lùi một nến", "Previous bar")}
        >
          <StepBack />
        </Button>
        <Button
          size="icon"
          onClick={() => play(!running)}
          title={running ? t("Dừng", "Pause") : t("Phát", "Play")}
          aria-label={running ? "Pause" : "Play"}
        >
          {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </Button>
        <Button
          size="icon"
          variant="ghost"
          disabled={index === end}
          onClick={() => seek(index + 1)}
          title={t("Tiến một nến", "Next bar")}
        >
          <StepForward />
        </Button>
        <select value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Speed">
          {[1, 2, 5, 10, 50].map((s) => (
            <option value={s} key={s}>
              {s}×
            </option>
          ))}
        </select>
        <Button
          size="icon"
          variant="ghost"
          onClick={next}
          title={
            searching ? t("Hủy tìm kiếm", "Cancel search") : t("Tới tín hiệu tiếp theo", "Next signal")
          }
        >
          {searching ? <LoaderCircle className="animate-spin" /> : <FastForward />}
        </Button>
      </div>
      <div className="track">
        <input
          aria-label="Replay"
          type="range"
          min="0"
          max={end}
          value={index}
          onChange={(e) => seek(+e.target.value)}
        />
        {marks
          .filter((i) => i <= index)
          .map((i) => (
            <button
              key={i}
              title={clock(candles[i].time)}
              style={{ left: (100 * i) / (end || 1) + "%" }}
              onClick={() => seek(i)}
              aria-label="Signal"
            />
          ))}
      </div>
      <div className="flex items-center gap-1.5">
        <label className="date-label" title="UTC+7">
          <CalendarDays size={14} />
          {date.slice(8, 10)}/{date.slice(5, 7)}/{date.slice(2, 4)} · {date.slice(11)}
          <input
            aria-label="Start date"
            type="datetime-local"
            value={date}
            min={local ? dateInput(candles[0].time) : undefined}
            max={local ? dateInput(candles[end].time) : undefined}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker();
              } catch {
                e.currentTarget.focus();
              }
            }}
            onChange={(e) => {
              if (!e.target.value) return;
              const time = unix(e.target.value);
              if (!local && (time < candles[0].time || time > candles[end].time)) {
                loadDate(time);
                return;
              }
              const k = candles.findLastIndex((c) => c.time <= time);
              seek(Math.max(k, 0));
            }}
          />
        </label>
        <Button
          size="icon"
          variant="ghost"
          title={t("Ngẫu nhiên", "Random")}
          onClick={() => seek(Math.floor((0.15 + Math.random() * 0.7) * end))}
        >
          <Dices />
        </Button>
      </div>
    </div>
  );
}
