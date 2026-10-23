// Istoricul sesiunilor — IndexedDB (cu rezervă în memorie dacă nu este disponibil).

import type { CharCounts, KeyStat, Mode, Sample } from '../engine/TypingEngine';
import type { LangId } from '../engine/languages';
import type { LayoutId } from '../engine/layouts';

export interface StoredResult {
  id?: number;
  ts: number;
  lang: LangId;
  layout: LayoutId;
  mode: Mode;
  limit: number;
  strict: boolean;
  duration: number;
  wpm: number;
  raw: number;
  accuracy: number;
  consistency: number;
  chars: CharCounts;
  samples: Sample[];
  keyStats: Record<string, KeyStat>;
}

const DB_NAME = 'tasteaza';
const STORE = 'results';
const MAX_RESULTS = 1000;

let dbPromise: Promise<IDBDatabase> | null = null;
let memory: StoredResult[] = [];
let memId = 1;
let useMemory = false;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB indisponibil'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true }).createIndex('ts', 'ts');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const r = fn(db.transaction(STORE, mode).objectStore(STORE));
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      }),
  );
}

export async function addResult(r: StoredResult): Promise<void> {
  if (!useMemory) {
    try {
      await tx('readwrite', (s) => s.add(r));
      // păstrăm doar ultimele MAX_RESULTS
      const all = await getResults();
      if (all.length > MAX_RESULTS) {
        const extra = all.slice(MAX_RESULTS);
        for (const e of extra) await tx('readwrite', (s) => s.delete(e.id!));
      }
      return;
    } catch {
      useMemory = true;
    }
  }
  memory.push({ ...r, id: memId++ });
}

/** Toate rezultatele, cele mai noi primele. */
export async function getResults(): Promise<StoredResult[]> {
  if (!useMemory) {
    try {
      const all = await tx('readonly', (s) => s.getAll() as IDBRequest<StoredResult[]>);
      return all.sort((a, b) => b.ts - a.ts);
    } catch {
      useMemory = true;
    }
  }
  return memory.slice().sort((a, b) => b.ts - a.ts);
}

export async function clearResults(): Promise<void> {
  memory = [];
  if (!useMemory) {
    try {
      await tx('readwrite', (s) => s.clear());
    } catch {
      useMemory = true;
    }
  }
}

/** Cel mai bun WPM anterior pentru aceeași configurație. */
export function bestFor(results: StoredResult[], lang: LangId, mode: Mode, limit: number): number {
  let best = 0;
  for (const r of results) if (r.lang === lang && r.mode === mode && r.limit === limit && r.wpm > best) best = r.wpm;
  return best;
}

/** Agregă statisticile pe taste din mai multe rezultate. */
export function mergeKeyStats(results: Pick<StoredResult, 'keyStats'>[]): Record<string, KeyStat> {
  const out: Record<string, KeyStat> = {};
  for (const r of results) {
    for (const [k, s] of Object.entries(r.keyStats)) {
      const o = (out[k] ??= { n: 0, err: 0, ms: 0, msN: 0, wrongWith: {} });
      o.n += s.n;
      o.err += s.err;
      o.ms += s.ms;
      o.msN += s.msN;
      for (const [w, c] of Object.entries(s.wrongWith)) o.wrongWith[w] = (o.wrongWith[w] ?? 0) + c;
    }
  }
  return out;
}

export interface KeyReport {
  key: string;
  n: number;
  err: number;
  errRate: number;
  avgMs: number;
  confusedWith?: string;
}

/** Taste cu cele mai multe greșeli și cele mai lente. */
export function problemKeys(stats: Record<string, KeyStat>): { missed: KeyReport[]; slow: KeyReport[] } {
  const rows: KeyReport[] = Object.entries(stats).map(([key, s]) => {
    const conf = Object.entries(s.wrongWith).sort((a, b) => b[1] - a[1])[0];
    return {
      key,
      n: s.n,
      err: s.err,
      errRate: s.n ? s.err / s.n : 0,
      avgMs: s.msN ? s.ms / s.msN : 0,
      confusedWith: conf?.[0],
    };
  });
  const missed = rows
    .filter((r) => r.err > 0)
    .sort((a, b) => b.err - a.err || b.errRate - a.errRate)
    .slice(0, 6);
  const slow = rows
    .filter((r) => r.avgMs > 0 && r.n >= 3)
    .sort((a, b) => b.avgMs - a.avgMs)
    .slice(0, 6);
  return { missed, slow };
}
