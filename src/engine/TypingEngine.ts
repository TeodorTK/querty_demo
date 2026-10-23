// TypingEngine — logica pură a testului de tastare (fără React, fără DOM).
//
// Design:
//  - starea e în câmpuri simple mutabile; nimic nu declanșează re-randări React;
//  - orice schimbare e anunțată prin evenimente fine către `TypingView` (DOM imperativ);
//  - timpul vine dintr-un ceas injectabil (`now`) => testabil determinist.
//
// Modelul de text e pe CUVINTE (ca la Monkeytype): fiecare cuvânt are propriul input,
// spațiul confirmă cuvântul, literele în plus sunt „extra”, cele sărite sunt „missed”.

export type Mode = 'time' | 'words';
export type Status = 'idle' | 'running' | 'finished';

/** Valoare returnată de `expected()` când utilizatorul trebuie să apese Backspace. */
export const EXPECT_BACKSPACE = '\b';

export interface EngineOptions {
  mode: Mode;
  /** secunde (mode=time) sau număr de cuvinte (mode=words) */
  limit: number;
  /** mod strict: nu poți continua până nu corectezi greșeala cu Backspace */
  strict?: boolean;
  words: string[];
  /** generator de cuvinte suplimentare (mod time = flux continuu) */
  more?: (n: number) => string[];
  now?: () => number;
  /** câte litere în plus peste lungimea cuvântului sunt acceptate */
  maxExtra?: number;
}

export interface Sample {
  /** secunda de la start (poate fi fracționară pentru ultima probă) */
  t: number;
  wpm: number;
  raw: number;
  errors: number;
}

export interface KeyStat {
  /** de câte ori a trebuit tastată (apăsări) */
  n: number;
  /** apăsări greșite când se aștepta această tastă */
  err: number;
  /** suma latențelor (ms) pentru apăsările corecte */
  ms: number;
  /** numărul de latențe măsurate */
  msN: number;
  /** ce s-a tastat în schimb */
  wrongWith: Record<string, number>;
}

export interface CharCounts {
  correct: number;
  incorrect: number;
  extra: number;
  missed: number;
}

export interface TestResult {
  mode: Mode;
  limit: number;
  strict: boolean;
  /** secunde efective */
  duration: number;
  /** WPM net (doar cuvinte corecte) */
  wpm: number;
  /** WPM brut (toate caracterele tastate) */
  raw: number;
  /** acuratețe pe apăsări de taste, 0..100 */
  accuracy: number;
  consistency: number;
  chars: CharCounts;
  keystrokes: { correct: number; incorrect: number };
  samples: Sample[];
  keyStats: Record<string, KeyStat>;
}

export interface EngineListener {
  onStart?(): void;
  /** literele/starea cuvântului `i` s-au schimbat */
  onWord?(i: number): void;
  /** cursorul a trecut pe alt cuvânt */
  onActive?(i: number): void;
  /** au fost adăugate cuvinte noi începând de la indexul `from` */
  onAppend?(from: number): void;
  /** după orice intrare tratată (caret, tastatură virtuală etc.) */
  onInput?(): void;
  onTick?(elapsedMs: number): void;
  onFinish?(result: TestResult): void;
}

export class TypingEngine {
  readonly mode: Mode;
  readonly limit: number;
  readonly strict: boolean;
  readonly words: string[];
  readonly inputs: string[];
  wordIdx = 0;
  status: Status = 'idle';

  private more?: (n: number) => string[];
  private now: () => number;
  private maxExtra: number;

  private startAt = 0;
  private lastKeyAt: number | null = null;
  private correctKeys = 0;
  private wrongKeys = 0;
  private secKeys = 0;
  private secErrors = 0;
  private nextSample = 1;
  private lastSampleSec = 0;
  private samples: Sample[] = [];
  private keyStats: Record<string, KeyStat> = {};
  private listeners = new Set<EngineListener>();
  private result: TestResult | null = null;

  constructor(opts: EngineOptions) {
    this.mode = opts.mode;
    this.limit = opts.limit;
    this.strict = !!opts.strict;
    this.words = opts.words.slice();
    this.inputs = this.words.map(() => '');
    this.more = opts.more;
    this.now = opts.now ?? (() => performance.now());
    this.maxExtra = opts.maxExtra ?? 10;
  }

  // ------------------------------------------------------------ evenimente

