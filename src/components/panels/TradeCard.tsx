"use client";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight, Bot, Lightbulb } from "lucide-react";
import { useApp, choose } from "@/store/useApp";
import type { TradeSetup } from "@/engine/types";
import { price } from "@/lib/utils";
import { Button } from "../ui/button";
export type CardActions = { follow: () => void; skip: () => void; ask: () => void; filled: boolean };
export function TradeCard({ setup: s, follow, skip, ask, filled }: CardActions & { setup: TradeSetup }) {
  const { lang, symbol, tf, level } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const buy = s.side === "BUY",
    confidence = Math.round(100 * s.confidence);
  return (
    <motion.div className="tradeCard" initial={{ x: 18, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
      <div className="flex items-center gap-2">
        <span className={"inline-flex items-center gap-1 font-bold " + (buy ? "positive" : "negative")}>
          {buy ? <ArrowUpRight /> : <ArrowDownRight />}
          {s.side}
        </span>
        <b>
          {symbol} · {tf}
        </b>
        <span className="ml-auto badge">1:{+s.rr.toFixed(2)}</span>
      </div>
      <div className="flex justify-between text-xs muted mt-3">
        <span>{t("Điểm hợp lưu", "Confluence score")}</span>
        {confidence}%
      </div>
      <div className="score">
        <div style={{ width: confidence + "%" }} />
      </div>
      <div className="quotes">
        {[
          ["Entry", s.entry],
          ["SL", s.sl],
          ["TP1", s.tp1],
          ["TP2", s.tp2],
          ["TP3", s.tp3],
        ].map(([k, v], i) => (
          <span key={k}>
            {k}
            <b className={"numeral " + (i === 1 ? "negative" : i > 1 ? "positive" : "")}>
              {price(+v, symbol)}
            </b>
          </span>
        ))}
      </div>
      <p className="muted">
        {filled
          ? t("Đã khớp mô phỏng", "Simulated fill")
          : t(
              "Giá tham chiếu. Khớp ở giá mở nến tiếp theo.",
              "Indicative price. Fill at the next open.",
            )}
      </p>
      <h4>{t("Vì sao vào lệnh ở đây?", "Why here?")}</h4>
      {s.checklist
        .filter((c) => c.passed)
        .map((c, i) => (
          <div className="flex items-start gap-2 mb-2" key={i}>
            <span className="reasonNum">{i + 1}</span>
            <p>{level === "pro" ? c.label[lang] : c.explain[lang]}</p>
          </div>
        ))}
      <h4>{t("Vì sao SL ở đó?", "Why this stop?")}</h4>
      <p>
        {t("Mức dừng cách điểm vào ", "Stop distance: ")}
        <b>{price(Math.abs(s.entry - s.sl), symbol)}</b>.{" "}
        {t(
          "Quy tắc dùng đệm biến động ATR ngoài mốc vô hiệu.",
          "An ATR buffer extends the invalidation boundary.",
        )}
      </p>
      <h4>{t("Vì sao TP ở đó?", "Why these targets?")}</h4>
      <p>
        {t("Chốt lần lượt 50%, 25%, 25% ở ", "Scale out 50%, 25%, 25% at ")}
        {[s.tp1, s.tp2, s.tp3]
          .map((tp) => +(Math.abs(tp - s.entry) / Math.abs(s.sl - s.entry)).toFixed(2) + "R")
          .join(" / ")}
        .
      </p>
      <h4>{t("Kịch bản sai khi…", "Invalidation")}</h4>
      <p>{s.invalidation[lang]}</p>
      {level !== "pro" && (
        <div className="mt-3 flex gap-1 gold">
          <Lightbulb size={17} className="shrink-0" />
          {t(
            "Sau TP1, theo dõi việc dời SL về hòa vốn từ nến tới.",
            "After TP1, watch the stop move to break-even on the next bar.",
          )}
        </div>
      )}
      <div className="flex flex-wrap mt-4 gap-2">
        {!filled && (
          <>
            <Button onClick={follow}>{t("Theo lệnh này", "Follow setup")}</Button>
            <Button variant="secondary" onClick={skip}>
              {t("Bỏ qua", "Skip")}
            </Button>
          </>
        )}
        <Button variant="ghost" onClick={ask}>
          <Bot />
          {t("Hỏi AI", "Ask AI")}
        </Button>
      </div>
    </motion.div>
  );
}
