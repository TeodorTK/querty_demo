import { describe, expect, it } from 'vitest';
import { EXPECT_BACKSPACE, TypingEngine, consistency, type EngineOptions } from './TypingEngine';

function make(over: Partial<EngineOptions> = {}) {
  let t = 0;
  const clock = { advance: (ms: number) => (t += ms) };
  const e = new TypingEngine({
    mode: 'words',
    limit: 3,
    words: ['ana', 'are', 'mere'],
    now: () => t,
    ...over,
  });
  const typeStr = (s: string, gap = 0) => {
    for (const ch of s) {
      clock.advance(gap);
      if (ch === ' ') e.space();
      else e.type(ch);
    }
  };
  return { e, clock, typeStr };
}

describe('TypingEngine — mod cuvinte', () => {
  it('pornește la prima apăsare și se termină când ultimul cuvânt e tastat corect', () => {
    const { e, typeStr } = make();
    expect(e.status).toBe('idle');
    typeStr('a');
    expect(e.status).toBe('running');
    typeStr('na are mere');
    expect(e.status).toBe('finished');
    const r = e.getResult()!;
    expect(r.accuracy).toBe(100);
    expect(r.chars).toEqual({ correct: 10, incorrect: 0, extra: 0, missed: 0 });
  });

  it('calculează WPM net și brut cu formula (caractere/5)/minute', () => {
    const b = make();
    b.typeStr('a');
    b.clock.advance(6000);
    b.typeStr('na are mere');
    const rb = b.e.getResult()!;
    // „ana are mere” = 3+1+3+1+4 = 12 caractere în 6 s => 12/5 / 0,1 min = 24 WPM
    expect(rb.duration).toBe(6);
    expect(rb.wpm).toBeCloseTo(24, 1);
    expect(rb.raw).toBeCloseTo(24, 1);
  });

  it('greșelile reduc acuratețea și WPM net, dar rămân în WPM brut', () => {
    const { e, clock, typeStr } = make();
    typeStr('a');
    clock.advance(1000);
    typeStr('xa '); // „axa” în loc de „ana” → greșeală; cuvânt incorect
    clock.advance(1000);
    typeStr('are mere');
    const r = e.getResult()!;
    expect(r.keystrokes.incorrect).toBe(1);
    expect(r.accuracy).toBeLessThan(100);
    expect(r.wpm).toBeLessThan(r.raw);
    expect(r.chars.incorrect).toBe(1);
  });

  it('literele în plus sunt „extra”, cele sărite sunt „missed”', () => {
    const { e, typeStr } = make();
    typeStr('anaxx '); // 2 extra
    typeStr('a '); // 2 lipsă
    typeStr('mere');
    const r = e.getResult()!;
    expect(r.chars.extra).toBe(2);
    expect(r.chars.missed).toBe(2);
    expect(r.keyStats['r'].err).toBe(1); // space prea devreme în loc de „r”
  });

  it('spațiul pe un cuvânt gol este ignorat', () => {
    const { e, typeStr } = make();
    typeStr(' ');
    expect(e.status).toBe('idle');
    expect(e.wordIdx).toBe(0);
  });

  it('Backspace șterge litere și poate reveni la un cuvânt incorect anterior', () => {
    const { e, typeStr } = make();
    typeStr('axa ');
    expect(e.wordIdx).toBe(1);
    e.backspace();
    expect(e.wordIdx).toBe(0);
    expect(e.currentInput).toBe('axa');
    e.backspace();
    e.backspace();
    typeStr('na');
    expect(e.currentInput).toBe('ana');
  });

  it('nu se poate reveni la un cuvânt corect anterior', () => {
    const { e, typeStr } = make();
    typeStr('ana ');
    e.backspace();
    expect(e.wordIdx).toBe(1);
  });

  it('Ctrl+Backspace șterge tot cuvântul curent', () => {
    const { e, typeStr } = make();
    typeStr('xyz');
    e.deleteWord();
    expect(e.currentInput).toBe('');
  });

  it('limitează literele în plus', () => {
    const { e, typeStr } = make();
    typeStr('a'.repeat(50));
    expect(e.currentInput.length).toBe(3 + 10);
  });

  it('finalizează și dacă ultimul cuvânt e greșit, la Space', () => {
    const { e, typeStr } = make();
    typeStr('ana are merx');
    expect(e.status).toBe('running');
    typeStr(' ');
    expect(e.status).toBe('finished');
  });
});

