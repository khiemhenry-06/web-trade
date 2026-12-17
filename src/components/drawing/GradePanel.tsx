import { CheckCircle2, CircleAlert, CircleX, X } from "lucide-react";
import type { DrawingGrade, Interval } from "./tools/model";
import type { Language } from "../chart/types";
import styles from "../chart/chart.module.css";

export function GradePanel({
  grade,
  lang,
  digits,
  close,
}: {
  grade: DrawingGrade;
  lang: Language;
  digits: number;
  close: () => void;
}) {
  const vi = lang === "vi";
  const span = (z: Interval) =>
    z.low.toFixed(digits) + (z.low === z.high ? "" : " – " + z.high.toFixed(digits));
  const title = vi ? "Đối chiếu vùng giá" : "Zone comparison";
  return (
    <div className={styles.report} role="dialog" aria-label={title}>
      <header>
        <strong>{title}</strong>
        <button type="button" onClick={close} aria-label={vi ? "Đóng" : "Close"}>
          <X size={17} />
        </button>
      </header>
      {!grade.referenceCount ? (
        <p>
          {vi
            ? "Bật Hỗ trợ & kháng cự hoặc đi tiếp tới khi có vùng để so sánh."
            : "Enable Support & resistance or advance until a zone is detected."}
        </p>
      ) : !grade.sampleCount ? (
        <p>
          {vi
            ? "Vẽ vùng chữ nhật hoặc đường ngang trước khi chấm điểm."
            : "First draw a rectangle or a horizontal line."}
        </p>
      ) : (
        <>
          <b className="cyan">{grade.score} / 100</b>
          <p>
            {vi
              ? "Mức trùng khớp (IoU) = phần giá giao nhau chia cho phần hợp. Cần ít nhất 35% để ghép một cặp. Vùng thừa hoặc thiếu tính 0 điểm."
              : "Price overlap (IoU) = intersection divided by union. Each pair needs ≥35% overlap. Missing and extra zones score zero."}
          </p>
          {grade.matches.map(({ zone, iou }, i) => (
            <section key={"m" + i}>
              <CheckCircle2 className="positive" />
              <div>
                {vi ? "Đúng vùng" : "Match"} · {span(zone)} · {Math.round(iou * 100)}%
                <p>{zone.drawing.detail[lang]}</p>
              </div>
            </section>
          ))}
          {grade.missed.map((zone, i) => (
            <section key={"s" + i}>
              <CircleAlert className="gold" />
              <div>
                {vi ? "Bỏ sót" : "Missed"} · {span(zone)}
                <p>{zone.drawing.detail[lang]}</p>
              </div>
            </section>
          ))}
          {grade.extra.map((zone, i) => (
            <section key={"e" + i}>
              <CircleX className="negative" />
              <div>
                {vi ? "Vùng thừa" : "Extra"} · {span(zone)}
                <p>
                  {vi
                    ? "Trùng lặp hoặc chưa phủ đủ vùng tham chiếu. Hãy kiểm tra lại các đỉnh và đáy."
                    : "Duplicate or insufficient overlap. Revisit earlier swing highs and lows."}
                </p>
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
