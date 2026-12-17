import Dexie from "dexie";
import type { Annotation } from "./model";

type Collection = { scope: string; items: Annotation[] };
let store: Dexie | undefined;
function drawings() {
  if (!store) {
    store = new Dexie("TradeMentor.drawings");
    store.version(1).stores({ annotations: "scope" });
  }
  return store.table<Collection, string>("annotations");
}

const pendingKey = (scope: string) => "tm-pending-drawings:" + scope;

export async function getAnnotations(scope: string): Promise<Annotation[]> {
  // A reload may have interrupted the last IndexedDB transaction.
  let pending: Annotation[] | undefined;
  try {
    const raw = localStorage.getItem(pendingKey(scope));
    if (raw) {
      const items = JSON.parse(raw);
      if (Array.isArray(items)) pending = items;
    }
  } catch {
    // IndexedDB may still be available when localStorage is disabled.
  }
  if (pending) {
    await putAnnotations(scope, pending).catch(() => undefined);
    return pending;
  }
  return (await drawings().get(scope))?.items ?? [];
}

export async function putAnnotations(scope: string, items: Annotation[]) {
  const key = pendingKey(scope);
  const raw = JSON.stringify(items);
  try {
    localStorage.setItem(key, raw);
  } catch {
    // If the temporary buffer is full, continue with the primary store.
  }
  await drawings().put({ scope, items });
  try {
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
  } catch {
    // The write to IndexedDB already succeeded.
  }
}
