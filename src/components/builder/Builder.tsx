"use client";

import { useState, useRef, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  Braces,
  ChartCandlestick,
  Check,
  ChevronRight,
  Copy,
  Download,
  FlaskConical,
  FolderOpen,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Workflow,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useApp, frames, choose } from "@/store/useApp";
import { presets } from "@/engine/confluence/presets";
import { L } from "@/engine/core/utils";
import type { Condition } from "@/engine/types";
import { tfSeconds } from "@/data/sampleGenerator";
import { RiskOptions } from "@/components/panels/MethodPanel";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import {
  compileDraft,
  description,
  eligibleMethods,
  example,
  fields,
  labels,
  MAX_FILE,
  MAX_ROWS,
  parseDraft,
  rule,
  strategyIssue,
  trends,
  type Draft,
} from "./model";
import styles from "./builder.module.css";

function ConditionRow({
  value: r,
  index,
  change,
  remove,
  canRemove,
}: {
  value: Condition;
  index: number;
  change: (v: Condition) => void;
  remove: () => void;
  canRemove: boolean;
}) {
  const { lang, tf } = useApp(),
    t = (vi: string, en: string) => choose(lang, vi, en);
  const prefix = "#" + (index + 1) + " ";
  const supported = frames.filter((f) => tfSeconds[f] >= tfSeconds[tf] || f === r.tf);
  const fixed = r.field === "support" || r.field === "resistance";
  const numeric = ["price", "rsi", "ema"].includes(r.field);
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14 }}
      className={styles.rule}
    >
      <span className={styles.operator}>{index ? t("VÀ", "AND") : t("NẾU", "IF")}</span>
      <select
        aria-label={prefix + t("Khung thời gian", "Timeframe")}
        value={r.tf}
        onChange={(e) => change({ ...r, tf: e.target.value as Condition["tf"] })}
      >
        <option value="chart">
          {t("Hiện tại", "Chart")} · {tf}
        </option>
        {supported.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <select
        aria-label={prefix + t("Dữ kiện", "Field")}
        value={r.field}
        onChange={(e) => change(rule(e.target.value as Condition["field"], r.tf))}
      >
        {fields.map((f) => (
          <option key={f} value={f}>
            {labels[f][lang]}
          </option>
        ))}
      </select>
      <div className={styles.value}>
        {numeric && (
          <select
            aria-label={prefix + t("So sánh", "Operator")}
            value={r.op}
            onChange={(e) => change({ ...r, op: e.target.value as Condition["op"] })}
          >
            <option value=">">&gt;</option>
            <option value="<">&lt;</option>
            {r.field !== "ema" && <option value="=">=</option>}
          </select>
        )}
        {r.field === "trend" && (
          <select
            aria-label={prefix + t("Hướng giá", "Direction")}
            value={r.value}
            onChange={(e) => change({ ...r, value: e.target.value })}
          >
            {Object.entries(trends).map(([key, text]) => (
              <option key={key} value={key}>
                {text[lang]}
              </option>
            ))}
          </select>
        )}
        {r.field === "signal" && (
          <select
            aria-label={prefix + t("Phương pháp", "Method")}
            value={r.value}
            onChange={(e) => change({ ...r, value: e.target.value })}
          >
            {eligibleMethods.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name[lang]}
              </option>
            ))}
          </select>
        )}
        {fixed && (
          <span className="positive flex items-center gap-1.5">
            <Check size={16} />
            {t("Đã chạm", "Touched")}
          </span>
        )}
        {r.field === "ema" && <span>EMA 50</span>}
        {(r.field === "price" || r.field === "rsi") && (
          <input
            type="number"
            step="any"
            min="0"
            max={r.field === "rsi" ? 100 : undefined}
            aria-label={prefix + t("Giá trị", "Value")}
            value={r.value}
            onChange={(e) => change({ ...r, value: e.target.value })}
          />
        )}
      </div>
      <Button
        size="icon"
        variant="ghost"
        className={styles.remove}
        aria-label={prefix + t("Bỏ điều kiện", "Remove rule")}
        disabled={!canRemove}
        onClick={remove}
      >
        <X />
      </Button>
    </motion.div>
  );
}

