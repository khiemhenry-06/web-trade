import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { X } from "lucide-react";
import type { ChartSurface } from "../chart/ChartSurface";
import { precision, type ChartProps, type ManualPosition, type PricePoint } from "../chart/types";
import { bound, type Tip } from "../chart/primitives/Plot";
import {
  anchorCount,
  gradeDrawings,
  labels,
  moveLevel,
  type Annotation,
  type DrawingGrade,
  type Mode,
} from "./tools/model";
import { getAnnotations, putAnnotations } from "./tools/store";
import { DrawingToolbar } from "./DrawingToolbar";
import { GradePanel } from "./GradePanel";
import styles from "../chart/chart.module.css";

type CanvasEvent = PointerEvent<HTMLDivElement>;
type Drag = {
  x: number;
  y: number;
  id: number;
  from: PricePoint;
  start?: ManualPosition;
  handle?: "sl" | "tp";
};
type Hover = Tip & { x: number; y: number };

function local(e: CanvasEvent) {
  const rect = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height };
}

function uid() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random().toString(36).slice(2);
}

function help(mode: Mode, count: number, vi: boolean) {
  if (mode === "cursor") return "";
  if (mode === "erase") return vi ? "Chọn hình cần xóa" : "Select one drawing to erase";
  const title = labels[mode][vi ? 0 : 1];
  const steps = anchorCount(mode);
  if (mode === "channel" && count === 2) return vi ? "Đặt cạnh kênh còn lại" : "Place the parallel edge";
  if (mode === "long" || mode === "short")
    return (
      title +
      " · " +
      (count ? (vi ? "Chọn mức dừng" : "Select stop") : vi ? "Chọn điểm vào" : "Select entry")
    );
  return title + " · " + (vi ? "Chọn điểm " : "Pick point ") + (count + 1) + "/" + steps;
}

