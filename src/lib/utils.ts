import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function price(n: number, symbol = "") {
  const d = /JPY/.test(symbol) ? 3 : /EUR|GBP/.test(symbol) ? 5 : 2;
  return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}
export function clock(t: number) {
  return new Date((t + 7 * 3600) * 1000).toISOString().slice(11, 16);
}
export function dateInput(t: number) {
  return new Date((t + 7 * 3600) * 1000).toISOString().slice(0, 16);
}
export function unix(s: string) {
  return Date.parse(s + (s.includes("T") ? "" : "T00:00") + "+07:00") / 1000;
}
export function saveFile(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
