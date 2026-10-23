// TypingView — randare imperativă (DOM direct) a textului și a cursorului.
//
// De ce nu React? La fiecare apăsare se schimbă clasa a 1–2 litere și poziția cursorului.
// A trece asta prin reconciliere React ar adăuga latență inutilă. Aici:
//   - DOM-ul cuvintelor se construiește O SINGURĂ DATĂ per test (și se extinde la `onAppend`);
//   - la o apăsare se actualizează doar cuvântul afectat (câteva className-uri);
//   - cursorul e un singur element mutat cu `transform` (compozitat pe GPU).

import type { EngineListener, TypingEngine } from './TypingEngine';
import type { CaretStyle } from '../store/settings';

export interface ViewOptions {
  caret: CaretStyle;
  smooth: boolean;
}

export class TypingView implements EngineListener {
  private viewport: HTMLDivElement;
  private wordsEl: HTMLDivElement;
  private caretEl: HTMLDivElement;
  private wordEls: HTMLDivElement[] = [];
  private letterEls: HTMLElement[][] = [];
  private rowH = 0;
  private scrollY = 0;
  private unsub: () => void;
  private ro: ResizeObserver;
  private disposed = false;
  private caretStyle: CaretStyle;

  constructor(
    private host: HTMLElement,
    private engine: TypingEngine,
    opts: ViewOptions,
  ) {
    this.viewport = document.createElement('div');
    this.viewport.className = 'tw-viewport';
    this.wordsEl = document.createElement('div');
    this.wordsEl.className = 'tw-words';
    this.caretEl = document.createElement('div');
    this.caretEl.className = 'tw-caret idle';
    this.wordsEl.appendChild(this.caretEl);
    this.viewport.appendChild(this.wordsEl);
    host.replaceChildren(this.viewport);

    this.caretStyle = opts.caret;
    this.setOptions(opts);

    for (let i = 0; i < engine.words.length; i++) this.buildWord(i);
    this.measure();
    this.updateScroll();
    this.placeCaret(false);

    this.unsub = engine.subscribe(this);
    this.ro = new ResizeObserver(() => this.relayout());
    this.ro.observe(this.viewport);
    // fonturile se pot încărca după prima randare și schimbă lățimea literelor
    document.fonts?.ready.then(() => this.relayout());
  }

  setOptions(opts: ViewOptions) {
    this.caretStyle = opts.caret;
    this.caretEl.dataset.style = opts.caret;
    this.caretEl.classList.toggle('smooth', opts.smooth);
    if (!this.disposed && this.wordEls.length) this.relayout();
  }

  destroy() {
    this.disposed = true;
    this.unsub();
    this.ro.disconnect();
    this.host.replaceChildren();
  }

  // ------------------------------------------------------------ construcție

  private buildWord(i: number) {
    const el = document.createElement('div');
    el.className = 'tw-word';
    const letters: HTMLElement[] = [];
    for (const ch of Array.from(this.engine.words[i])) {
      const s = document.createElement('span');
      s.textContent = ch;
      el.appendChild(s);
      letters.push(s);
    }
    this.wordsEl.appendChild(el);
    this.wordEls[i] = el;
    this.letterEls[i] = letters;
  }

  // ----------------------------------------------------------- evenimente

  onStart() {
    this.caretEl.classList.remove('idle');
  }

  onAppend(from: number) {
    for (let i = from; i < this.engine.words.length; i++) this.buildWord(i);
  }

  onWord(i: number) {
    const word = this.engine.words[i];
    const inp = this.engine.inputs[i];
    const wordChars = Array.from(word);
    const letters = this.letterEls[i];
    const el = this.wordEls[i];
    if (!el) return;

    for (let k = 0; k < wordChars.length; k++) {
      const cls = k < inp.length ? (inp[k] === wordChars[k] ? 'c' : 'x') : '';
      if (letters[k].className !== cls) letters[k].className = cls;
    }

    // litere în plus: se adaugă / se elimină doar la coadă
    const extra = Math.max(0, inp.length - wordChars.length);
    while (letters.length > wordChars.length + extra) letters.pop()!.remove();
    while (letters.length < wordChars.length + extra) {
      const s = document.createElement('span');
      s.className = 'e';
      s.textContent = inp[letters.length];
      el.appendChild(s);
      letters.push(s);
    }

    el.classList.toggle('err', i < this.engine.wordIdx && inp !== word);
  }

  onActive() {
    this.updateScroll();
  }

  onInput() {
    this.placeCaret(true);
  }

  // ------------------------------------------------------------- layout

  /** Înălțimea unui rând (cuvânt + spațiu între rânduri); viewport-ul arată 3 rânduri. */
  private measure() {
    const first = this.wordEls[0];
    if (!first) return;
    const cs = getComputedStyle(first);
    this.rowH = first.offsetHeight + parseFloat(cs.marginBottom || '0');
    this.viewport.style.height = `${this.rowH * 3}px`;
  }

  private relayout() {
    if (this.disposed) return;
    this.measure();
    this.scrollY = -1; // forțează recalcularea
    this.updateScroll();
    this.placeCaret(false);
  }

  private updateScroll() {
    const el = this.wordEls[this.engine.wordIdx];
    if (!el || !this.rowH) return;
    const line = Math.round(el.offsetTop / this.rowH);
    // cuvântul curent rămâne pe al doilea rând după ce se trece de primul
    const target = Math.max(0, line - 1) * this.rowH;
    if (target !== this.scrollY) {
      this.scrollY = target;
      this.wordsEl.style.transform = `translateY(${-target}px)`;
    }
  }

  private placeCaret(allowTransition: boolean) {
    const i = Math.min(this.engine.wordIdx, this.wordEls.length - 1);
    const letters = this.letterEls[i];
    if (!letters || letters.length === 0) return;
    const inpLen = this.engine.inputs[i].length;
    const base = this.wordsEl.getBoundingClientRect();

    let x: number;
    let r: DOMRect;
    if (inpLen < letters.length) {
      r = letters[inpLen].getBoundingClientRect();
      x = r.left - base.left;
    } else {
      r = letters[letters.length - 1].getBoundingClientRect();
      x = r.right - base.left;
    }
    const y = r.top - base.top;
    const c = this.caretEl;

    if (!allowTransition) c.style.transition = 'none';
    c.style.height = `${r.height}px`;
    if (this.caretStyle === 'line') {
      c.style.width = '';
    } else {
      c.style.width = `${r.width || r.height / 2}px`;
    }
    c.style.transform = `translate(${x}px, ${y}px)`;
    if (!allowTransition) {
      void c.offsetWidth; // aplică stilul fără animație
      c.style.transition = '';
    }
  }
}
