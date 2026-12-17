import { CheckCircle2, CircleDashed } from "lucide-react";
import type { Analysis } from "@/engine/types";
import { useApp, choose } from "@/store/useApp";
export function Checklist({ analysis: a }: { analysis: Analysis }) {
  const { lang } = useApp(),
    t = (v: string, e: string) => choose(lang, v, e);
  return (
    <div className="p-4 grid gap-4">
      <div className="flex items-center justify-between">
        <b>
          {a.bias} · {a.checklist.filter((c) => c.passed).length}/{a.checklist.length}
        </b>
        <span className="badge">{Math.round(a.score * 100)}%</span>
      </div>
      {a.checklist.map((k, i) => (
        <div key={i} className="flex gap-2">
          {k.passed ? (
            <CheckCircle2 size={17} className="positive shrink-0" />
          ) : (
            <CircleDashed size={17} className="muted shrink-0" />
          )}
          <div>
            <b>{k.label[lang]}</b>
            <p className="muted text-xs mt-1 leading-relaxed">{k.explain[lang]}</p>
          </div>
        </div>
      ))}
      <p className="muted text-xs">
        {t(
          "Điểm hợp lưu phản ánh mức khớp quy tắc, không phải xác suất thắng.",
          "Confluence measures rule alignment, not win probability.",
        )}
      </p>
    </div>
  );
}
