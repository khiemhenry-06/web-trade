"use client";
import {
  Layers,
  Volume2,
  VolumeX,
  ChevronsUpDown,
  PanelLeft,
  PanelRight,
  Radio,
  History,
} from "lucide-react";
import { useApp, frames, choose } from "@/store/useApp";
import { Button } from "@/components/ui/button";
import { useProviders } from "@/data/useMarket";
import { tfSeconds } from "@/data/sampleGenerator";
import type { Level } from "@/engine/types";
import { unlock } from "@/lib/alerts";
export function SymbolSelect() {
  const { provider, symbol, tf, csvTf, set } = useApp(),
    { sources } = useProviders();
  return (
    <label className="market-select">
      <span className="coin">
        <Layers size={18} />
      </span>
      <span>
        <b>{symbol.replace("_", "/")}</b>
        <small>{sources.find((s) => s.id === provider)?.label ?? provider}</small>
      </span>
      <ChevronsUpDown size={14} className="muted" />
      <select
        aria-label="Symbol"
        value={provider + ":" + symbol}
        onChange={(e) => {
          const [p, ...rest] = e.target.value.split(":");
          set({
            provider: p,
            symbol: rest.join(":"),
            tf: p === "csv" && tfSeconds[csvTf] > tfSeconds[tf] ? csvTf : tf,
          });
        }}
      >
        {sources.map((s) => (
          <optgroup label={s.label} key={s.id}>
            {s.symbols.map((v) => (
              <option key={v} value={s.id + ":" + v}>
                {v} • {s.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
export function FrameSelect() {
  const { provider, tf, csvTf, set } = useApp();
  return (
    <div className="frames">
      {frames.map((f) => (
        <button
          className={f === tf ? "active" : ""}
          key={f}
          disabled={provider === "csv" && tfSeconds[f] < tfSeconds[csvTf]}
          onClick={() => set({ tf: f })}
        >
          {f}
        </button>
      ))}
    </div>
  );
}
export function LevelSelect() {
  const { lang, level, changeLevel } = useApp();
  return (
    <select aria-label="Level" value={level} onChange={(e) => changeLevel(e.target.value as Level)}>
      {["newbie", "learner", "pro"].map((k, i) => (
        <option key={k} value={k}>
          {(lang === "vi" ? ["Người mới", "Đang học", "Chuyên gia"] : ["Newbie", "Learner", "Pro"])[i]}
        </option>
      ))}
    </select>
  );
}
export function MarketBar({
  live,
  toggle,
  toggleLeft,
  toggleRight,
  quiz,
}: {
  live: boolean;
  toggle: (v: boolean) => void;
  toggleLeft: () => void;
  toggleRight: () => void;
  quiz: boolean;
}) {
  const { lang, sound, provider, set } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  return (
    <div className="marketBar" data-tour="market">
      <Button size="icon" variant="ghost" onClick={toggleLeft} title={t("Phương pháp", "Methods")}>
        <PanelLeft />
      </Button>
      <SymbolSelect />
      <span className="vr" />
      <FrameSelect />
      <span className="vr" />
      <div className="segment">
        <button
          className={live ? "active" : ""}
          disabled={provider === "csv" || quiz}
          onClick={() => toggle(true)}
        >
          <Radio size={13} />
          Live
        </button>
        <button className={!live ? "active" : ""} onClick={() => toggle(false)}>
          <History size={13} />
          Replay
        </button>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <LevelSelect />
        <Button
          variant="ghost"
          size="icon"
          title={t("Âm thanh", "Sound")}
          onClick={() => {
            set({ sound: !sound });
            unlock();
          }}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={toggleRight}
          title={t("Giải thích", "Explanations")}
        >
          <PanelRight />
        </Button>
      </div>
    </div>
  );
}
