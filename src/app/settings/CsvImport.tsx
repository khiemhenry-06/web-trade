"use client";
import { useEffect, useState, useRef } from "react";
import { AlertCircle, ArrowUpFromLine, FileSpreadsheet, Check } from "lucide-react";
import { toast } from "sonner";
import type { Candle, Timeframe } from "@/engine/core/types";
import { inferTimeframe, parseCSV } from "@/data/csvImport";
import { db } from "@/lib/db";
import { useApp, choose } from "@/store/useApp";
import { Button } from "@/components/ui/button";
import css from "./settings.module.css";

type Preview = { candles: Candle[]; tf: Timeframe };
const date = (t: number) => new Date(t * 1000).toISOString().slice(0, 16).replace("T", " ");

export function CsvImport() {
  const { lang, symbol, csvSymbol, set, award } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const [offset, setOffset] = useState("0");
  const [ticker, edit] = useState<string>();
  const name = (ticker ?? symbol).trim().toUpperCase();
  const [file, select] = useState<File>();
  const [error, showError] = useState("");
  const [preview, show] = useState<Preview>();
  const [busy, wait] = useState(false);
  const [saved, list] = useState<string[]>([]);
  const [allow, consent] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const existing = saved.includes(name);
  const valid = /^[A-Z0-9][A-Z0-9._/\-]{0,23}$/.test(name);
  const minutes = Number(offset) * 60;

  useEffect(() => {
    let alive = true;
    db.imports
      .toCollection()
      .primaryKeys()
      .then((keys) => {
        if (alive) list(keys);
      })
      .catch(() => showError("IndexedDB unavailable"));
    return () => {
      alive = false;
    };
  }, [csvSymbol]);
  useEffect(() => {
    let alive = true;
    show(undefined);
    showError("");
    consent(false);
    if (!file || !offset || !Number.isInteger(minutes) || Math.abs(minutes) > 840) return;
    file
      .text()
      .then((text) => {
        if (!alive) return;
        const candles = parseCSV(text, minutes);
        const tf = inferTimeframe(candles);
        show({ candles, tf });
      })
      .catch((e) => {
        if (alive) showError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [file, offset, minutes]);
  function activateSource(id: string, tf: Timeframe) {
    set({ provider: "csv", symbol: id, csvSymbol: id, tf, csvTf: tf });
    toast.success(t("Đã chọn dữ liệu CSV", "CSV selected"), {
      description: id + " · " + tf,
    });
  }
  async function save() {
    if (!preview || busy || !valid) return;
    wait(true);
    try {
      const row = { symbol: name, candles: preview.candles };
      if (existing && allow) await db.imports.put(row);
      else await db.imports.add(row);
      activateSource(name, preview.tf);
      award("import", 0);
      if (fileInput.current) fileInput.current.value = "";
      select(undefined);
      edit(undefined);
    } catch {
      showError(
        t(
          "Không lưu được. Kiểm tra dung lượng trình duyệt và mã đã có.",
          "Could not save. Check browser storage and existing symbols.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  async function activate(id: string) {
    const row = await db.imports.get(id).catch(() => undefined);
    if (row) activateSource(id, inferTimeframe(row.candles));
    else toast.error(t("Không đọc được tệp đã lưu.", "Saved file unavailable."));
  }
  return (
    <section className={"glass " + css.group}>
      <div className={css.heading}>
        <span>
          <FileSpreadsheet size={19} />
        </span>
        <h2>{t("Nhập dữ liệu CSV", "Import CSV")}</h2>
      </div>
      <div className="grid gap-3">
        {saved.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {saved.map((id) => (
              <Button
                key={id}
                variant="secondary"
                size="sm"
                onClick={() => activate(id)}
                disabled={busy}
              >
                {csvSymbol === id && <Check className="positive" />}
                {id}
              </Button>
            ))}
          </div>
        )}
        <p>
          {t(
            "Dùng tệp nến Dukascopy hoặc MT5. Dữ liệu được lưu trong trình duyệt để phát lại.",
            "Use a Dukascopy or MT5 candle file. Data stays in this browser for Replay.",
          )}
        </p>
        <div className={css.pair}>
          <label className="field">
            {t("Mã tài sản", "Symbol")}
            <input
              value={ticker ?? symbol}
              disabled={busy}
              maxLength={24}
              onChange={(e) => {
                edit(e.target.value);
                consent(false);
              }}
              placeholder="XAU/USD"
            />
          </label>
          <label className="field">
            {t("Múi giờ tệp (UTC ± giờ)", "File offset (UTC ± h)")}
            <input
              type="number"
              value={offset}
              disabled={busy}
              min="-14"
              max="14"
              step=".25"
              onChange={(e) => setOffset(e.target.value)}
            />
          </label>
        </div>
        <label className={css.drop}>
          <ArrowUpFromLine size={18} />
          {file?.name ?? t("Chọn hoặc thả tệp CSV", "Choose or drop a CSV file")}
          <input
            ref={fileInput}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            disabled={busy}
            aria-label={t("Chọn tệp CSV", "Choose CSV file")}
            onChange={(e) => select(e.target.files?.[0])}
          />
        </label>
        {!valid && (
          <p className={css.error}>
            {t("Dùng chữ A-Z, số, /, -, _ hoặc dấu chấm.", "Use A-Z, digits, /, -, _ or periods.")}
          </p>
        )}
        {(!offset || !Number.isInteger(minutes) || Math.abs(minutes) > 840) && (
          <p className={css.error}>
            {t("Nhập độ lệch từ −14 đến +14 giờ.", "Enter a UTC offset from −14 to +14.")}
          </p>
        )}
        {error && (
          <p role="alert" className={css.error}>
            {error}
          </p>
        )}
        {preview && (
          <div className={css.preview}>
            <b>
              {name} · {preview.tf} · {preview.candles.length.toLocaleString(lang)} {t("nến", "bars")}
            </b>
            <small className="muted">
              {date(preview.candles[0].time)} → {date(preview.candles.at(-1)!.time)} UTC
            </small>
            {preview.candles.length < 200 && (
              <p className={css.warning}>
                <AlertCircle className="inline" size={15} />{" "}
                {t(
                  "Dưới 200 nến. Một số chỉ báo cần thêm dữ liệu.",
                  "Under 200 bars. Some indicators need more history.",
                )}
              </p>
            )}
            {existing && (
              <label className="flex gap-2 items-center">
                <input type="checkbox" checked={allow} onChange={(e) => consent(e.target.checked)} />
                {t("Thay dữ liệu đã lưu cho ", "Replace saved data for ")}
                {name}
              </label>
            )}
            <Button disabled={busy || !valid || (existing && !allow)} onClick={save}>
              {busy ? t("Đang lưu…", "Saving…") : t("Lưu và chọn nguồn CSV", "Save and use CSV")}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
