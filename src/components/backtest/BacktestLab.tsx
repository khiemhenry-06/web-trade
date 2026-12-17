import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, CircleAlert, LoaderCircle, Play, Plus, Settings2, Square, X } from "lucide-react";
import type { Candle } from "@/engine/core/types";
import type { Report, Strategy } from "@/engine/types";
import { presets } from "@/engine/confluence/presets";
import { history } from "@/data/useMarket";
import { tfSeconds } from "@/data/sampleGenerator";
import { EngineClient } from "@/lib/worker";
import { unix } from "@/lib/utils";
import { useApp } from "@/store/useApp";
import { SymbolSelect, FrameSelect } from "@/components/panels/MarketBar";
import { Button } from "@/components/ui/button";
import { ReportView } from "./ReportView";
import { date, palette, windowFor, type Run } from "./model";
import styles from "./backtest.module.css";

type Options = {
  from: string;
  through: string;
  capital: number;
  risk: number;
  spread: number;
  slippage: number;
  selected: Strategy[];
};
type Task = { cancel: AbortController; worker?: EngineClient };

function close(task?: Task) {
  task?.cancel.abort();
  task?.worker?.dispose();
}

export function BacktestLab() {
  const {
    provider,
    symbol,
    tf,
    strategy,
    strategies,
    lang,
    award,
    capital: initialCapital,
    risk: initialRisk,
  } = useApp();
  const vi = lang === "vi";
  const local = provider === "sample" || provider === "csv";
  const tfSec = tfSeconds[tf];
  const available = [strategy, ...strategies, ...presets].filter(
    (s, i, all) => all.findIndex((a) => a.id === s.id) === i,
  );
  const [selected, setSelected] = useState<Strategy[]>(() =>
    provider === "sample" && strategy.id === "beginner"
      ? [strategy, presets.find((s) => s.id === "sd")!]
      : [strategy],
  );
  const choices = available.filter((s) => !selected.some((a) => a.id === s.id));
  const [from, setFrom] = useState("");
  const [through, setThrough] = useState("");
  const [bounds, setBounds] = useState({ min: "", max: "" });
  const [capitalString, setCapital] = useState(String(initialCapital));
  const [riskString, setRisk] = useState(String(initialRisk));
  const [spreadString, setSpread] = useState("0");
  const [slippageString, setSlippage] = useState("0");
  const [busy, setBusy] = useState<number>();
  const [fault, setFault] = useState("");
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<Run>();
  const task = useRef<Task | undefined>(undefined);
  const stored = useRef<Candle[]>([]);
  const options = {
    from,
    through,
    capital: Number(capitalString),
    risk: Number(riskString),
    spread: Number(spreadString),
    slippage: Number(slippageString),
    selected,
  };
  const signature = JSON.stringify(options);
  const invalid =
    !from ||
    !through ||
    from > through ||
    options.capital <= 0 ||
    options.risk <= 0 ||
    options.risk > 100 ||
    !(options.spread >= 0) ||
    !(options.slippage >= 0) ||
    !selected.length;

  function cancel() {
    close(task.current);
    task.current = undefined;
    setBusy(undefined);
  }

  async function start(values: Options, automatic = false) {
    close(task.current);
    const job: Task = { cancel: new AbortController() };
    const signal = job.cancel.signal;
    task.current = job;
    setFault("");
    setBusy(0);
    try {
      const beginning = unix(values.from);
      const end = Math.min(unix(values.through) + 86399, Math.floor(Date.now() / 1000));
      const bars = local
        ? stored.current
        : await history(provider, symbol, tf, signal, Math.max(0, beginning - 450 * tfSec), end);
      if (signal.aborted) return;
      const window = windowFor(bars, values.from, values.through);
      if (!window)
        throw Error(
          vi
            ? "Cần ít nhất hai nến trong khoảng chọn. Hãy thử đổi ngày."
            : "Select an interval with at least two candles.",
        );
      const { candles, start } = window;
      const reports: Report[] = [];
      job.worker = new EngineClient();
      for (const [index, chosen] of values.selected.entries()) {
        setBusy(index + 1);
        reports.push(
          await job.worker.run({
            type: "backtest",
            input: { strategy: chosen, symbol, timeframe: tf },
            candles,
            start,
            capital: values.capital,
            risk: values.risk,
            costs: { spread: values.spread, slippage: values.slippage },
          }),
        );
        if (signal.aborted) return;
      }
      setRun({
        provider,
        symbol,
        tf,
        reports,
        capital: values.capital,
        risk: values.risk,
        spread: values.spread,
        slippage: values.slippage,
        start: candles[start].time,
        end: candles.at(-1)!.time,
        count: candles.length - start,
        strategies: values.selected,
        automatic,
        token: JSON.stringify(values),
      });
      if (!automatic) award("backtest", 10);
    } catch (e) {
      if (!signal.aborted) setFault(e instanceof Error ? e.message : String(e));
    } finally {
      job.worker?.dispose();
      if (task.current === job) {
        setBusy(undefined);
        task.current = undefined;
      }
    }
  }

  const bootstrap = useRef(async (signal: AbortSignal) => {
    let last = Math.floor(Date.now() / 1000);
    let first = last - Math.max(tfSec * 2000, 2 * 86400);
    let earliest = "";
    if (local) {
      const data = await history(provider, symbol, tf, signal);
      if (signal.aborted) return;
      if (!data.length) throw Error(vi ? "Không tìm thấy dữ liệu nến." : "No candles available.");
      stored.current = data;
      earliest = date(data[0].time);
      first = data[Math.max(0, data.length - 2500)].time;
      last = data.at(-1)!.time;
    }
    const startDate = date(first);
    const endDate = date(last);
    setBounds({ min: earliest, max: endDate });
    setFrom(startDate);
    setThrough(endDate);
    setReady(true);
    if (provider === "sample") void start({ ...options, from: startDate, through: endDate }, true);
  });

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    bootstrap.current(signal).catch((e) => {
      if (!signal.aborted) setFault(e instanceof Error ? e.message : String(e));
    });
    return () => {
      controller.abort();
      close(task.current);
    };
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!invalid && busy === undefined) void start(options);
  }
  const add = vi ? "So sánh chiến lược" : "Compare strategy";
  const costHint = vi
    ? "Mỗi lệnh trả một lần spread, cộng trượt giá khi vào và mỗi lần thoát. Ví dụ XAU/USD 0,3 nghĩa là 0,30 USD/oz."
    : "Each trade pays the spread once plus slippage on entry and on every exit. For XAU/USD, 0.3 means $0.30 per ounce.";
  const rangeHint = vi ? "Theo giờ Việt Nam (UTC+7)" : "Vietnam time (UTC+7)";
  return (
    <>
      <form className={"glass " + styles.form} onSubmit={submit}>
        <div className={styles.market}>
          <SymbolSelect />
          <FrameSelect />
          <span className={styles.scope}>
            <CalendarDays size={14} />
            {rangeHint}
          </span>
        </div>
        <div className={styles.fields}>
          <label className="field">
            {vi ? "Từ ngày" : "From"}
            <input
              type="date"
              value={from}
              required
              min={bounds.min || undefined}
              max={bounds.max}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className="field">
            {vi ? "Đến hết ngày" : "Through"}
            <input
              type="date"
              value={through}
              required
              min={bounds.min || undefined}
              max={bounds.max}
              onChange={(e) => setThrough(e.target.value)}
            />
          </label>
          <label className="field">
            {vi ? "Vốn đầu kỳ (USD)" : "Starting balance (USD)"}
            <input
              type="number"
              min=".01"
              step=".01"
              required
              value={capitalString}
              onChange={(e) => setCapital(e.target.value)}
            />
          </label>
          <label className="field">
            {vi ? "Rủi ro mỗi lệnh (%)" : "Risk per trade (%)"}
            <input
              type="number"
              min=".01"
              max="100"
              step=".01"
              required
              value={riskString}
              onChange={(e) => setRisk(e.target.value)}
            />
          </label>
          <label className="field">
            {vi ? "Spread (đơn vị giá)" : "Spread (price units)"}
            <input
              type="number"
              min="0"
              step="any"
              required
              aria-describedby="cost-hint"
              value={spreadString}
              onChange={(e) => setSpread(e.target.value)}
            />
          </label>
          <label className="field">
            {vi ? "Trượt giá mỗi lần khớp (đơn vị giá)" : "Slippage per fill (price units)"}
            <input
              type="number"
              min="0"
              step="any"
              required
              aria-describedby="cost-hint"
              value={slippageString}
              onChange={(e) => setSlippage(e.target.value)}
            />
          </label>
          {busy === undefined ? (
            <Button type="submit" disabled={invalid || !ready}>
              <Play size={16} fill="currentColor" />
              {vi ? "Chạy backtest" : "Run backtest"}
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={cancel}>
              <Square size={15} />
              {vi ? "Dừng chạy" : "Cancel"}
            </Button>
          )}
        </div>
        <div className={styles.chips}>
          {selected.map((s, i) => (
            <span className={styles.pill} key={s.id}>
              <i style={{ background: palette[i % palette.length] }} />
              {s.name[lang]}
              <button
                type="button"
                onClick={() => setSelected(selected.filter((other) => other.id !== s.id))}
                aria-label={(vi ? "Bỏ " : "Remove ") + s.name[lang]}
              >
                <X size={13} />
              </button>
            </span>
          ))}
          {!!choices.length && (
            <label className={styles.add}>
              <Plus size={14} />
              {selected.length ? add : vi ? "Chọn chiến lược" : "Select strategy"}
              <select
                aria-label={add}
                value=""
                onChange={(e) => {
                  const found = choices.find((c) => c.id === e.target.value);
                  if (found) setSelected([...selected, found]);
                }}
              >
                <option disabled value="">
                  {add}
                </option>
                {choices.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name[lang]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {local && (
            <button
              type="button"
              className={styles.full}
              disabled={!ready || (bounds.min === from && bounds.max === through)}
              onClick={() => {
                setFrom(bounds.min);
                setThrough(bounds.max);
              }}
            >
              {vi ? "Toàn bộ" : "Full range"} · {stored.current.length.toLocaleString("en-US")}{" "}
              {vi ? "nến" : "bars"}
            </button>
          )}
        </div>
        <p id="cost-hint" className={styles.hint}>
          {costHint}
        </p>
        {from > through && through && (
          <p role="alert" className={styles.warning}>
            {vi ? "Ngày kết thúc phải từ ngày bắt đầu trở đi." : "End date must not precede start date."}
          </p>
        )}
        {options.risk > 2 && (
          <p className={styles.warning}>
            <CircleAlert size={15} />
            {vi ? "Rủi ro đã vượt 2% mỗi lệnh." : "Risk exceeds 2% per trade."}
          </p>
        )}
        {selected.some(
          (s) =>
            (s.higher && tfSeconds[s.higher] < tfSec) ||
            s.conditions?.some((c) => c.tf !== "chart" && tfSeconds[c.tf] < tfSec),
        ) && (
          <p className={styles.warning}>
            <CircleAlert size={15} />
            {vi
              ? "Điều kiện ở khung nhỏ hơn dữ liệu gốc sẽ thiếu nến. Hãy giảm khung biểu đồ."
              : "Some rules use shorter intervals than the available candles. Select a shorter chart timeframe."}
          </p>
        )}
        {fault && (
          <p role="alert" className={styles.warning}>
            <CircleAlert size={15} />
            {fault}
          </p>
        )}
      </form>
      {busy !== undefined && (
        <div className={styles.progress} role="status">
          <LoaderCircle size={17} className="animate-spin" />
          {busy === 0
            ? vi
              ? "Đang tải nến"
              : "Loading candles"
            : (vi ? "Đang mô phỏng " : "Simulating ") + busy + "/" + selected.length}
        </div>
      )}
      {!run && busy === undefined && !fault && (
        <div className={"glass " + styles.empty}>
          <Settings2 size={26} />
          <strong>{vi ? "Chọn chiến lược và khoảng thời gian" : "Choose strategies and dates"}</strong>
          <p>
            {vi
              ? "Kết quả từng chiến lược sẽ xuất hiện trên cùng một biểu đồ vốn."
              : "Each strategy will be plotted on the same equity chart."}
          </p>
        </div>
      )}
      {run && <ReportView key={run.token} run={run} stale={signature !== run.token} />}
    </>
  );
}
