import type { Condition, Lang, Strategy } from "@/engine/types";
import type { Local, Timeframe } from "@/engine/core/types";
import { L } from "@/engine/core/utils";
import { methods } from "@/engine/methods";
import { tfSeconds } from "@/data/sampleGenerator";

export type Draft = Strategy & { conditions: Condition[]; side: "BUY" | "SELL" };
export const MAX_ROWS = 16;
export const MAX_FILE = 65536;
export const labels: Record<Condition["field"], Local> = {
  trend: L("Xu hướng", "Trend"),
  support: L("Chạm hỗ trợ", "At support"),
  resistance: L("Chạm kháng cự", "At resistance"),
  rsi: L("RSI 14"),
  ema: L("Giá và EMA 50", "Price vs EMA 50"),
  price: L("Giá đóng", "Closing price"),
  signal: L("Tín hiệu phương pháp", "Method signal"),
};
export const trends = {
  up: L("Tăng", "Up"),
  down: L("Giảm", "Down"),
  sideways: L("Đi ngang", "Sideways"),
};
export const fields = Object.keys(labels) as Condition["field"][];
// ATR only measures volatility and never votes for a trade direction.
export const eligibleMethods = methods.filter((m) => m.id !== "atr");
export function rule(field: Condition["field"], tf: Condition["tf"] = "chart"): Condition {
  const pairs: Record<Condition["field"], [Condition["op"], string]> = {
    trend: ["=", "up"],
    rsi: ["<", "35"],
    price: [">", "2300"],
    ema: [">", "0"],
    support: ["=", "1"],
    resistance: ["=", "1"],
    signal: ["=", "candlePatterns"],
  };
  return { field, tf, op: pairs[field][0], value: pairs[field][1] };
}
export function example(base: Timeframe): Draft {
  const tf = tfSeconds[base] < tfSeconds.H4 ? "H4" : base === "H4" ? "D1" : "chart";
  return {
    id: "",
    name: L("Hồi về hỗ trợ", "Support pullback"),
    enabled: ["marketStructure", "supportResistance", "rsi"],
    mode: "AND",
    side: "BUY",
    conditions: [rule("trend", tf), rule("support"), rule("rsi")],
    params: {},
    weights: {},
    required: 3,
    threshold: 100,
    higher: "",
    stop: "zone",
    target: "2",
  };
}
function validRule(r: Condition) {
  if (!r || !fields.includes(r.field) || typeof r.value !== "string" || r.value.length > 42)
    return false;
  if (r.tf !== "chart" && (typeof r.tf !== "string" || !Object.hasOwn(tfSeconds, r.tf))) return false;
  if (r.field === "price" || r.field === "rsi" || r.field === "ema") {
    if (![">", "<", "="].includes(r.op) || !/^\d+(\.\d+)?$/.test(r.value) || !Number.isFinite(+r.value))
      return false;
    return r.field === "rsi"
      ? +r.value <= 100
      : r.field === "ema"
        ? r.value === "0" && r.op !== "="
        : +r.value > 0;
  }
  if (r.op !== "=") return false;
  if (r.field === "trend") return Object.hasOwn(trends, r.value);
  if (r.field === "signal") return eligibleMethods.some((m) => m.id === r.value);
  return r.value === "1";
}
export function strategyIssue(d: Draft, lang: Lang, base?: Timeframe): string {
  const vi = lang === "vi";
  if (
    !d?.name ||
    ![d.name.vi, d.name.en].every(
      (v) =>
        typeof v === "string" &&
        v.trim().length &&
        v.length <= 72 &&
        Array.from(v).every((c) => c.charCodeAt(0) >= 32),
    )
  )
    return vi ? "Tên chiến lược cần từ 1 đến 72 ký tự." : "Enter a strategy name of 1–72 characters.";
  if (
    !["BUY", "SELL"].includes(d.side) ||
    !["zone", "swing", "atr"].includes(d.stop) ||
    !["zone", "2", "3"].includes(d.target)
  )
    return vi ? "Kiểm tra hướng lệnh, SL và TP." : "Check the direction, SL and TP.";
  if (!Array.isArray(d.conditions) || !d.conditions.length || d.conditions.length > MAX_ROWS)
    return vi ? "Cần từ 1 đến 16 điều kiện." : "Include 1–16 conditions.";
  for (const [i, r] of d.conditions.entries()) {
    if (!validRule(r))
      return (
        (vi ? "Kiểm tra điều kiện thứ " : "Check rule ") +
        (i + 1) +
        (r?.field === "rsi" ? " · RSI 0–100" : "")
      );
    if (base && r.tf !== "chart" && tfSeconds[r.tf] < tfSeconds[base])
      return vi
        ? "Điều kiện " + (i + 1) + " dùng khung nhỏ hơn " + base + ". Chọn khung bằng hoặc lớn hơn."
        : "Rule " +
            (i + 1) +
            " uses a smaller timeframe than " +
            base +
            ". Choose this timeframe or higher.";
  }
  return "";
}
export function compileDraft(d: Draft, id: string): Draft {
  const error = strategyIssue(d, "en");
  if (error) throw new Error(error);
  const map = {
    support: "supportResistance",
    resistance: "supportResistance",
    trend: "marketStructure",
    rsi: "rsi",
    ema: "movingAverages",
    price: "",
    signal: "",
  };
  const enabled = Array.from(
    new Set(d.conditions.map((r) => (r.field === "signal" ? r.value : map[r.field])).filter(Boolean)),
  );
  const params: Strategy["params"] = {};
  for (const m of methods) {
    if (!enabled.includes(m.id) || !d.params?.[m.id]) continue;
    const clean: Strategy["params"][string] = {};
    for (const p of m.params) {
      const v = d.params[m.id][p.key];
      if (v === undefined) continue;
      if (
        p.options
          ? typeof v !== "string" || !p.options.includes(v)
          : typeof v !== "number" ||
            !Number.isFinite(v) ||
            v < (p.min ?? -Infinity) ||
            v > (p.max ?? Infinity) ||
            (p.step === 1 && !Number.isInteger(v))
      )
        throw Error("Invalid parameter");
      clean[p.key] = v;
    }
    if (Object.keys(clean).length) params[m.id] = clean;
  }
  const conditions = d.conditions.map(({ field, tf, op, value }) => ({
    field,
    tf,
    op,
    value: field === "price" || field === "rsi" ? String(+value) : value,
  }));
  return {
    id,
    name: L(d.name.vi.trim(), d.name.en.trim()),
    conditions,
    side: d.side,
    stop: d.stop,
    target: d.target,
    enabled,
    mode: "AND",
    required: conditions.length,
    params,
    threshold: 100,
    weights: {},
    higher: "",
  };
}
export function parseDraft(json: string): Draft {
  if (json.length > MAX_FILE) throw Error("File too large");
  const raw: unknown = JSON.parse(json);
  if (
    !raw ||
    typeof raw !== "object" ||
    !("mode" in raw) ||
    raw.mode !== "AND" ||
    ("higher" in raw && raw.higher)
  )
    throw Error("Expected an AND ruleset");
  // Rebuild from allowed properties only. An external id or enabled array can
  // neither overwrite a saved strategy nor inject arbitrary method settings.
  return compileDraft(raw as Draft, "");
}
export function description(r: Condition, lang: Lang, side: string) {
  const head = labels[r.field][lang];
  switch (r.field) {
    case "trend":
      return head + " " + trends[r.value as keyof typeof trends][lang].toLowerCase();
    case "support":
    case "resistance":
      return head;
    case "signal":
      return (methods.find((m) => m.id === r.value)?.name[lang] ?? "") + " · " + side;
    case "ema":
      return (lang === "vi" ? "Giá" : "Price") + " " + r.op + " EMA 50";
    default:
      return head + " " + r.op + " " + r.value;
  }
}
