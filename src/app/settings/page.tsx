"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Bot,
  Bell,
  ChartCandlestick,
  CirclePlay,
  Database,
  Eye,
  Info,
  MessagesSquare,
  Monitor,
  Moon,
  PanelsTopLeft,
  Pause,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { useProviders } from "@/data/useMarket";
import { tfSeconds } from "@/data/sampleGenerator";
import { unlock } from "@/lib/alerts";
import { choose, useApp, frames, type Display } from "@/store/useApp";
import type { Level, Lang } from "@/engine/types";
import type { Timeframe } from "@/engine/core/types";
import { CsvImport } from "./CsvImport";
import css from "./settings.module.css";

function Group({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={"glass " + css.group}>
      <div className={css.heading}>
        <span>
          <Icon size={19} />
        </span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Switch({
  icon: Icon,
  title,
  on,
  toggle,
}: {
  icon: LucideIcon;
  title: string;
  on: boolean;
  toggle: () => void;
}) {
  return (
    <div className={css.row}>
      <div>
        <Icon size={17} />
        <strong>{title}</strong>
      </div>
      <button
        role="switch"
        aria-label={title}
        aria-checked={on}
        onClick={toggle}
        className={css.toggle}
      />
    </div>
  );
}

function Capital() {
  const { capital, risk, set, lang } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const [confirm, ask] = useState(false);
  const [amount, editAmount] = useState<string>();
  const [percent, editPercent] = useState<string>();
  const cash = Number(amount ?? capital),
    pct = Number(percent ?? risk);
  const valid = Number.isFinite(cash) && cash > 0 && pct > 0 && pct <= 100;
  function apply(capital: number, risk: number) {
    set({ capital, risk });
    editAmount(undefined);
    editPercent(undefined);
    ask(false);
    toast.success(t("Đã cập nhật tài khoản demo", "Demo account updated"));
  }
  return (
    <Group icon={Wallet} title={t("Tài khoản demo", "Demo account")}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) apply(cash, pct);
        }}
      >
        <div className={css.pair}>
          <label className="field">
            {t("Vốn ban đầu (USD)", "Initial capital (USD)")}
            <input
              type="number"
              value={amount ?? capital}
              step="any"
              min="0.01"
              required
              onChange={(e) => editAmount(e.target.value)}
            />
          </label>
          <label className="field">
            {t("Rủi ro mỗi lệnh (%)", "Risk per trade (%)")}
            <input
              type="number"
              value={percent ?? risk}
              step="any"
              min="0.01"
              max="100"
              required
              onChange={(e) => editPercent(e.target.value)}
            />
          </label>
        </div>
        {valid ? (
          <p>
            {t("Rủi ro ban đầu cho mỗi lệnh", "Initial risk per trade")}{" "}
            <b className="numeral violet">
              {((cash * pct) / 100).toLocaleString(lang, {
                style: "currency",
                currency: "USD",
              })}
            </b>
          </p>
        ) : (
          <p className={css.error}>
            {t(
              "Vốn phải dương và tỷ lệ rủi ro từ 0,01% đến 100%.",
              "Capital must be positive and risk must be between 0.01% and 100%.",
            )}
          </p>
        )}
        {pct > 2 && (
          <p role="alert" className={css.warning}>
            {t(
              "Rủi ro vượt 2% mỗi lệnh. Hãy xem lại quy mô vị thế mô phỏng.",
              "Risk exceeds 2% per trade. Review the simulated position size.",
            )}
          </p>
        )}
        <div className="flex gap-3 flex-wrap items-center">
          <Button type="submit" disabled={!valid || (cash === capital && pct === risk)}>
            {t("Lưu vốn và rủi ro", "Save capital and risk")}
          </Button>
          <Button type="button" variant="ghost" onClick={() => ask(true)}>
            <RotateCcw />
            {t("Đặt lại", "Reset")}
          </Button>
        </div>
      </form>
      <Modal
        open={confirm}
        onClose={() => ask(false)}
        title={t("Đặt lại tài khoản demo?", "Reset demo account?")}
      >
        <p className="mb-5">
          {t(
            "Đưa vốn về 10.000 USD và rủi ro mỗi lệnh về 1%. Giữ nguyên nhật ký và tiến độ học.",
            "Restore $10,000 and 1% risk per trade. Keep journal entries and learning progress.",
          )}
        </p>
        <Button onClick={() => apply(10000, 1)}>{t("Xác nhận đặt lại", "Confirm reset")}</Button>
      </Modal>
    </Group>
  );
}

