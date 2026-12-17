"use client";
import { useState } from "react";
import {
  Search,
  Info,
  Settings2,
  ChevronDown,
  SlidersHorizontal,
  Layers2,
  Workflow,
  BookOpen,
} from "lucide-react";
import Link from "next/link";
import { methods } from "@/engine/methods";
import type { MethodModule, ParamSchema } from "@/engine/core/types";
import type { Strategy } from "@/engine/types";
import { presets } from "@/engine/confluence/presets";
import { choose, frames, useApp } from "@/store/useApp";
import { tfSeconds } from "@/data/sampleGenerator";
import { Modal } from "../ui/dialog";
import { Button } from "../ui/button";
import { glossary } from "@/content/glossary";
const groups = {
  A: ["Cấu trúc & vùng giá", "Structure & levels"],
  B: ["Hành động giá", "Price action"],
  C: ["SMC / ICT", "SMC / ICT"],
  D: ["Cung & cầu", "Supply & demand"],
  E: ["Fibonacci & hình học", "Fibonacci & geometry"],
  F: ["Chỉ báo", "Indicators"],
  G: ["Chiến lược & sóng", "Strategies & waves"],
};
const lesson: Record<string, string> = {
  A: "trend",
  B: "price-action",
  C: "smc",
  D: "supply-demand",
  E: "fibonacci",
  F: "ema",
  G: "wyckoff",
  supportResistance: "support-resistance",
  chartPatterns: "chart-patterns",
  candlePatterns: "candles",
  rsi: "rsi",
  macd: "macd",
  orderBlock: "order-block",
  fvg: "order-block",
  liquidity: "liquidity",
  killZones: "kill-zones",
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
export function RiskOptions({ s, change }: { s: Strategy; change: (patch: Partial<Strategy>) => void }) {
  const { lang } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="field">
        Stop loss
        <select value={s.stop} onChange={(e) => change({ stop: e.target.value as Strategy["stop"] })}>
          <option value="zone">{t("Vùng giá hoặc swing", "Zone or swing")} + 0.5 ATR</option>
          <option value="swing">Swing + 0.5 ATR</option>
          <option value="atr">1.5 ATR</option>
        </select>
      </label>
      <label className="field">
        Take profit · TP2
        <select
          value={s.target}
          onChange={(e) => change({ target: e.target.value as Strategy["target"] })}
        >
          <option value="zone">{t("Vùng đối diện", "Opposite zone")}</option>
          <option value="2">1 : 2</option>
          <option value="3">1 : 3</option>
        </select>
      </label>
    </div>
  );
}
export function MethodPanel() {
  const { lang, strategy: s, strategies, tf, set } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [q, query] = useState(""),
    [expanded, expand] = useState(["A", "B"]),
    [selected, select] = useState<MethodModule>(),
    [config, toggle] = useState(false);
  const change = (patch: Partial<Strategy>) => set({ strategy: { ...s, ...patch } });
  const list = [...presets, ...strategies];
  const slug = selected && (lesson[selected.id] ?? lesson[selected.group]);
  const tip =
    selected &&
    glossary.find(
      (g) =>
        g.term.en.toLowerCase() === selected.name.en.toLowerCase() ||
        normalize(g.term.en).replaceAll(" ", "") === selected.id.toLowerCase(),
    );
  function enable(id: string) {
    const enabled = s.enabled.includes(id) ? s.enabled.filter((m) => m !== id) : [...s.enabled, id];
    change({
      enabled,
      required: Math.max(1, Math.min(enabled.length, s.required)),
      conditions: undefined,
      side: undefined,
      id: "custom",
      name: { vi: "Tùy chỉnh", en: "Custom" },
    });
  }
  function param(m: MethodModule, p: ParamSchema) {
    const value = s.params[m.id]?.[p.key] ?? p.default;
    const update = (v: number | string) =>
      change({ params: { ...s.params, [m.id]: { ...s.params[m.id], [p.key]: v } } });
    return (
      <label key={p.key} className="field">
        {p.label[lang]}
        {p.options ? (
          <select value={value} onChange={(e) => update(e.target.value)}>
            {p.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            type="number"
            defaultValue={value}
            min={p.min}
            max={p.max}
            step={p.step}
            onBlur={(e) => {
              const v = Math.max(
                p.min ?? -Infinity,
                Math.min(p.max ?? Infinity, Number(e.target.value || p.default)),
              );
              e.target.value = String(v);
              update(v);
            }}
          />
        )}
      </label>
    );
  }
  return (
    <aside className="methodPanel" data-tour="methods">
      <div className="sideTitle">
        <Layers2 size={17} />
        {t("Phương pháp", "Methods")}
        <span className="ml-auto badge">{s.enabled.length}</span>
      </div>
      <div className="px-3 pb-3 grid gap-2">
        <label className="searchBox">
          <Search size={15} />
          <input
            value={q}
            onChange={(e) => query(e.target.value)}
            placeholder={t("Tìm phương pháp…", "Find a method…")}
          />
        </label>
        <div className="flex gap-1">
          <select
            aria-label="Preset"
            className="flex-1"
            value={s.id}
            onChange={(e) => {
              const strategy = list.find((r) => r.id === e.target.value);
              if (strategy) set({ strategy });
            }}
          >
            {!list.some((i) => i.id === s.id) && <option value={s.id}>{s.name[lang]}</option>}
            {list.map((r) => (
              <option value={r.id} key={r.id}>
                {r.name[lang]}
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => toggle(true)}
            title={t("Hợp lưu & rủi ro", "Confluence & risk")}
          >
            <SlidersHorizontal />
          </Button>
        </div>
      </div>
      <div className="methodList scroll">
        {Object.entries(groups).map(([key, label]) => {
          const filtered = methods.filter(
            (m) =>
              m.group === key &&
              normalize(m.id + " " + m.name.vi + " " + m.name.en).includes(normalize(q)),
          );
          if (!filtered.length) return null;
          const open = q.length > 0 || expanded.includes(key);
          return (
            <section key={key}>
              <button
                aria-expanded={open}
                className="groupButton"
                onClick={() => {
                  query("");
                  expand(open ? expanded.filter((k) => k !== key) : [...expanded, key]);
                }}
              >
                <ChevronDown size={14} style={{ transform: open ? "" : "rotate(-90deg)" }} />
                {label[lang === "vi" ? 0 : 1]}
                <small className="ml-auto">{filtered.length}</small>
              </button>
              {open &&
                filtered.map((m) => (
                  <div className={"methodRow " + (s.enabled.includes(m.id) ? "chosen" : "")} key={m.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={s.enabled.includes(m.id)}
                        onChange={() => enable(m.id)}
                      />
                      <span>
                        {m.name[lang]}
                        {m.beta && <small className="ml-1 gold">Beta</small>}
                      </span>
                      <i className={m.level} title={m.level} />
                    </label>
                    <button onClick={() => select(m)} title={t("Giới thiệu", "About")}>
                      <Info size={13} />
                    </button>
                    <button onClick={() => select(m)} title={t("Tham số", "Parameters")}>
                      <Settings2 size={14} />
                    </button>
                  </div>
                ))}
            </section>
          );
        })}
        {q &&
          !methods.some((m) =>
            normalize(m.id + " " + m.name.vi + " " + m.name.en).includes(normalize(q)),
          ) && <p className="p-4 muted text-xs">{t("Không có kết quả", "No matches")}</p>}
      </div>
      <div className="p-3">
        <Button asChild className="w-full" variant="secondary">
          <Link href="/builder">
            <Workflow />
            {t("Tạo chiến lược", "Build strategy")}
          </Link>
        </Button>
      </div>
      <Modal open={!!selected} onClose={() => select(undefined)} title={selected?.name[lang] ?? ""}>
        {selected && (
          <div className="grid gap-4">
            <span className="badge w-fit">
              {t(...(groups[selected.group] as [string, string]))} · {selected.level}
              {selected.beta ? " · Beta" : ""}
            </span>
            <p className="muted leading-relaxed">
              {tip?.definition[lang] ?? glossary.find((g) => g.lesson === slug)?.definition[lang]}
            </p>
            <Link className="violet flex items-center gap-2" href={"/learn/" + slug}>
              <BookOpen size={16} />
              {t("Bài học liên quan", "Related lesson")}
            </Link>
            {selected.params.map((p) => param(selected, p))}
            <label className="field">
              {t("Trọng số khi chấm điểm", "Score weight")}
              <input
                type="number"
                min=".1"
                max={10}
                step=".1"
                value={s.weights[selected.id] ?? 1}
                onChange={(e) =>
                  change({
                    weights: {
                      ...s.weights,
                      [selected.id]: Math.max(0.1, Math.min(10, +e.target.value)),
                    },
                  })
                }
              />
            </label>
            <Button onClick={() => select(undefined)}>{t("Xong", "Done")}</Button>
          </div>
        )}
      </Modal>
      <Modal
        open={config}
        title={t("Điều kiện hợp lưu", "Confluence settings")}
        onClose={() => toggle(false)}
      >
        <div className="grid gap-4">
          {s.conditions?.length ? (
            <Link className="violet" href="/builder">
              {t("Chỉnh bộ điều kiện", "Edit rules")}
            </Link>
          ) : (
            <>
              <div className="segment">
                {(["AND", "Score"] as const).map((k) => (
                  <button
                    className={"flex-1 " + (k === s.mode ? "active" : "")}
                    key={k}
                    onClick={() => change({ mode: k })}
                  >
                    {k}
                  </button>
                ))}
              </div>
              {s.mode === "AND" ? (
                <label className="field">
                  {t("Số xác nhận tối thiểu", "Minimum confirmations")}
                  <input
                    type="number"
                    value={s.required}
                    min={1}
                    max={s.enabled.length || 1}
                    onChange={(e) =>
                      change({ required: Math.max(1, Math.min(s.enabled.length, +e.target.value)) })
                    }
                  />
                </label>
              ) : (
                <label className="field">
                  {t("Ngưỡng điểm", "Weighted threshold")} · {s.threshold}%
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={s.threshold}
                    onChange={(e) => change({ threshold: +e.target.value })}
                  />
                </label>
              )}
            </>
          )}
          <label className="field">
            {t("Lọc xu hướng khung lớn", "Higher timeframe filter")}
            <select
              value={s.higher}
              onChange={(e) => change({ higher: e.target.value as Strategy["higher"] })}
            >
              <option value="">{t("Tắt", "Off")}</option>
              {frames
                .filter((f) => tfSeconds[f] > tfSeconds[tf])
                .map((f) => (
                  <option key={f}>{f}</option>
                ))}
            </select>
          </label>
          <RiskOptions s={s} change={change} />
          <Button onClick={() => toggle(false)}>{t("Áp dụng", "Apply")}</Button>
        </div>
      </Modal>
    </aside>
  );
}
