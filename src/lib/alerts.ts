import { toast } from "sonner";
import { useApp } from "@/store/useApp";
import { explain } from "@/engine/explain/explainer";
import type { ExplainEvent } from "@/engine/core/types";
let audio: AudioContext | undefined;
export function unlock() {
  if (typeof AudioContext === "undefined" || !useApp.getState().sound) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}
export function alertEvent(e: ExplainEvent) {
  const { lang, sound, notifications } = useApp.getState();
  const { title, body } = explain(e, lang, "learner");
  toast(title, { description: body, duration: 3200 });
  if (sound) {
    unlock();
    if (audio) {
      const tone = audio.createOscillator(),
        gain = audio.createGain(),
        now = audio.currentTime;
      const hz =
        e.type === "trade.stop"
          ? 210
          : e.type.startsWith("trade.tp")
            ? 930
            : e.type === "signal.ready"
              ? 660
              : 440;
      tone.frequency.setValueAtTime(hz, now);
      tone.frequency.exponentialRampToValueAtTime(hz * 1.2, now + 0.16);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      tone.connect(gain);
      gain.connect(audio.destination);
      tone.start();
      tone.stop(now + 0.35);
    }
  }
  if (notifications && typeof Notification !== "undefined" && Notification.permission === "granted") {
    try {
      new Notification("TradeMentor · " + title, { body, tag: e.type });
    } catch {
      toast.info(
        lang === "vi" ? "Trình duyệt không hỗ trợ thông báo nền." : "Desktop notifications unavailable.",
      );
    }
  }
}