  subscribe(l: EngineListener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private emitWord(i: number) {
    for (const l of this.listeners) l.onWord?.(i);
  }
  private emitActive(i: number) {
    for (const l of this.listeners) l.onActive?.(i);
  }
  private emitInput() {
    for (const l of this.listeners) l.onInput?.();
  }

  // --------------------------------------------------------------- interogări

  get currentWord(): string {
    return this.words[this.wordIdx] ?? '';
  }

  get currentInput(): string {
    return this.inputs[this.wordIdx] ?? '';
  }

  get elapsedMs(): number {
    if (this.status === 'idle') return 0;
    return this.now() - this.startAt;
  }

  /** Input-ul cuvântului `i` conține o literă greșită (sau e mai lung decât cuvântul)? */
  hasError(i: number): boolean {
    const inp = this.inputs[i];
    return inp !== this.words[i].slice(0, inp.length);
  }

  /** Caracterul pe care utilizatorul ar trebui să-l apese acum (pentru tastatura virtuală). */
  expected(): string | null {
    if (this.status === 'finished') return null;
    const i = this.wordIdx;
    if (this.strict && this.hasError(i)) return EXPECT_BACKSPACE;
    const w = this.words[i];
    const inp = this.inputs[i];
    if (inp.length < w.length) return w[inp.length];
    if (this.mode === 'words' && i === this.words.length - 1) return null;
    return ' ';
  }

  getResult(): TestResult | null {
    return this.result;
  }

  // ------------------------------------------------------------------ intrare

  /** Apăsare de caracter (nu spațiu). */
  type(ch: string): void {
    if (this.status === 'finished' || !ch) return;
    if (this.expireIfDue()) return;

    const i = this.wordIdx;
    const word = this.words[i];
    const inp = this.inputs[i];

    if (this.strict && this.hasError(i)) return; // blocat până la Backspace
    if (inp.length >= word.length + this.maxExtra) return;

    this.startIfIdle();

    const pos = inp.length;
    const expected = pos < word.length ? word[pos] : null;
    const ok = expected === ch;
    this.inputs[i] = inp + ch;
    this.record(ok, expected, ch);
    this.emitWord(i);

    if (this.mode === 'words' && i === this.words.length - 1 && this.inputs[i] === word) {
      this.emitInput();
      this.finish(this.elapsedMs);
      return;
    }
    this.emitInput();
  }

  /** Apăsare de Space: confirmă cuvântul curent. */
  space(): void {
    if (this.status === 'finished') return;
    if (this.expireIfDue()) return;

    const i = this.wordIdx;
    const word = this.words[i];
    const inp = this.inputs[i];
    if (inp.length === 0) return; // nu se poate sări peste un cuvânt gol
    if (this.strict && inp !== word) return;

    this.startIfIdle();

    // Space prea devreme = literă omisă; altfel e corect (greșelile de extra au fost deja numărate).
    if (inp.length < word.length) this.record(false, word[inp.length], ' ');
    else this.record(true, ' ', ' ');

    this.wordIdx = i + 1;
    this.ensureWords();
    this.emitWord(i);

    if (this.wordIdx >= this.words.length) {
      this.emitInput();
      this.finish(this.elapsedMs);
      return;
    }
    this.emitActive(this.wordIdx);
    this.emitInput();
  }

  backspace(): void {
    if (this.status === 'finished') return;
    const i = this.wordIdx;
    const inp = this.inputs[i];
    if (inp.length > 0) {
      this.inputs[i] = inp.slice(0, -1);
      this.emitWord(i);
      this.emitInput();
      return;
    }
    this.stepBack(false);
  }

  /** Ctrl/Alt+Backspace: șterge cuvântul curent. */
  deleteWord(): void {
    if (this.status === 'finished') return;
    const i = this.wordIdx;
    if (this.inputs[i].length > 0) {
      this.inputs[i] = '';
      this.emitWord(i);
      this.emitInput();
      return;
    }
    this.stepBack(true);
  }

  /** Revenire la cuvântul anterior — permisă doar dacă a fost tastat greșit și nu suntem în mod strict. */
  private stepBack(clear: boolean): void {
    const i = this.wordIdx;
    if (i === 0 || this.strict) return;
    if (this.inputs[i - 1] === this.words[i - 1]) return;
    this.wordIdx = i - 1;
    if (clear) this.inputs[i - 1] = '';
    this.emitWord(i - 1);
    this.emitActive(i - 1);
    this.emitInput();
  }

  // -------------------------------------------------------------------- timp

  /** Apelat periodic (ex. la 100 ms) de UI. */
  tick(): void {
    if (this.status !== 'running') return;
    const el = this.elapsedMs;
    this.sampleUpTo(el);
    for (const l of this.listeners) l.onTick?.(el);
    if (this.mode === 'time' && el >= this.limit * 1000) this.finish(this.limit * 1000);
  }

  private expireIfDue(): boolean {
    if (this.mode === 'time' && this.status === 'running' && this.elapsedMs >= this.limit * 1000) {
      this.finish(this.limit * 1000);
      return true;
    }
    return false;
  }

  private startIfIdle() {
    if (this.status !== 'idle') return;
    this.status = 'running';
    this.startAt = this.now();
    for (const l of this.listeners) l.onStart?.();
  }

  private ensureWords() {
    if (!this.more || this.wordIdx + 40 < this.words.length) return;
    const from = this.words.length;
    const extra = this.more(60);
    for (const w of extra) {
      this.words.push(w);
      this.inputs.push('');
    }
    for (const l of this.listeners) l.onAppend?.(from);
  }

  // ------------------------------------------------------------- statistici

  private record(ok: boolean, expected: string | null, typed: string) {
    const t = this.now();
    if (ok) this.correctKeys++;
    else this.wrongKeys++;
    this.secKeys++;
    if (!ok) this.secErrors++;

    if (expected !== null) {
      const k = expected.toLowerCase();
      const s = (this.keyStats[k] ??= { n: 0, err: 0, ms: 0, msN: 0, wrongWith: {} });
      s.n++;
      if (!ok) {
        s.err++;
        const w = typed.toLowerCase();
        s.wrongWith[w] = (s.wrongWith[w] ?? 0) + 1;
      } else if (this.lastKeyAt !== null) {
        s.ms += Math.min(t - this.lastKeyAt, 3000); // plafonăm pauzele lungi
        s.msN++;
      }
    }
    this.lastKeyAt = t;
  }

  /** Caractere „bune” pentru WPM net: cuvinte corecte complete (+ spațiul) și prefixul corect al cuvântului curent. */
  private netChars(): number {
    let n = 0;
    for (let i = 0; i < this.wordIdx; i++) {
      if (this.inputs[i] === this.words[i]) n += this.words[i].length + 1;
    }
    const cur = this.inputs[this.wordIdx] ?? '';
    if (cur.length > 0 && this.words[this.wordIdx]?.startsWith(cur)) n += cur.length;
    return n;
  }

  /** Toate caracterele tastate (inclusiv greșite și spații). */
  private rawChars(): number {
    let n = 0;
    for (let i = 0; i < this.wordIdx; i++) n += this.inputs[i].length + 1;
    return n + (this.inputs[this.wordIdx]?.length ?? 0);
  }

  private charCounts(): CharCounts {
    const c: CharCounts = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
    const last = Math.min(this.wordIdx, this.words.length - 1);
    for (let i = 0; i <= last; i++) {
      const w = this.words[i];
      const inp = this.inputs[i];
      if (i === this.wordIdx && inp.length === 0) break;
      const committed = i < this.wordIdx;
      for (let k = 0; k < Math.max(w.length, inp.length); k++) {
        if (k >= inp.length) {
          if (committed) c.missed++;
        } else if (k >= w.length) c.extra++;
        else if (inp[k] === w[k]) c.correct++;
        else c.incorrect++;
      }
    }
    return c;
  }

  /** WPM net „live” (pentru afișaj în timpul testului). */
  liveWpm(): number {
    const ms = this.elapsedMs;
    if (ms < 500) return 0;
    return Math.round(this.netChars() / 5 / (ms / 60000));
  }

  private sampleUpTo(elapsedMs: number) {
    while (this.nextSample * 1000 <= elapsedMs) {
      const t = this.nextSample;
      this.samples.push({
        t,
        wpm: Math.round(this.netChars() / 5 / (t / 60)),
        raw: Math.round(this.secKeys * 12),
        errors: this.secErrors,
      });
      this.secKeys = 0;
      this.secErrors = 0;
      this.lastSampleSec = t;
      this.nextSample++;
    }
  }

  private finish(elapsedMs: number) {
    if (this.status === 'finished') return;
    this.sampleUpTo(elapsedMs);

    // probă finală pentru fracțiunea rămasă (ex. test pe cuvinte care se termină la 12,4 s)
    const rest = elapsedMs / 1000 - this.lastSampleSec;
    if (rest > 0.3 || this.samples.length === 0) {
      const t = Math.max(elapsedMs / 1000, 0.1);
      this.samples.push({
        t: Math.round(t * 10) / 10,
        wpm: Math.round(this.netChars() / 5 / (t / 60)),
        raw: Math.round((this.secKeys * 12) / Math.max(rest, 0.1)),
        errors: this.secErrors,
      });
    }

    this.status = 'finished';
    const minutes = Math.max(elapsedMs, 1) / 60000;
    const total = this.correctKeys + this.wrongKeys;
    const chars = this.charCounts();

    this.result = {
      mode: this.mode,
      limit: this.limit,
      strict: this.strict,
      duration: Math.round((elapsedMs / 1000) * 100) / 100,
      wpm: round2(this.netChars() / 5 / minutes),
      raw: round2(this.rawChars() / 5 / minutes),
      accuracy: total === 0 ? 0 : round2((this.correctKeys / total) * 100),
      consistency: consistency(this.samples.map((s) => s.raw)),
      chars,
      keystrokes: { correct: this.correctKeys, incorrect: this.wrongKeys },
      samples: this.samples,
      keyStats: this.keyStats,
    };
    for (const l of this.listeners) l.onFinish?.(this.result);
  }

  /** Încheiere manuală (ex. Esc). Nu face nimic dacă testul nu a început. */
  abort(): void {
    if (this.status === 'running') this.finish(this.elapsedMs);
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Consistență (0..100) din variația WPM brut pe secunde — formula folosită de Monkeytype. */
export function consistency(values: number[]): number {
  if (values.length < 2) return 100;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean === 0) return 0;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  const cv = sd / mean;
  return round2(100 * (1 - Math.tanh(cv + cv ** 3 / 3 + cv ** 5 / 5)));
}
