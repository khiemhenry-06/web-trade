"use client";
import { useState } from "react";
import type { Analysis } from "@/engine/types";
import type { Candle } from "@/engine/core/types";
import { useApp, choose } from "@/store/useApp";
import { price } from "@/lib/utils";
import { Button } from "../ui/button";
export function ChartQuiz({
  type,
  a,
  bar,
  guess,
  finish,
}: {
  type: string;
  a: Analysis;
  bar: Candle;
  guess?: number;
  finish: () => void;
}) {
  const { lang, award, symbol } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [answer, submit] = useState<{ correct: boolean; msg: string }>();
  const trend = type === "trend",
    entry = type === "entry";
  const level =
    (entry ? a.setup?.entry : a.setup?.sl) ??
    (entry ? bar.close : a.bias === "BUY" ? bar.low - 0.5 * a.atr : bar.high + 0.5 * a.atr);
  function check(v: string | number) {
    const correct = typeof v === "number" ? Math.abs(v - level) <= a.atr * 0.5 : v === a.trend;
    const names = { up: t("Tăng", "Up"), down: t("Giảm", "Down"), sideways: t("Đi ngang", "Range") };
    const detail = trend
      ? names[a.trend] +
        ". " +
        t(
          "So sánh hai đỉnh và hai đáy đã xác nhận gần nhất.",
          "Compare the last two confirmed highs and lows.",
        )
      : t("Mốc tham chiếu ", "Reference ") +
        price(level, symbol) +
        " ± " +
        price(a.atr * 0.5, symbol) +
        " · " +
        (entry
          ? t("Giá đóng nến xác nhận.", "Signal candle close.")
          : t("Mức dừng có đệm biến động.", "Invalidation level with volatility buffer."));
    submit({ correct, msg: detail });
    award(correct ? "quiz" : "practice", correct ? 40 : 5);
  }
  return (
    <div className="exercise">
      <b>
        {t("Bài tập", "Quiz")} ·{" "}
        {trend
          ? t("Xu hướng là gì?", "What is the trend?")
          : t("Chạm biểu đồ để chọn ", "Tap chart to place ") +
            (entry ? "Entry" : "SL") +
            " · " +
            a.bias}
      </b>
      {answer ? (
        <>
          <p className={answer.correct ? "positive" : "gold"}>
            {answer.correct
              ? t("Đúng! +40 XP", "Correct! +40 XP")
              : t("Thử lại lần sau. +5 XP", "Keep practicing. +5 XP")}{" "}
            {answer.msg}
          </p>
          <Button size="sm" onClick={finish}>
            {t("Chạy tiếp", "Continue")}
          </Button>
        </>
      ) : (
        <div className="flex gap-2 mt-2 flex-wrap">
          {trend ? (
            ["up", "down", "sideways"].map((v, i) => (
              <Button key={v} variant="secondary" size="sm" onClick={() => check(v)}>
                {t(["Tăng", "Giảm", "Đi ngang"][i], v)}
              </Button>
            ))
          ) : (
            <Button
              size="sm"
              disabled={guess === undefined}
              onClick={() => guess !== undefined && check(guess)}
            >
              {t("Chấm điểm", "Check")} {guess && price(guess, symbol)}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={finish}>
            {t("Bỏ qua", "Skip")}
          </Button>
        </div>
      )}
    </div>
  );
}
