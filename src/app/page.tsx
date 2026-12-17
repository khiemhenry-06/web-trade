"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Pause,
  BookOpen,
  Workflow,
  Rewind,
  FlaskConical,
  Sparkles,
  Layers,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ChartContainer from "@/components/chart/ChartContainer";
import { getSample } from "@/data/sampleGenerator";
import { presets } from "@/engine/confluence/presets";
import { EngineClient } from "@/lib/worker";
import { useApp, choose } from "@/store/useApp";
import type { Candle } from "@/engine/core/types";
import type { Analysis } from "@/engine/types";
import { clock, price } from "@/lib/utils";
import { explain } from "@/engine/explain/explainer";
import "./home.css";
function Demo() {
  const { lang, light } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  const [running, go] = useState(true),
    [demo, update] = useState<{ bars: Candle[]; a: Analysis }>();
  useEffect(() => {
    if (!running) return;
    const engine = new EngineClient(),
      data = getSample("M15");
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    let i = demo ? data.findIndex((c) => c.time === demo.bars.at(-1)?.time) + 1 : 1840;
    const step = async () => {
      if (i >= 1970) i = 1840;
      const candles = data.slice(i - 399, ++i);
      try {
        const { a } = await engine.run({
          type: "analyze",
          input: {
            symbol: "XAU/USD",
            timeframe: "M15",
            strategy: { ...presets[0], params: { supportResistance: { zones: 1 } } },
          },
          candles,
          history: 6,
        });
        if (active) {
          update({ bars: candles, a });
          timer = setTimeout(step, a.setup ? 3150 : 1450);
        }
      } catch {
        if (active) go(false);
      }
    };
    void step();
    return () => {
      active = false;
      clearTimeout(timer);
      engine.dispose();
    };
    // The previous frame is only read when the user resumes playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  const bar = demo?.bars.at(-1),
    event = demo?.a.events.at(-1);
  const detail = event && explain(event, lang, "learner");
  return (
    <div className="demoWindow">
      <div className="demoHeader">
        <div className="coin">
          <Layers size={18} />
        </div>
        <div>
          <b>XAU/USD</b> <span className="muted">· M15</span>
          <div className="demoSource">{t("Vàng / Đô la Mỹ", "Gold / US Dollar")}</div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="demoPill">
            <i className={running ? "" : "paused"} />
            {t("Phát lại mẫu", "Sample replay")}
          </span>
          <Button
            size="icon"
            variant="secondary"
            aria-label={running ? "Pause" : "Play"}
            onClick={() => go(!running)}
          >
            {running ? <Pause size={14} /> : <Play />}
          </Button>
        </div>
      </div>
      <div className="demoCanvas">
        {demo && (
          <ChartContainer
            compact
            symbol="XAU/USD"
            timeframe="M15"
            lang={lang}
            level="learner"
            candles={demo.bars}
            drawings={demo.a.drawings}
            light={light}
          />
        )}
      </div>
      <div className="demoText">
        <div className="sparkTile">
          <Sparkles size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex gap-2 flex-wrap items-baseline">
            <b>{detail?.title ?? t("Theo dõi nến", "Watch the bar")}</b>
            <span className="numeral">{event ? clock(event.time) : bar && clock(bar.time)}</span>
          </div>
          <p>
            {detail?.body ??
              (bar
                ? t("Nến vừa đóng tại ", "Latest close ") +
                  price(bar.close) +
                  ". " +
                  t("Hãy xem phản ứng ở vùng giá gần nhất.", "Watch the reaction at the nearest zone.")
                : t("Đang chuẩn bị dữ liệu mô phỏng…", "Preparing simulated data…"))}
          </p>
        </div>
      </div>
    </div>
  );
}
const choices = [
  [
    Rewind,
    "trade",
    "Luyện với Replay",
    "Practice with Replay",
    "Dừng ở tín hiệu, đọc lời giải rồi mở từng nến để kiểm tra dự đoán.",
    "Pause at a signal, read the rationale and reveal one bar at a time.",
  ],
  [
    Workflow,
    "builder",
    "Tạo chiến lược",
    "Build a strategy",
    "Ghép điều kiện theo xu hướng, vùng giá và chỉ báo trên nhiều khung thời gian.",
    "Combine trend, zone and indicator rules across multiple timeframes.",
  ],
  [
    FlaskConical,
    "backtest",
    "So sánh kết quả",
    "Compare outcomes",
    "Đối chiếu đường vốn, mức sụt giảm và chuỗi thắng thua trên cùng dữ liệu.",
    "Compare equity, drawdown and streaks on the same price history.",
  ],
] as const;
export default function Home() {
  const lang = useApp((s) => s.lang),
    t = (v: string, e: string) => choose(lang, v, e);
  return (
    <main className="home">
      <div className="homeWrap">
        <section className="hero">
          <div className="pitch">
            <div className="introTag">
              <i />
              {t("PHÒNG THỰC HÀNH GIAO DỊCH", "INTERACTIVE TRADING LAB")}
            </div>
            <h1>
              {t("Đọc biểu đồ.", "Read the chart.")}
              <br />
              <span>{t("Hiểu từng nến.", "Know the why.")}</span>
            </h1>
            <p>
              {t(
                "Tự tìm vùng giá, thử một chiến lược và xem vì sao tín hiệu xuất hiện. Luyện tập trên biểu đồ vàng, forex và crypto với tài khoản mô phỏng.",
                "Find price zones, test a strategy and see why a signal appeared. Practice with gold, forex and crypto on a simulated account.",
              )}
            </p>
            <div className="heroButtons">
              <Button asChild size="lg">
                <Link href="/trade">
                  {t("Bắt đầu học", "Start learning")}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/learn">
                  <BookOpen />
                  {t("Xem bài học", "Browse lessons")}
                </Link>
              </Button>
            </div>
            <div className="hint">
              <ShieldCheck size={15} />
              {t("Không cần đăng ký · Không dùng tiền thật", "No sign-up · No real money")}
            </div>
          </div>
          <Demo />
        </section>
        <div className="homeRail">
          <h2>{t("Công cụ thực hành", "Practice tools")}</h2>
          <Link href="/glossary">
            {t("Tra thuật ngữ", "Glossary")} <ChevronRight size={14} />
          </Link>
        </div>
        <section className="features">
          {choices.map(([Icon, route, vi, en, body, copy]) => (
            <Link key={route} href={"/" + route} className="homeFeature">
              <div className="featureHeader">
                <span>
                  <Icon size={21} />
                </span>
                <h3>{t(vi, en)}</h3>
                <ArrowUpRight className="ml-auto muted" size={18} />
              </div>
              <p>{t(body, copy)}</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
