import { runJob } from "./run";
import type { WorkerJob } from "./types";
self.onmessage = (e: MessageEvent<{ id: number; job: WorkerJob }>) => {
  const { id, job } = e.data;
  try {
    self.postMessage({ id, result: runJob(job) });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