describe('TypingEngine — mod strict', () => {
  it('blochează literele și spațiul după o greșeală până la Backspace', () => {
    const { e, typeStr } = make({ strict: true });
    typeStr('ax');
    expect(e.currentInput).toBe('ax');
    expect(e.expected()).toBe(EXPECT_BACKSPACE);
    typeStr('a'); // blocat
    typeStr(' '); // blocat
    expect(e.currentInput).toBe('ax');
    expect(e.wordIdx).toBe(0);
    e.backspace();
    expect(e.expected()).toBe('n');
    typeStr('na');
    expect(e.currentInput).toBe('ana');
  });

  it('nu permite Space pe un cuvânt incomplet', () => {
    const { e, typeStr } = make({ strict: true });
    typeStr('an ');
    expect(e.wordIdx).toBe(0);
  });

  it('greșeala tot scade acuratețea chiar dacă a fost corectată', () => {
    const { e, typeStr } = make({ strict: true });
    typeStr('ax');
    e.backspace();
    typeStr('na are mere');
    expect(e.getResult()!.accuracy).toBeLessThan(100);
  });
});

describe('TypingEngine — mod timp', () => {
  it('se termină la expirarea timpului și umple cuvinte noi', () => {
    let n = 0;
    const { e, clock, typeStr } = make({
      mode: 'time',
      limit: 15,
      words: Array.from({ length: 50 }, () => 'ab'),
      more: (k) => Array.from({ length: k }, () => `w${n++}`),
    });
    typeStr('ab ');
    clock.advance(5000);
    e.tick();
    expect(e.status).toBe('running');
    clock.advance(10000);
    e.tick();
    expect(e.status).toBe('finished');
    const r = e.getResult()!;
    expect(r.duration).toBe(15);
    expect(r.samples.length).toBe(15);
    expect(r.samples[r.samples.length - 1].t).toBe(15);
  });

  it('adaugă cuvinte noi când te apropii de capăt', () => {
    let appended = -1;
    const { e, typeStr } = make({
      mode: 'time',
      limit: 30,
      words: Array.from({ length: 45 }, () => 'a'),
      more: (k) => Array.from({ length: k }, () => 'b'),
    });
    e.subscribe({ onAppend: (from) => (appended = from) });
    for (let i = 0; i < 6; i++) typeStr('a ');
    expect(appended).toBe(45);
    expect(e.words.length).toBe(105);
    expect(e.inputs.length).toBe(105);
  });

  it('ignoră apăsările după expirare', () => {
    const { e, clock, typeStr } = make({ mode: 'time', limit: 15, words: ['aa', 'bb', 'cc'], more: () => ['dd'] });
    typeStr('a');
    clock.advance(16000);
    typeStr('a'); // declanșează finalizarea, nu mai e înregistrat
    expect(e.status).toBe('finished');
    expect(e.getResult()!.keystrokes.correct).toBe(1);
  });
});

describe('statistici', () => {
  it('măsoară latența doar pentru apăsări corecte și plafonează pauzele', () => {
    const { e, typeStr } = make();
    typeStr('a');
    typeStr('n', 200);
    typeStr('a', 9999); // plafonat la 3000
    typeStr(' a', 100);
    typeStr('re mere', 100);
    const r = e.getResult()!;
    expect(r.keyStats['n'].ms / r.keyStats['n'].msN).toBe(200);
    expect(r.keyStats['a'].ms / r.keyStats['a'].msN).toBeGreaterThan(200);
  });

  it('înregistrează ce tastă a fost apăsată în loc de cea corectă', () => {
    const { e, typeStr } = make();
    typeStr('as');
    expect(e.getResult()).toBeNull();
    expect(e.expected()).toBe('a');
    typeStr('a');
    typeStr(' are mere');
  });

  it('consistența: 100 pentru valori egale, mai mică pentru valori variabile', () => {
    expect(consistency([50, 50, 50, 50])).toBe(100);
    expect(consistency([10, 90, 10, 90])).toBeLessThan(50);
    expect(consistency([60])).toBe(100);
  });
});
