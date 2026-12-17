import type { WorkerJob, Analysis, Report } from "@/engine/types";
type ResponseFor<T extends WorkerJob> = T extends { type: "backtest" }
  ? Report
  : T extends { type: "search" }
    ? number
    : { a: Analysis; marks: number[] };
export class EngineClient {
  private id = 0;
  private queue = new Map<number, { ok: (v: never) => void; fail: (err: Error) => void }>();
  private worker: Worker;
  constructor() {
    this.worker = new Worker(new URL("../engine/worker.ts", import.meta.url));
    this.worker.onmessage = ({ data }) => {
      const cb = this.queue.get(data.id);
      this.queue.delete(data.id);
      if (data.error) cb?.fail(new Error(data.error));
      else cb?.ok(data.result as never);
    };
    this.worker.onerror = (e) => this.dispose(e.message);
  }
  run<T extends WorkerJob>(job: T) {
    return new Promise<ResponseFor<T>>((ok, fail) => {
      const id = ++this.id;
      this.queue.set(id, { ok, fail });
      this.worker.postMessage({ id, job });
    });
  }
  dispose(message = "Cancelled") {
    this.worker.terminate();
    for (const cb of this.queue.values()) cb.fail(Error(message));
    this.queue.clear();
  }
}
