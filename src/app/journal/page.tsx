"use client";
import { Journal } from "@/components/journal/Journal";
import { useApp } from "@/store/useApp";
export default function JournalPage() {
  const vi = useApp((s) => s.lang) === "vi";
  return (
    <main className="page">
      <div className="eyebrow">TradeMentor / {vi ? "Thực hành" : "Practice"}</div>
      <h1>{vi ? "Nhật ký giao dịch" : "Trade journal"}</h1>
      <p className="page-intro">
        {vi
          ? "Mở từng lệnh để xem ảnh biểu đồ, lý do và ghi lại bài học của bạn."
          : "Inspect each chart, review the rationale and record what you learned."}
      </p>
      <Journal />
    </main>
  );
}
