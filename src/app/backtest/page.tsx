"use client";

import Link from "next/link";
import { FlaskConical, Workflow } from "lucide-react";
import { useApp } from "@/store/useApp";
import { BacktestLab } from "@/components/backtest/BacktestLab";
import styles from "@/components/backtest/backtest.module.css";

export default function BacktestPage() {
  const { lang, provider, symbol, tf, strategy, risk, capital } = useApp();
  const vi = lang === "vi";
  return (
    <main className={"page " + styles.page}>
      <div className={styles.top}>
        <div>
          <span className="eyebrow">
            <FlaskConical size={15} />
            {vi ? "Phòng mô phỏng" : "Simulation lab"}
          </span>
          <h1>{vi ? "Backtest chiến lược" : "Strategy backtest"}</h1>
        </div>
        <Link href="/builder" className="btn secondary">
          <Workflow />
          {vi ? "Tạo chiến lược" : "Build strategy"}
        </Link>
      </div>
      <BacktestLab key={JSON.stringify([provider, symbol, tf, strategy, risk, capital])} />
    </main>
  );
}