export function useDrawing(props: ChartProps, surface: RefObject<ChartSurface | null>) {
  const { symbol, timeframe, lang, compact, onPick, onMove, manual, hidden, onToggle, onScore } = props;
  const vi = lang === "vi";
  const scope = symbol + "/" + timeframe;
  const digits = precision(symbol);
  const end = props.candles.at(-1)?.time ?? -Infinity;
  const [mode, setMode] = useState<Mode>("cursor");
  const [snap, setSnap] = useState(false);
  const [marks, setMarks] = useState<Annotation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [anchors, setAnchors] = useState<PricePoint[]>([]);
  const [history, setHistory] = useState<Annotation[][]>([]);
  const [grade, setGrade] = useState<DrawingGrade>();
  const [note, setNote] = useState<PricePoint>();
  const [tip, setTip] = useState<Hover>();
  const [error, setError] = useState(false);
  const drag = useRef<Drag | undefined>(undefined);
  const dirty = useRef(false);
  const drawing = mode !== "cursor" && mode !== "erase" && !onPick;

  useEffect(() => {
    if (compact) return;
    let stale = false;
    getAnnotations(scope)
      .then((items) => {
        if (!stale && !dirty.current) setMarks(items);
      })
      .catch(() => {
        if (!stale) setError(true);
      })
      .finally(() => {
        if (!stale) setLoaded(true);
      });
    return () => {
      stale = true;
    };
  }, [scope, compact]);

  useLayoutEffect(() => {
    surface.current?.layer.setDrawings(marks);
  }, [marks, surface]);
  useEffect(() => {
    if (compact) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMode("cursor");
        setAnchors([]);
        setNote(undefined);
        setGrade(undefined);
        setTip(undefined);
        drag.current = undefined;
        surface.current?.layer.setPreview();
        surface.current?.layer.setDraft();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [surface, compact]);

  // Rewinding past a draft or a result also removes its transient hints.
  const previous = useRef(end);
  useLayoutEffect(() => {
    if (end < previous.current) {
      setTip(undefined);
      setGrade(undefined);
      setNote(undefined);
      setAnchors([]);
      surface.current?.layer.setDraft();
      surface.current?.layer.setPreview();
      drag.current = undefined;
    }
    previous.current = end;
  }, [end, surface]);

  function choose(key: Mode) {
    setMode(key);
    setGrade(undefined);
    setAnchors([]);
    setTip(undefined);
    setNote(undefined);
    surface.current?.layer.setDraft();
  }
  function save(items: Annotation[], undo = false) {
    dirty.current = true;
    if (!undo) setHistory((stack) => [...stack.slice(-29), marks]);
    setMarks(items);
    choose("cursor");
    putAnnotations(scope, items).catch(() => setError(true));
  }
  function commitNote(point: PricePoint, text: string) {
    if (text.trim()) save([...marks, { id: uid(), tool: "text", anchors: [point], text: text.trim() }]);
  }
  function undo() {
    const prior = history.at(-1);
    if (prior) {
      setHistory(history.slice(0, -1));
      save(prior, true);
    }
  }
  function gradeCurrent() {
    choose("cursor");
    const score = gradeDrawings(
      marks.filter((m) => m.anchors.every((a) => a.time <= end)),
      props.drawings,
    );
    setGrade(score);
    if (score.referenceCount && score.sampleCount) {
      if (hidden) onToggle?.();
      onScore?.(score.score);
    }
  }
  function onPointerDownCapture(e: CanvasEvent) {
    const chart = surface.current;
    if (!chart || e.button !== 0 || !e.isPrimary) return;
    const { x, y } = local(e);
    const point = chart.point(x, y, onPick ? false : snap);
    if (!point) return;
    const handle =
      mode === "cursor" && !onPick && manual && onMove
        ? chart.layer.at(x, y, (info) => !!info.handle)?.handle
        : undefined;
    if (!handle && !onPick && mode === "cursor") return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x, y, id: e.pointerId, from: point, handle, start: handle ? manual : undefined };
    setTip(undefined);
  }

  function onPointerMoveCapture(e: CanvasEvent) {
    const chart = surface.current;
    if (!chart) return;
    const { x, y, w, h } = local(e);
    const press = drag.current;
    const q = chart.point(x, y, onPick ? false : snap);
    if (press?.id === e.pointerId && press.handle && press.start) {
      if (q) chart.layer.setPreview(moveLevel(press.start, press.handle, q.price, digits));
      return;
    }
    if (drawing) {
      if (q) {
        const points = anchors.length
          ? [...anchors, q]
          : press && anchorCount(mode) > 1
            ? [press.from, q]
            : [q];
        chart.layer.setDraft({ id: "", tool: mode, anchors: points });
      }
      return;
    }
    if (press || note || grade || onPick) return;
    const handle = manual && onMove && chart.layer.at(x, y, (info) => !!info.handle);
    e.currentTarget.dataset.drag = handle ? "true" : "false";
    if (props.level === "pro" || mode === "erase") return;
    const hit = handle || chart.layer.at(x, y) || chart.signals.at(x, y);
    if (!hit) {
      if (tip) setTip(undefined);
      return;
    }
    const room = Math.min(265, w - 18);
    setTip({
      ...hit,
      x: bound(x + room + 16 < w ? x + 15 : x - room - 14, 6, w - room - 6),
      y: bound(y + 112 < h ? y + 14 : y - 112, 4, h - 110),
    });
  }

  function onPointerUpCapture(e: CanvasEvent) {
    const chart = surface.current,
      press = drag.current;
    if (!chart || !press || press.id !== e.pointerId) return;
    drag.current = undefined;
    e.preventDefault();
    e.stopPropagation();
    const { x, y } = local(e);
    const q = chart.point(x, y, onPick ? false : snap);
    chart.layer.setPreview();
    if (!q) return;
    if (onPick) {
      onPick(Number(q.price.toFixed(digits)), q.time);
      return;
    }
    if (press.start && press.handle && onMove && manual?.time === press.start.time) {
      const updated = moveLevel(press.start, press.handle, q.price, digits);
      onMove(updated.sl, updated.tp);
      return;
    }
    if (mode === "cursor") return;
    if (mode === "erase") {
      const id = chart.layer.at(x, y, (info) => !!info.id)?.id;
      if (id) save(marks.filter((m) => m.id !== id));
      return;
    }
    chart.layer.setDraft();
    if (mode === "text") {
      setNote(q);
      return;
    }
    const isDrag = Math.hypot(x - press.x, y - press.y) > 5;
    const points =
      !anchors.length && isDrag && anchorCount(mode) > 1 ? [press.from, q] : [...anchors, q];
    if (points.length < anchorCount(mode)) {
      setAnchors(points);
      chart.layer.setDraft({ id: "", tool: mode, anchors: points });
      return;
    }
    save([...marks, { id: uid(), tool: mode, anchors: points }]);
  }
  const guide = !onPick && !note && help(mode, anchors.length, vi);
  const handlers = {
    onPointerDownCapture,
    onPointerMoveCapture,
    onPointerUpCapture,
    onPointerLeave: () => {
      setTip(undefined);
      if (!drag.current) surface.current?.layer.setDraft();
    },
    onPointerCancel: () => {
      drag.current = undefined;
      surface.current?.layer.setPreview();
      surface.current?.layer.setDraft();
    },
    "data-tool": onPick ? "pick" : mode,
  };
  const toolbar = compact ? null : (
    <DrawingToolbar
      {...{ vi, mode, choose, snap, hidden, onToggle, loaded }}
      toggleSnap={() => setSnap(!snap)}
      undo={history.length ? undo : undefined}
      score={gradeCurrent}
    />
  );
  const dismiss = vi ? "Đóng" : "Close";
  const contents = (
    <>
      {tip && (
        <div
          role="tooltip"
          className={styles.tip}
          style={{ left: tip.x, top: tip.y, borderLeftColor: tip.color }}
        >
          <strong>{tip.title}</strong>
          <div>{tip.detail}</div>
        </div>
      )}
      {guide && (
        <button className={styles.hint} type="button" onClick={() => choose("cursor")}>
          {guide}
          <X size={13} aria-label={dismiss} />
        </button>
      )}
      {note && (
        <form
          className={styles.note}
          onSubmit={(event) => {
            event.preventDefault();
            commitNote(note, String(new FormData(event.currentTarget).get("body") ?? ""));
          }}
        >
          <input
            name="body"
            maxLength={72}
            autoFocus
            required
            placeholder={vi ? "Nội dung ghi chú" : "Your note"}
            aria-label={vi ? "Nội dung ghi chú" : "Your note"}
          />
          <button className="btn small primary" type="submit">
            {vi ? "Lưu" : "Save"}
          </button>
          <button type="button" aria-label={dismiss} onClick={() => choose("cursor")}>
            <X size={16} />
          </button>
        </form>
      )}
      {grade && <GradePanel {...{ grade, lang, digits }} close={() => setGrade(undefined)} />}
      {error && (
        <button className={styles.hint} type="button" onClick={() => setError(false)}>
          {vi ? "Trình duyệt chưa lưu được bản vẽ" : "Browser could not save drawings"}
          <X size={14} />
        </button>
      )}
    </>
  );
  return { handlers, toolbar, contents };
}
