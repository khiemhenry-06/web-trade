import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useApp } from "@/store/useApp";
import { price } from "@/lib/utils";
import { stats } from "@/engine/backtest/stats";
import type { Lang, Position, Report, ResultStats } from "@/engine/types";
import { curves, date, formatWhen, palette, percent, signed, usd, type Run } from "./model";
import styles from "./backtest.module.css";

const factor = (v: ResultStats) => (v.factor == null ? "—" : v.factor.toFixed(2));
const currency = (n: number) => (n > 0 ? "positive" : n < 0 ? "negative" : "muted");
const number = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 0 });

function EquityChart({
  run,
  selected,
  choose,
  lang,
}: {
  run: Run;
  selected: number;
  choose: (i: number) => void;
  lang: Lang;
}) {
  const data = useMemo(() => curves(run), [run]);
  const short = run.end - run.start < 2 * 86400;
  const vi = lang === "vi";
  const tick = (v: number) => {
    const s = formatWhen(v);
    return short ? s.slice(11) : s.slice(8, 10) + "/" + s.slice(5, 7);
  };
  return (
    <section className={"glass " + styles.equity}>
      <div className={styles.chartTop}>
        <h2>{vi ? "Đường vốn" : "Equity curve"}</h2>
        <small>USD · {vi ? "Theo lệnh đã đóng" : "Closed trades"}</small>
      </div>
      <div className={styles.legends}>
        {run.reports.map(({ name }, i) => (
          <button key={i} type="button" aria-pressed={i === selected} onClick={() => choose(i)}>
            <i style={{ background: palette[i % palette.length] }} /> {name[lang]}
          </button>
        ))}
      </div>
      <div className={styles.plot}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={data} margin={{ left: 0, right: 14, top: 10, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" />
            <XAxis
              dataKey="time"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickFormatter={tick}
              minTickGap={26}
              tickMargin={8}
              stroke="var(--muted)"
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="number"
              domain={[
                (v: number) => v - Math.max(1, run.capital * 0.002),
                (v: number) => v + Math.max(1, run.capital * 0.002),
              ]}
              width={62}
              tickFormatter={number}
              fontSize={10}
              tickMargin={7}
              stroke="var(--muted)"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted)", strokeDasharray: "3 5" }}
              labelFormatter={(t) => formatWhen(Number(t))}
              formatter={(v) => usd(Number(v))}
              contentStyle={{
                background: "var(--panel)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                fontSize: 12,
              }}
            />
            <ReferenceLine
              y={run.capital}
              stroke="var(--muted)"
              strokeOpacity={0.6}
              strokeDasharray="6 5"
            />
            {run.reports.map((report, i) => (
              <Line
                key={i}
                type="stepAfter"
                name={report.name[lang]}
                dataKey={"r" + i}
                isAnimationActive={false}
                stroke={palette[i % palette.length]}
                dot={false}
                strokeOpacity={selected === i ? 1 : 0.8}
                strokeWidth={i === selected ? 2.4 : 1.65}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function Metrics({ report, lang, capital }: { report: Report; lang: Lang; capital: number }) {
  const vi = lang === "vi",
    s = report.stats;
  const list = [
    [vi ? "Lợi nhuận mô phỏng" : "Simulated P&L", usd(s.pnl), currency(s.pnl), percent(s.pnl / capital)],
    [vi ? "Lệnh đã đóng" : "Closed trades", number(s.count), "", s.wins + " " + (vi ? "thắng" : "wins")],
    [
      vi ? "Tỷ lệ thắng" : "Win rate",
      s.count ? percent(s.winrate) : "—",
      "",
      vi ? "Theo số lệnh" : "By trade count",
    ],
    [
      vi ? "Sụt giảm lớn nhất" : "Max drawdown",
      percent(s.drawdown),
      s.drawdown ? "negative" : "",
      vi ? "Từ đỉnh vốn" : "From equity peak",
    ],
  ];
  return (
    <section className={styles.metrics}>
      {list.map(([label, value, color, caption]) => (
        <article key={label} className="panel">
          <span>{label}</span>
          <strong className={"numeral " + color}>{value}</strong>
          <small>{caption}</small>
        </article>
      ))}
    </section>
  );
}

function Headers({ lang, lead }: { lang: Lang; lead: string }) {
  const fields =
    lang === "vi"
      ? [
          lead,
          "Lệnh",
          "Tỷ lệ thắng",
          "Hệ số lợi nhuận",
          "R trung bình",
          "Kỳ vọng / lệnh",
          "Sụt giảm tối đa",
          "Chuỗi thắng / thua",
          "Lời & lỗ",
        ]
      : [
          lead,
          "Trades",
          "Win rate",
          "Profit factor",
          "Avg. R",
          "Expectancy",
          "Max drawdown",
          "Win / loss streak",
          "P&L",
        ];
  return (
    <thead>
      <tr>
        {fields.map((field) => (
          <th key={field}>{field}</th>
        ))}
      </tr>
    </thead>
  );
}
function StatCells({ s }: { s: ResultStats }) {
  return (
    <>
      <td>{s.count}</td>
      <td>{s.count ? percent(s.winrate) : "—"}</td>
      <td>{factor(s)}</td>
      <td>{s.count ? s.avgR.toFixed(2) + "R" : "—"}</td>
      <td>{s.count ? usd(s.expectancy) : "—"}</td>
      <td>{percent(s.drawdown)}</td>
      <td>
        {s.longWins} / {s.longLosses}
      </td>
      <td className={currency(s.pnl)}>{usd(s.pnl)}</td>
    </>
  );
}

type Group = "method" | "session" | "day";
function breakdown(report: Report, lang: Lang, by: Group, balance: number): [string, ResultStats][] {
  const days =
    lang === "vi"
      ? ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"]
      : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  if (by === "day")
    return Object.entries(report.groups.day)
      .sort(([a], [b]) => ((+a + 6) % 7) - ((+b + 6) % 7))
      .map(([day, s]) => [days[Number(day)], s]);
  if (by === "method") {
    const buckets = new Map<string, Position[]>();
    for (const p of report.trades) {
      const tags = new Set(p.setup?.checklist.filter((v) => v.passed).map((v) => v.label[lang]));
      for (const key of tags) {
        const group = buckets.get(key) ?? [];
        group.push(p);
        buckets.set(key, group);
      }
    }
    if (buckets.size) return Array.from(buckets, ([k, v]) => [k, stats(v, balance)]);
    return Object.entries(report.groups.method).map(([k, v]) => [k || report.name[lang], v]);
  }
  return Object.entries(report.groups.session);
}

function Groups({ report, lang, capital }: { report: Report; lang: Lang; capital: number }) {
  const vi = lang === "vi";
  const [group, setGroup] = useState<Group>("session");
  const rows = useMemo(() => breakdown(report, lang, group, capital), [report, lang, group, capital]);
  const titles = {
    session: vi ? "Phiên" : "Session",
    day: vi ? "Thứ trong tuần" : "Weekday",
    method: vi ? "Phương pháp" : "Method",
  };
  return (
    <section className={"panel " + styles.results}>
      <div className={styles.chartTop}>
        <h2>{vi ? "Phân tích theo nhóm" : "Breakdown"}</h2>
        <div className="segment">
          {(["session", "day", "method"] as Group[]).map((g) => (
            <button
              key={g}
              className={g === group ? "active" : ""}
              aria-pressed={g === group}
              onClick={() => setGroup(g)}
            >
              {titles[g]}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.scroll}>
        <table className="dataTable">
          <Headers lang={lang} lead={titles[group]} />
          <tbody>
            {rows.map(([title, s]) => (
              <tr key={title}>
                <td>{title}</td>
                <StatCells s={s} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {group === "method"
          ? vi
            ? "Gom theo các điều kiện đã xác nhận. Một lệnh có thể thuộc nhiều nhóm."
            : "Grouped by passed checks. A trade may appear in more than one group."
          : vi
            ? "Nhóm theo giờ mở lệnh. Ngày trong tuần dùng UTC+7."
            : "Grouped by entry time. Weekdays use UTC+7."}
      </p>
    </section>
  );
}

function TradeList({ report, lang }: { report: Report; lang: Lang }) {
  const vi = lang === "vi",
    size = 10;
  const [page, setPage] = useState(0);
  const last = Math.ceil(report.trades.length / size) - 1;
  const trades = report.trades.slice(page * size, page * size + size);
  return (
    <section className={"panel " + styles.results}>
      <div className={styles.chartTop}>
        <h2>{vi ? "Chi tiết lệnh" : "Trade details"}</h2>
        <div className={styles.pagination}>
          <button
            type="button"
            onClick={() => setPage(page - 1)}
            disabled={!page}
            aria-label={vi ? "Trang trước" : "Previous"}
          >
            <ChevronLeft size={16} />
          </button>
          {page + 1} / {last + 1}
          <button
            type="button"
            onClick={() => setPage(page + 1)}
            disabled={page >= last}
            aria-label={vi ? "Trang sau" : "Next"}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className={styles.scroll}>
        <table className="dataTable">
          <thead>
            <tr>
              {(vi
                ? [
                    "Vào lệnh · UTC+7",
                    "Hướng",
                    "Giá vào",
                    "SL gốc",
                    "Đóng lệnh · UTC+7",
                    "Thoát cuối",
                    "R",
                    "Kết quả",
                    "Điều kiện",
                  ]
                : [
                    "Entry · UTC+7",
                    "Side",
                    "Entry price",
                    "Initial SL",
                    "Close · UTC+7",
                    "Final exit",
                    "R",
                    "P&L",
                    "Checks",
                  ]
              ).map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trades.map((p) => (
              <tr key={p.id}>
                <td>{formatWhen(p.time)}</td>
                <td className={p.side === "BUY" ? "positive" : "negative"}>{p.side}</td>
                <td>{price(p.entry, p.symbol)}</td>
                <td>{price(p.initialSL, p.symbol)}</td>
                <td>{p.closed && formatWhen(p.closed)}</td>
                <td>{p.exits.at(-1)?.kind}</td>
                <td>{signed(p.r)}</td>
                <td className={currency(p.profit)}>{usd(p.profit)}</td>
                <td>
                  <details>
                    <summary>
                      {vi ? "Xem" : "Review"} <ChevronDown size={14} />
                    </summary>
                    <ol>
                      {p.reasons.map((r, i) => (
                        <li key={i}>{r[lang]}</li>
                      ))}
                    </ol>
                    {p.exits.map((x, i) => (
                      <div key={i}>
                        {x.kind} · {percent(x.fraction)} · {price(x.price, p.symbol)} ·{" "}
                        {signed(x.result)}R
                      </div>
                    ))}
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ReportView({ run, stale }: { run: Run; stale: boolean }) {
  const lang = useApp((s) => s.lang);
  const vi = lang === "vi";
  const [selected, choose] = useState(0);
  const current = run.reports[selected];
  return (
    <div className={styles.report}>
      <div className={styles.headline}>
        <span className="eyebrow">
          <ChartNoAxesCombined size={16} />
          {run.automatic ? (vi ? "Bản chạy mẫu" : "Sample run") : vi ? "Kết quả" : "Results"}
        </span>
        <small>
          {run.symbol} · {run.tf} · {run.provider} · {date(run.start)} – {date(run.end)} ·{" "}
          {number(run.count)} {vi ? "nến" : "bars"} · {usd(run.capital)} · {run.risk}% ·{" "}
          {run.spread || run.slippage
            ? "spread " +
              run.spread +
              (vi ? ", trượt giá " : ", slippage ") +
              run.slippage
            : vi
              ? "chưa trừ chi phí"
              : "no costs"}
        </small>
      </div>
      {stale && (
        <p className={styles.warning}>
          <Info size={15} />
          {vi
            ? "Đang hiển thị báo cáo trước. Chạy lại để áp dụng thông số mới."
            : "Showing the last run. Run again to apply your changes."}
        </p>
      )}
      <div className={styles.dashboard}>
        <EquityChart {...{ run, selected, choose, lang }} />
        <Metrics report={current} lang={lang} capital={run.capital} />
      </div>
      <section className={"panel " + styles.results}>
        <div className={styles.chartTop}>
          <h2>{vi ? "Hiệu quả chiến lược" : "Strategy performance"}</h2>
          <small>{vi ? "Chọn chiến lược để xem chi tiết" : "Select a strategy to inspect it"}</small>
        </div>
        <div className={styles.scroll}>
          <table className="dataTable">
            <Headers lang={lang} lead={vi ? "Chiến lược" : "Strategy"} />
            <tbody>
              {run.reports.map(({ name, stats }, i) => (
                <tr key={i} className={i === selected ? styles.selected : ""}>
                  <td>
                    <button onClick={() => choose(i)} aria-pressed={i === selected}>
                      <i style={{ background: palette[i % palette.length] }} />
                      {name[lang]}
                    </button>
                  </td>
                  <StatCells s={stats} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {run.spread || run.slippage
            ? vi
              ? "Đã trừ spread và trượt giá vào R và lãi/lỗ từng lệnh. Chưa tính phí hoa hồng và phí qua đêm. "
              : "Spread and slippage are deducted from each trade's R and P&L. Commissions and swaps are excluded. "
            : vi
              ? "Chưa trừ phí, chênh lệch mua bán hoặc trượt giá. "
              : "Excludes fees, spread and slippage. "}
          {vi
            ? "Lệnh còn mở chưa tính vào báo cáo. Hệ số lợi nhuận hiển thị dấu gạch ngang khi không có lệnh lỗ."
            : "Open trades are excluded. Profit factor is undefined when there are no losses."}
        </p>
      </section>
      <div className={styles.detailTitle}>
        <i style={{ background: palette[selected % palette.length] }} />
        <strong>{current.name[lang]}</strong>
        {current.open && <span className="badge">{vi ? "Còn 1 lệnh mở" : "1 trade still open"}</span>}
      </div>
      {current.stats.count ? (
        <>
          <Groups report={current} lang={lang} capital={run.capital} />
          <TradeList report={current} key={selected} lang={lang} />
        </>
      ) : (
        <p className={styles.empty}>
          {vi
            ? "Chưa có lệnh đóng trong khoảng này. Hãy thử mở rộng khoảng thời gian."
            : "No closed trades during this period. Try a longer range."}
        </p>
      )}
    </div>
  );
}
