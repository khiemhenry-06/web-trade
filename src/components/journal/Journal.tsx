"use client";
import { useState, useEffect } from "react";
import { liveQuery } from "dexie";
import { toast } from "sonner";
import { Download, NotebookPen } from "lucide-react";
import Image from "next/image";
import { db } from "@/lib/db";
import { useApp, choose } from "@/store/useApp";
import type { JournalEntry } from "@/engine/types";
import { dateInput, price, saveFile } from "@/lib/utils";
import { Button } from "../ui/button";
import { Modal } from "../ui/dialog";

export function useJournal() {
  const [rows, update] = useState<JournalEntry[]>([]);
  useEffect(() => {
    const sub = liveQuery(() => db.journal.orderBy("time").reverse().toArray()).subscribe({
      next: update,
      error: () => toast.error("IndexedDB unavailable"),
    });
    return () => sub.unsubscribe();
  }, []);
  return rows;
}
function csvCell(v: unknown) {
  let str = String(v ?? "");
  if (typeof v === "string" && /^\s*[=+@-]/.test(str)) str = "'" + str;
  return '"' + str.replaceAll('"', '""') + '"';
}
export function Journal({ compact = false }: { compact?: boolean }) {
  const rows = useJournal(),
    { lang } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [filter, search] = useState(""),
    [kind, side] = useState(""),
    [result, setResult] = useState(""),
    [editing, edit] = useState<JournalEntry>();
  const shown = rows.filter(
    (r) =>
      (!kind || r.side === kind) &&
      (!result ||
        (result === "archived"
          ? r.archived
          : result === "open"
            ? !r.closed && !r.archived
            : r.closed && (result === "win" ? r.r > 0 : r.r < 0))) &&
      [r.symbol, r.method, r.tags, r.emotion, r.note, dateInput(r.time)]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  function download() {
    const values = [
      [
        "Opened UTC+7",
        "Symbol",
        "TF",
        "Side",
        "Method",
        "Entry",
        "SL",
        "TP1",
        "TP2",
        "TP3",
        "Closed UTC+7",
        "R",
        "USD",
        "Reason",
        "Emotion",
        "Tags",
        "Note",
        "Status",
      ],
      ...shown.map((r) => [
        dateInput(r.time),
        r.symbol,
        r.timeframe,
        r.side,
        r.method,
        r.entry,
        r.initialSL,
        r.tp1,
        r.tp2,
        r.tp3,
        r.closed && dateInput(r.closed),
        r.r,
        r.profit,
        r.reasons.map((v) => v[lang]).join(" "),
        r.emotion,
        r.tags,
        r.note,
        r.archived ? "archived" : r.closed ? "closed" : "open",
      ]),
    ];
    saveFile(
      "TradeMentor.csv",
      "\ufeff" + values.map((row) => row.map(csvCell).join(",")).join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  return (
    <div className={compact ? "" : "panel overflow-hidden"}>
      <div className="flex gap-2 items-center flex-wrap p-3">
        <input
          value={filter}
          onChange={(e) => search(e.target.value)}
          className="flex-1"
          placeholder={t("Mã, cảm xúc, nhãn, ghi chú…", "Symbol, emotion, tags, notes…")}
        />
        <select aria-label="Side" value={kind} onChange={(e) => side(e.target.value)}>
          <option value="">BUY / SELL</option>
          <option>BUY</option>
          <option>SELL</option>
        </select>
        <select aria-label="Result" value={result} onChange={(e) => setResult(e.target.value)}>
          <option value="">{t("Tất cả", "All")}</option>
          <option value="open">{t("Đang mở", "Open")}</option>
          <option value="archived">{t("Đã tua qua", "Rewound")}</option>
          <option value="win">{t("Thắng", "Win")}</option>
          <option value="loss">{t("Thua", "Loss")}</option>
        </select>
        <Button variant="secondary" onClick={download}>
          <Download /> CSV
        </Button>
      </div>
      {shown.length ? (
        <div className="overflow-auto">
          <table className="dataTable">
            <thead>
              <tr>
                {[
                  "UTC+7",
                  t("Mã", "Symbol"),
                  t("Hướng", "Side"),
                  "Entry",
                  "R",
                  "USD",
                  t("Nhãn", "Tags"),
                  "",
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>{dateInput(r.time).replace("T", " ")}</td>
                  <td>
                    {r.symbol} {r.timeframe}
                  </td>
                  <td className={r.side === "BUY" ? "positive" : "negative"}>{r.side}</td>
                  <td>{price(r.entry, r.symbol)}</td>
                  <td>
                    {r.archived
                      ? t("Đã tua qua", "Rewound")
                      : r.closed
                        ? r.r.toFixed(2)
                        : t("Mở", "Open")}
                  </td>
                  <td className={r.profit < 0 ? "negative" : "positive"}>{r.profit.toFixed(2)}</td>
                  <td>{r.tags}</td>
                  <td>
                    <Button variant="ghost" size="sm" onClick={() => edit(r)}>
                      <NotebookPen />
                      {t("Chi tiết", "Details")}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid justify-items-center gap-3 muted px-4 py-8 text-center">
          <NotebookPen size={28} />
          {t(
            "Chưa có lệnh phù hợp. Lệnh mô phỏng sẽ được lưu tự động.",
            "No matching trades. Simulated entries will be saved here.",
          )}
        </div>
      )}
      {editing && (
        <Modal
          wide
          open
          title={editing.side + " · " + editing.symbol + " " + editing.timeframe}
          onClose={() => edit(undefined)}
        >
          <div className="grid gap-3">
            <p className="muted">
              {dateInput(editing.time).replace("T", " ")} · {editing.method} · {editing.r.toFixed(2)}R ·{" "}
              {price(editing.profit)} USD
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {[editing.image, editing.exitImage].map((url, i) =>
                url ? (
                  <Image
                    key={i}
                    alt={i ? "Exit" : "Entry"}
                    src={url}
                    width={900}
                    height={500}
                    unoptimized
                    className="w-full h-auto rounded-lg"
                  />
                ) : null,
              )}
            </div>
            {editing.reasons.map((r, i) => (
              <p className="text-sm" key={i}>
                {r[lang]}
              </p>
            ))}
            <p className="numeral text-xs">
              {editing.exits
                .map(
                  (e) =>
                    e.kind + " @ " + price(e.price, editing.symbol) + " (" + e.result.toFixed(2) + "R)",
                )
                .join(" · ")}
            </p>
            {(["emotion", "tags", "note"] as const).map((k, i) => (
              <label key={k} className="field">
                {t(
                  ["Cảm xúc", "Nhãn", "Ghi chú & bài học"][i],
                  ["Emotion", "Tags", "Notes and lessons"][i],
                )}
                <textarea
                  rows={i === 2 ? 3 : 1}
                  value={editing[k] ?? ""}
                  onChange={(e) => edit({ ...editing, [k]: e.target.value })}
                />
              </label>
            ))}
            <Button
              onClick={async () => {
                const { note, emotion, tags } = editing;
                await db.journal.update(editing.id, { note, emotion, tags });
                edit(undefined);
                toast.success(t("Đã lưu", "Saved"));
              }}
            >
              {t("Lưu ghi chú", "Save notes")}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
