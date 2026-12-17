"use client";
import { useState } from "react";
import { ChevronUp, ChevronDown, ArrowUpRight, ArrowDownRight } from "lucide-react";
import Link from "next/link";
import type { Position } from "@/engine/types";
import type { Side } from "@/engine/core/types";
import { choose, useApp } from "@/store/useApp";
import { stats } from "@/engine/backtest/stats";
import { price, dateInput } from "@/lib/utils";
import { Journal } from "../journal/Journal";
import { LotCalculator } from "../journal/LotCalculator";
import { Button } from "../ui/button";
export function TradeDock({
  position: p,
  history,
  manual,
  close,
  reset,
  balance,
  pending,
}: {
  position?: Position;
  history: Position[];
  manual: (side: Side) => void;
  close: () => void;
  reset: () => void;
  balance: number;
  pending: boolean;
}) {
  const [tab, select] = useState(0);
  const { lang, capital, auto, set, risk } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const s = stats(history, capital);
  const tabs = [
    t("Lệnh mở", "Position"),
    t("Lịch sử", "History"),
    t("Thống kê", "Statistics"),
    t("Nhật ký", "Journal"),
    t("Tính lot", "Lot size"),
  ];
  return (
    <div className="tradeDock" data-tour="account">
      <div className="tabs">
        {tabs.map((v, i) => (
          <button
            className={i === tab ? "active" : ""}
            onClick={() => select(i === tab ? -1 : i)}
            key={i}
          >
            {v}
            {!i && p ? " (1)" : ""}
          </button>
        ))}
        <button className="ml-auto" onClick={() => select(tab < 0 ? 0 : -1)} aria-label="Toggle">
          {tab < 0 ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>
      <div className="dockBody">
        {tab === 0 && (
          <>
            <div className="flex gap-3 items-center px-3 py-2 flex-wrap">
              <div>
                <div className="muted text-[10px]">DEMO · {risk}%</div>
                <b className="numeral">${price(balance)}</b>
              </div>
              <div className="segment">
                {[true, false].map((x) => (
                  <button
                    key={String(x)}
                    onClick={() => set({ auto: x })}
                    className={x === auto ? "active" : ""}
                  >
                    {x ? "Auto" : t("Thủ công", "Manual")}
                  </button>
                ))}
              </div>
              {p ? (
                <>
                  <b className={p.side === "BUY" ? "positive" : "negative"}>
                    {p.side} {price(p.entry, p.symbol)}
                  </b>
                  <span className="numeral">
                    SL {price(p.sl, p.symbol)} · TP {price(p.tp1, p.symbol)}
                  </span>
                  <Button size="sm" variant="secondary" onClick={close}>
                    {t("Đóng lệnh", "Close")}
                  </Button>
                </>
              ) : pending ? (
                <Button size="sm" variant="secondary" onClick={close}>
                  {t("Chờ mở nến · Hủy", "Awaiting open · Cancel")}
                </Button>
              ) : auto ? (
                <span className="muted">{t("Đang chờ tín hiệu", "Awaiting signal")}</span>
              ) : (
                <div className="flex gap-2">
                  <Button variant="buy" size="sm" onClick={() => manual("BUY")}>
                    <ArrowUpRight />
                    BUY
                  </Button>
                  <Button variant="sell" size="sm" onClick={() => manual("SELL")}>
                    <ArrowDownRight />
                    SELL
                  </Button>
                </div>
              )}
              <button className="ml-auto muted text-xs hover:underline" onClick={reset}>
                Reset
              </button>
            </div>
            {p && !p.auto && (
              <p className="px-3 pb-2 muted">
                {p.grade}/100 · {p.reasons[0][lang]}{" "}
                {t("Kéo SL/TP trên biểu đồ.", "Drag SL/TP on the chart.")}
              </p>
            )}
            {history.length >= 3 && history.slice(-3).every((p) => p.r < 0) && (
              <div className="gold px-3 pb-2">
                {t(
                  "Bạn vừa thua 3 lệnh liên tiếp. Hãy nghỉ một chút.",
                  "Three losses in a row. Take a break.",
                )}
              </div>
            )}
          </>
        )}
        {tab === 1 &&
          (history.length ? (
            <table className="dataTable">
              <tbody>
                {[...history].reverse().map((p) => (
                  <tr key={p.id}>
                    <td>{dateInput(p.time).replace("T", " ")}</td>
                    <td>{p.side}</td>
                    <td>{p.method}</td>
                    <td>{p.r.toFixed(2)}R</td>
                    <td>{price(p.profit)} USD</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-4 muted">
              {t("Chưa có lệnh đóng trong phiên này.", "No closed trades in this session.")}
            </div>
          ))}
        {tab === 2 && (
          <div className="flex p-4 flex-wrap gap-4">
            <span>
              {t("Số lệnh", "Trades")}: {s.count}
            </span>
            <span>Win rate {(s.winrate * 100).toFixed(1)}%</span>
            <span>Avg R {s.avgR.toFixed(2)}</span>
            <span>Max DD {(s.drawdown * 100).toFixed(1)}%</span>
            <Link className="violet" href="/backtest">
              {t("Chạy backtest", "Run backtest")} →
            </Link>
          </div>
        )}
        {tab === 3 && <Journal compact />}
        {tab === 4 && <LotCalculator />}
      </div>
    </div>
  );
}
