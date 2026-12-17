"use client";
import { useState } from "react";
import { choose, useApp } from "@/store/useApp";
import { price } from "@/lib/utils";
export function LotCalculator() {
  const { lang, capital, risk } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [funds, money] = useState(capital),
    [percent, size] = useState(risk),
    [distance, stop] = useState(50),
    [pip, tick] = useState(0.1);
  const loss = (funds * percent) / 100,
    lots = loss / (distance * 100 * pip);
  return (
    <div className="p-4">
      <div className="grid grid-cols-2 md:grid-cols-5 items-end gap-3">
        <label className="field">
          {t("Vốn USD", "Balance USD")}
          <input min={0} type="number" value={funds} onChange={(e) => money(+e.target.value)} />
        </label>
        <label className="field">
          {t("Rủi ro %", "Risk %")}
          <input
            min="0"
            max="100"
            step=".1"
            type="number"
            value={percent}
            onChange={(e) => size(+e.target.value)}
          />
        </label>
        <label className="field">
          SL (pip)
          <input min={1} type="number" value={distance} onChange={(e) => stop(+e.target.value)} />
        </label>
        <label className="field">
          USD / pip / oz
          <select value={pip} onChange={(e) => tick(+e.target.value)}>
            <option>0.1</option>
            <option>0.01</option>
          </select>
        </label>
        <b className="gold numeral py-2">
          {distance > 0 && funds > 0 && percent > 0 && percent <= 100
            ? (Math.floor(lots * 100) / 100).toFixed(2) + " lot"
            : "—"}
        </b>
      </div>
      <div className="text-xs mt-2 muted">
        XAU/USD · 1 lot = 100 oz · {t("Ngân sách rủi ro", "Risk budget")} {price(loss)} USD ·{" "}
        {t("Làm tròn xuống bước 0,01 lot", "Rounded down to 0.01 lot")}
      </div>
      {percent > 2 && (
        <p className="negative mt-1">
          {t("Cảnh báo rủi ro trên 2% mỗi lệnh.", "Warning: risk exceeds 2% per trade.")}
        </p>
      )}
    </div>
  );
}