export function Builder() {
  const { lang, tf, symbol, set, strategies, strategy, award } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [draft, edit] = useState<Draft>(() =>
    strategy.conditions?.length && strategy.side
      ? { ...strategy, conditions: strategy.conditions, side: strategy.side }
      : example(tf),
  );
  const [deleting, confirm] = useState(false);
  const { conditions, side } = draft;
  const issue = strategyIssue(draft, lang, tf);
  const existing = strategies.find((s) => s.id === draft.id);
  const changed = JSON.stringify(draft) !== JSON.stringify(existing);
  const update = (patch: Partial<Draft>) => edit((prev) => ({ ...prev, ...patch }));
  const sideLabel = side === "BUY" ? t("Mua", "Buy") : t("Bán", "Sell");
  function save() {
    if (issue) {
      toast.error(issue);
      return;
    }
    const saved = compileDraft(draft, existing?.id || "strategy-" + crypto.randomUUID());
    const list = existing
      ? strategies.map((s) => (s.id === existing.id ? saved : s))
      : [...strategies, saved];
    set({ strategies: list, strategy: saved });
    edit(saved);
    if (!existing) award("strategy", 30);
    toast.success(t("Đã lưu và chọn chiến lược", "Strategy saved and selected"));
    return saved;
  }
  function open(path: string) {
    if (!save()) return;
    router.push(path);
  }
  function remove() {
    if (!existing) return;
    const next = strategies.filter((s) => s.id !== existing.id);
    set({ strategies: next, strategy: strategy.id === existing.id ? presets[0] : strategy });
    edit(example(tf));
    confirm(false);
    toast.success(t("Đã xóa chiến lược", "Strategy deleted"));
  }
  async function load(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;
    if (selected.size > MAX_FILE) {
      toast.error(t("Tệp vượt quá 64 KB.", "File exceeds 64 KB."));
      return;
    }
    try {
      edit(parseDraft(await selected.text()));
      toast.success(t("Đã nhập thành bản nháp mới.", "Imported as a new draft."));
    } catch {
      toast.error(
        t(
          "Tệp không hợp lệ. Hãy dùng JSON do trình tạo chiến lược xuất ra.",
          "Invalid file. Use JSON exported from the strategy builder.",
        ),
      );
    }
  }
  function download() {
    const saved = compileDraft(draft, draft.id);
    const blob = new Blob([JSON.stringify(saved, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = (saved.name[lang].replace(/[^\p{L}\p{N}_-]+/gu, "-") || "strategy") + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <main className="page">
      <div className={styles.heading}>
        <div>
          <span className="eyebrow">
            <Workflow size={15} />
            {t("Bộ quy tắc", "Rule editor")}
          </span>
          <h1>{t("Tạo chiến lược", "Strategy builder")}</h1>
        </div>
        <div className="flex gap-2 flex-wrap">
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={load}
          />
          <Button variant="outline" onClick={() => file.current?.click()}>
            <Upload />
            {t("Nhập JSON", "Import JSON")}
          </Button>
          <Button variant="outline" disabled={!!strategyIssue(draft, lang)} onClick={download}>
            <Download />
            {t("Xuất JSON", "Export JSON")}
          </Button>
        </div>
      </div>
      <p className="page-intro">
        {t(
          "Ghép các điều kiện trên nến đã đóng, chọn cách thoát lệnh rồi thử lại với dữ liệu quá khứ.",
          "Combine rules on closed candles, choose your exits and try them on past data.",
        )}
      </p>
      <div className={styles.grid}>
        <section className={"glass " + styles.editor}>
          <div className={styles.heading}>
            <label className="field flex-1">
              {t("Tên chiến lược", "Strategy name")}
              <input
                value={draft.name[lang]}
                maxLength={72}
                onChange={(e) => update({ name: L(e.target.value) })}
                placeholder={t("Đặt tên cho chiến lược", "Name your strategy")}
              />
            </label>
            <div className="segment" role="group" aria-label={t("Hướng lệnh", "Side")}>
              {(["BUY", "SELL"] as const).map((s) => (
                <button
                  key={s}
                  className={s === side ? "active" : ""}
                  aria-pressed={s === side}
                  onClick={() => update({ side: s })}
                >
                  <span className={"flex gap-1 items-center " + (s === "BUY" ? "positive" : "negative")}>
                    {s === "BUY" ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                    {s}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="flex items-center gap-2 mb-2">
              <Braces size={18} className="violet" />
              {t("Điều kiện vào lệnh", "Entry conditions")}
              <span className="badge ml-auto">
                {conditions.length} / {MAX_ROWS}
              </span>
            </h2>
            <p className="text-xs muted mb-4">
              {t(
                "Tất cả điều kiện phải thỏa mãn tại cùng một thời điểm.",
                "All conditions must hold at the same time.",
              )}
            </p>
            <div className="grid gap-2.5">
              {conditions.map((r, i) => (
                <ConditionRow
                  key={i}
                  index={i}
                  value={r}
                  change={(v) => update({ conditions: conditions.map((p, j) => (j === i ? v : p)) })}
                  remove={() => update({ conditions: conditions.filter((_, j) => j !== i) })}
                  canRemove={conditions.length > 1}
                />
              ))}
            </div>
            <Button
              variant="ghost"
              className="mt-3"
              disabled={conditions.length >= MAX_ROWS}
              onClick={() => update({ conditions: [...conditions, rule("signal")] })}
            >
              <Plus />
              {t("Thêm điều kiện", "Add condition")}
            </Button>
          </div>
          <div className={styles.risk}>
            <h2 className="flex items-center gap-2 mb-4">
              <ShieldCheck size={18} className="cyan" />
              {t("Dừng lỗ và chốt lời", "Stop and target")}
            </h2>
            <RiskOptions
              s={draft}
              change={(patch) =>
                update({ stop: patch.stop ?? draft.stop, target: patch.target ?? draft.target })
              }
            />
          </div>
          <div>
            {issue && (
              <div role="alert" className="negative mb-3 text-sm">
                {issue}
              </div>
            )}
            <div className="flex gap-2 flex-wrap">
              <Button onClick={save} disabled={!!issue}>
                <Save />
                {t("Lưu chiến lược", "Save strategy")}
              </Button>
              <Button variant="secondary" disabled={!!issue} onClick={() => open("/backtest")}>
                <FlaskConical />
                Backtest
              </Button>
              <Button variant="ghost" disabled={!!issue} onClick={() => open("/trade")}>
                <ChartCandlestick />
                {t("Mở biểu đồ", "Open chart")}
              </Button>
            </div>
            <p className="text-xs muted mt-3">
              {t(
                "Backtest và Mở biểu đồ sẽ lưu bản hiện tại trước khi chuyển trang.",
                "Backtest and Open chart save this draft before continuing.",
              )}
            </p>
          </div>
        </section>
        <aside className="grid content-start gap-4 min-w-0">
          <section className={"panel " + styles.summary}>
            <div className={styles.heading}>
              <h3>{t("Kịch bản", "Preview")}</h3>
              <span className="badge">
                {symbol} · {tf}
              </span>
            </div>
            <ol>
              {conditions.map((r, i) => (
                <li key={i}>
                  <span className="numeral">{r.tf === "chart" ? tf : r.tf}</span>
                  <span>{description(r, lang, side)}</span>
                </li>
              ))}
            </ol>
            <div
              className={
                "flex gap-2 items-center font-semibold " + (side === "BUY" ? "positive" : "negative")
              }
            >
              <ChevronRight size={16} />
              {sideLabel} · {t("Mô phỏng", "Simulation")}
            </div>
            <div className={styles.foot}>
              TP2{" "}
              <span className="numeral">
                {draft.target === "zone" ? t("Vùng đối diện", "Next zone") : "1 : " + draft.target}
              </span>
            </div>
          </section>
          <section className={"panel " + styles.library}>
            <div className={styles.heading}>
              <h3 className="flex items-center gap-2">
                <FolderOpen size={17} />
                {t("Đã lưu", "Saved")} · {strategies.length}
              </h3>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  edit({
                    ...example(tf),
                    name: L("Chiến lược mới", "New strategy"),
                    conditions: [rule("trend")],
                  })
                }
              >
                <Plus />
                {t("Mới", "New")}
              </Button>
            </div>
            {strategies.length === 0 && (
              <p className="text-xs leading-5 muted mt-3">
                {t(
                  "Chiến lược được lưu trên thiết bị này và xuất hiện trong danh sách phương pháp.",
                  "Save strategies on this device to include them in the methods menu.",
                )}
              </p>
            )}
            {strategies.map((s) => (
              <button
                key={s.id}
                className={styles.saved}
                aria-pressed={draft.id === s.id}
                onClick={() => {
                  if (s.conditions && s.side) edit({ ...s, conditions: s.conditions, side: s.side });
                }}
              >
                <span>{s.name[lang]}</span>
                <small className={s.side === "BUY" ? "positive" : "negative"}>{s.side}</small>
              </button>
            ))}
            {existing && (
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    update({
                      id: "",
                      name: L(
                        draft.name.vi.slice(0, 60) + " (bản sao)",
                        draft.name.en.slice(0, 60) + " (copy)",
                      ),
                    })
                  }
                >
                  <Copy />
                  {t("Nhân bản", "Duplicate")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => confirm(true)}>
                  <Trash2 />
                  {t("Xóa", "Delete")}
                </Button>
              </div>
            )}
            <p className="text-xs muted mt-3">
              {changed
                ? t("Bản nháp chưa lưu", "Unsaved draft")
                : t("Đã lưu trên thiết bị", "Saved on device")}
            </p>
          </section>
        </aside>
      </div>
      <Modal
        open={deleting}
        title={t("Xóa chiến lược?", "Delete strategy?")}
        onClose={() => confirm(false)}
      >
        <p className="mb-5 break-words">{existing?.name[lang]}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => confirm(false)}>
            {t("Hủy", "Cancel")}
          </Button>
          <Button variant="sell" onClick={remove}>
            <Trash2 />
            {t("Xóa", "Delete")}
          </Button>
        </div>
      </Modal>
    </main>
  );
}