function Providers() {
  const { status, sources } = useProviders();
  const { lang, tf, provider, symbol, csvTf, set } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const active = sources.find((s) => s.id === provider);
  return (
    <Group icon={Database} title={t("Nguồn giá và API", "Market data and APIs")}>
      <div className="grid gap-3">
        <label className="field">
          {t("Nguồn dữ liệu", "Data provider")}
          <select
            value={provider}
            onChange={(e) => {
              const next = sources.find((s) => s.id === e.target.value);
              if (next)
                set({
                  provider: next.id,
                  symbol: next.symbols[0],
                  tf: next.id === "csv" && tfSeconds[tf] < tfSeconds[csvTf] ? csvTf : tf,
                });
            }}
          >
            {!active && (
              <option disabled value={provider}>
                {t("Chưa kết nối", "Unavailable")}
              </option>
            )}
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id === "sample" ? t("Mẫu mô phỏng · Ngoại tuyến", "Sample · Offline") : s.label}
              </option>
            ))}
          </select>
        </label>
        <div className={css.pair}>
          <label className="field">
            {t("Tài sản", "Instrument")}
            <select value={symbol} onChange={(e) => set({ symbol: e.target.value })} disabled={!active}>
              {active?.symbols.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {t("Khung thời gian", "Timeframe")}
            <select value={tf} onChange={(e) => set({ tf: e.target.value as Timeframe })}>
              {frames.map((f) => (
                <option
                  key={f}
                  value={f}
                  disabled={provider === "csv" && tfSeconds[f] < tfSeconds[csvTf]}
                >
                  {f}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {provider === "sample"
            ? t(
                "XAU/USD mô phỏng. Chế độ Live mẫu phát một nến mỗi 6 giây.",
                "Synthetic XAU/USD. Sample Live creates a bar every 6 seconds.",
              )
            : provider === "csv"
              ? t("Dữ liệu CSV dùng cho Replay và Backtest.", "CSV is available in Replay and Backtest.")
              : provider === "binance"
                ? t(
                    "Kết nối công khai. PAXGUSDT khác thị trường XAU/USD.",
                    "Public feed. PAXGUSDT and XAU/USD are different markets.",
                  )
                : provider === "twelvedata"
                  ? t(
                      "Cập nhật mỗi 15 giây. Kiểm tra hạn mức API của bạn.",
                      "Updates every 15 seconds. Check your API credits.",
                    )
                  : t(
                      "OANDA Practice chỉ đọc dữ liệu giá.",
                      "OANDA Practice provides read-only price data.",
                    )}
        </p>
        <div
          className="flex flex-wrap gap-2"
          aria-label={t("Trạng thái cấu hình", "Configuration status")}
        >
          {(["oanda", "twelvedata", "gemini"] as const).map((k, i) => (
            <span className={css.status} data-active={status[k]} key={k}>
              {["OANDA", "Twelve Data", "Gemini"][i]} ·{" "}
              {status[k] ? t("Đã cấu hình", "Configured") : t("Chưa có khóa", "No key")}
            </span>
          ))}
        </div>
      </div>
      <details>
        <summary>{t("Cách lấy và cấu hình khóa API", "How to get and configure API keys")}</summary>
        <p>
          {t(
            "Sao chép .env.example thành .env.local cùng cấp với package.json. Điền các biến cần dùng rồi khởi động lại Next.js. Chỉ lưu khóa ở máy chủ.",
            "Copy .env.example to .env.local next to package.json, fill in the relevant values and restart Next.js. Keep credentials server-side.",
          )}
        </p>
        <p>
          <a
            href="https://developer.oanda.com/rest-live-v20/authentication/"
            target="_blank"
            rel="noreferrer"
          >
            OANDA Practice
          </a>{" "}
          ·{" "}
          {t(
            "Tạo token trong Manage API Access của tài khoản demo v20. Điền OANDA_API_KEY và mã tài khoản OANDA_ACCOUNT_ID.",
            "Create a token in Manage API Access for your v20 demo account. Set OANDA_API_KEY and your OANDA_ACCOUNT_ID.",
          )}
        </p>
        <p>
          <a href="https://twelvedata.com/docs/introduction/libraries" target="_blank" rel="noreferrer">
            Twelve Data
          </a>{" "}
          ·{" "}
          {t(
            "Đăng ký và lấy khóa từ Dashboard cho TWELVEDATA_API_KEY.",
            "Sign up and copy your dashboard key to TWELVEDATA_API_KEY.",
          )}
        </p>
        <p>
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            Google AI Studio
          </a>{" "}
          ·{" "}
          {t(
            "Tạo khóa GEMINI_API_KEY để hỏi Gemini. Câu hỏi và dữ kiện của biểu đồ sẽ được gửi đến Google. Khi thiếu khóa, trợ lý dùng mẫu trả lời cục bộ.",
            "Create GEMINI_API_KEY for Gemini. Questions and chart context are sent to Google. With no key, the assistant uses local templates.",
          )}
        </p>
      </details>
    </Group>
  );
}

export default function SettingsPage() {
  const {
    lang,
    light,
    level,
    pauseOnSignal,
    hidden,
    auto,
    displays,
    sound,
    notifications,
    set,
    changeLevel,
  } = useApp();
  const t = (vi: string, en: string) => choose(lang, vi, en);
  const [pending, wait] = useState(false);
  async function notify() {
    if (notifications) {
      set({ notifications: false });
      return;
    }
    if (pending) return;
    if (typeof Notification === "undefined") {
      toast.error(
        t(
          "Trình duyệt chưa hỗ trợ thông báo. Dùng localhost hoặc HTTPS.",
          "Notifications unavailable. Use localhost or HTTPS.",
        ),
      );
      return;
    }
    wait(true);
    try {
      const allowed =
        Notification.permission === "granted" || (await Notification.requestPermission()) === "granted";
      set({ notifications: allowed });
      if (!allowed)
        toast.info(
          t(
            "Cần cấp quyền thông báo trong cài đặt của trình duyệt.",
            "Allow notifications in browser settings first.",
          ),
        );
    } catch {
      toast.error(
        t("Không thể bật thông báo trên trình duyệt này.", "Could not enable browser notifications."),
      );
    } finally {
      wait(false);
    }
  }
  const explanations: [Display, LucideIcon, string][] = [
    ["timeline", ScrollText, t("Dòng bình luận", "Commentary timeline")],
    ["card", PanelsTopLeft, t("Bật thẻ lệnh khi có tín hiệu", "Trade Card pop-up")],
    ["bubble", MessagesSquare, t("Bong bóng trên biểu đồ", "Chart bubbles")],
    ["assistant", Bot, t("Trợ lý trò chuyện", "Chat assistant")],
  ];
  return (
    <main className="page">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div>
          <div className="eyebrow">
            <SlidersHorizontal size={16} />
            TradeMentor
          </div>
          <h1>{t("Cài đặt", "Settings")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary">
            <Link href="/trade" onClick={() => set({ toured: false })}>
              <CirclePlay />
              {t("Xem lại hướng dẫn", "Replay tour")}
            </Link>
          </Button>
          <Button asChild>
            <Link href="/trade">
              <ChartCandlestick />
              {t("Mở biểu đồ", "Open chart")}
            </Link>
          </Button>
        </div>
      </div>
      <div className={css.columns}>
        <div className={css.stack}>
          <Group icon={Monitor} title={t("Giao diện và Replay", "Appearance and Replay")}>
            <div className={css.pair}>
              <label className="field">
                {t("Cấp độ", "Experience")}
                <select value={level} onChange={(e) => changeLevel(e.target.value as Level)}>
                  <option value="newbie">{t("Người mới", "Newbie")}</option>
                  <option value="learner">{t("Đang học", "Learner")}</option>
                  <option value="pro">Pro</option>
                </select>
              </label>
              <label className="field">
                {t("Ngôn ngữ", "Language")}
                <select value={lang} onChange={(e) => set({ lang: e.target.value as Lang })}>
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
            <p className="mt-3 mb-4">
              {level === "newbie"
                ? t(
                    "Lời giải chi tiết kèm giải nghĩa thuật ngữ.",
                    "Detailed explanations and term definitions.",
                  )
                : level === "learner"
                  ? t(
                      "Lời giải vừa phải. Rê chuột để đọc định nghĩa.",
                      "Shorter explanations with terms on hover.",
                    )
                  : t(
                      "Giải thích ngắn và tắt chú giải thuật ngữ.",
                      "Compact commentary without term tooltips.",
                    )}
            </p>
            <Switch
              title={t("Giao diện sáng", "Light theme")}
              icon={light ? Sun : Moon}
              on={light}
              toggle={() => set({ light: !light })}
            />
            <Switch
              title={t("Hiện phân tích tự động", "Show automatic analysis")}
              icon={Eye}
              on={!hidden}
              toggle={() => set({ hidden: !hidden })}
            />
            <Switch
              title={t("Dừng khi có tín hiệu", "Pause at signals")}
              icon={Pause}
              on={pauseOnSignal}
              toggle={() => set({ pauseOnSignal: !pauseOnSignal })}
            />
            <Switch
              title={t("Tự động vào lệnh mô phỏng", "Automatic simulated trades")}
              icon={ChartCandlestick}
              on={auto}
              toggle={() => set({ auto: !auto })}
            />
          </Group>
          <Group icon={Sparkles} title={t("Cách nhận lời giải", "Explanations")}>
            {explanations.map(([id, Icon, title]) => (
              <Switch
                key={id}
                icon={Icon}
                title={title}
                on={displays.includes(id)}
                toggle={() => {
                  const next = displays.includes(id)
                    ? displays.filter((x) => x !== id)
                    : [...displays, id];
                  if (next.length) set({ displays: next });
                  else
                    toast.info(
                      t("Chọn ít nhất một cách nhận lời giải.", "Keep at least one explanation mode."),
                    );
                }}
              />
            ))}
          </Group>
          <Group icon={Bell} title={t("Cảnh báo", "Alerts")}>
            <Switch
              icon={Volume2}
              title={t("Âm thanh", "Sound")}
              on={sound}
              toggle={() => {
                set({ sound: !sound });
                if (!sound) unlock();
              }}
            />
            <Switch
              icon={Bell}
              title={t("Thông báo trình duyệt", "Browser notifications")}
              on={notifications}
              toggle={notify}
            />
            <p className="mt-2 flex items-start gap-2">
              <Info size={15} className="shrink-0 mt-0.5" />
              {t(
                "Giữ trang biểu đồ mở để nhận cảnh báo khi có tín hiệu hoặc chạm vùng.",
                "Keep the chart open for alerts when signals appear or price touches a zone.",
              )}
            </p>
          </Group>
        </div>
        <div className={css.stack}>
          <Providers />
          <CsvImport />
          <Capital />
        </div>
      </div>
    </main>
  );
}
