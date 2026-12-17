import Dexie, { type Table } from "dexie";
import type { Candle } from "@/engine/core/types";
import type { JournalEntry, Position, TradeSetup } from "@/engine/types";
import type { ExplainEvent } from "@/engine/core/types";
export type Book = {
  pending?: TradeSetup;
  position?: Position;
  history: Position[];
  log: ExplainEvent[];
};
type SavedSession = {
  key: string;
  session: string;
  book: Book;
  time: number;
  snapshots: Map<number, Book>;
};
class LocalDB extends Dexie {
  journal!: Table<JournalEntry, string>;
  imports!: Table<{ symbol: string; candles: Candle[] }, string>;
  sessions!: Table<SavedSession, string>;
  constructor() {
    super("TradeMentor-v1");
    this.version(1).stores({ journal: "id,time,symbol,sessionId", imports: "symbol" });
    this.version(2).stores({ sessions: "key" });
  }
}
export const db = new LocalDB();
