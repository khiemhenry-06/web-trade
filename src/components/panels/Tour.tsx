"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/button";
import { useApp } from "@/store/useApp";
import { X } from "lucide-react";
const steps = [
  [
    "market",
    "Thị trường và khung nến",
    "Market and timeframe",
    "Bắt đầu với vàng mô phỏng. Mỗi nến M15 đại diện cho 15 phút.",
    "Start with simulated gold. Each M15 candle represents 15 minutes.",
  ],
  [
    "methods",
    "Chọn cách phân tích",
    "Select a method",
    "Bật các phương pháp hoặc chọn chiến lược có sẵn. Dùng nút thông số để đổi điều kiện.",
    "Toggle methods or choose a preset. Adjust the rules using the controls.",
  ],
  [
    "chart",
    "Quan sát biểu đồ",
    "Explore the chart",
    "Rê chuột vào một vùng để đọc lý do. Hãy thử ẩn phân tích và tự vẽ.",
    "Hover over a zone for details. Try hiding the analysis and drawing your own.",
  ],
  [
    "replay",
    "Phát lại từng nến",
    "Replay one bar at a time",
    "Dùng phím cách để phát, hai phím mũi tên để lùi hoặc tiến. Tua nhanh đến tín hiệu để thử.",
    "Press Space to play or pause. Use the arrow keys to step or seek to the next setup.",
  ],
  [
    "explain",
    "Đọc lời giải",
    "Read the evidence",
    "Chọn một thời điểm để về đúng nến, xem bằng chứng trong tab Hợp lưu.",
    "Choose a time to locate that candle. The Checklist shows the evidence.",
  ],
  [
    "account",
    "Thực hành mô phỏng",
    "Practice in simulation",
    "Chọn Thủ công để mở lệnh thử và kéo SL, TP. Nhật ký lưu tại thiết bị này.",
    "Select Manual to enter and drag SL or TP. Your journal stays on this device.",
  ],
];
export function Tour() {
  const { lang, set } = useApp();
  const [i, next] = useState(0),
    [rect, measure] = useState<DOMRect>();
  const st = steps[i],
    vi = lang === "vi";
  useEffect(() => {
    const el = document.querySelector('[data-tour="' + st[0] + '"]');
    function place() {
      const box = el?.getBoundingClientRect();
      measure(
        box?.width && box.left >= 0 && box.right <= window.innerWidth + 1
          ? box
          : document.querySelector("[data-tour=market]")?.getBoundingClientRect(),
      );
    }
    place();
    window.addEventListener("resize", place);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") set({ toured: true });
    };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("keydown", esc);
    };
  }, [st, set]);
  if (!rect) return null;
  const top =
    rect.bottom + 210 < innerHeight
      ? rect.bottom + 12
      : rect.top > 210
        ? rect.top - 202
        : Math.max(10, innerHeight * 0.4);
  const left = Math.max(12, Math.min(rect.left + rect.width * 0.5 - 155, innerWidth - 338));
  return createPortal(
    <div className="tour">
      <div
        className="outlineArea"
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
      />
      <div role="dialog" className="glass tourBox" style={{ top, left }}>
        <div className="flex items-center justify-between">
          <span className="badge">
            TradeMentor · {i + 1}/{steps.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close tour"
            onClick={() => set({ toured: true })}
          >
            <X />
          </Button>
        </div>
        <strong>{st[vi ? 1 : 2]}</strong>
        <p className="muted text-sm py-2">{st[vi ? 3 : 4]}</p>
        <div className="flex items-center justify-between">
          <Button size="sm" variant="ghost" onClick={() => set({ toured: true })}>
            {vi ? "Bỏ qua" : "Skip"}
          </Button>
          <Button
            size="sm"
            onClick={() => (i === steps.length - 1 ? set({ toured: true }) : next(i + 1))}
          >
            {i === steps.length - 1 ? (vi ? "Bắt đầu" : "Start") : vi ? "Tiếp theo" : "Next"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
