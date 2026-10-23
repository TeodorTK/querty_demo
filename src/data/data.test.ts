import { describe, expect, it } from 'vitest';
import { LANGUAGES, makeWordSource } from '../engine/languages';
import { getLayout } from '../engine/layouts';

describe('dicționare', () => {
  const count = (id: string) => LANGUAGES.find((l) => l.id === id)!.items.length;

  it('au dimensiunile cerute', () => {
    expect(count('ro_1k')).toBe(1000);
    expect(count('en_1k')).toBe(1000);
    expect(count('en_200')).toBeGreaterThanOrEqual(190);
    expect(count('ro_diacritice')).toBeGreaterThanOrEqual(200);
    expect(count('en_quotes')).toBeGreaterThanOrEqual(30);
    expect(count('ro_diacritice_fraze')).toBeGreaterThanOrEqual(20);
    expect(count('ro_proverbe')).toBeGreaterThanOrEqual(30);
  });

  it('nu au duplicate în listele de cuvinte', () => {
    for (const l of LANGUAGES.filter((x) => x.kind === 'list')) {
      expect(new Set(l.items).size, l.id).toBe(l.items.length);
    }
  });

  it('româna folosește doar ș/ț cu virgulă (niciodată cedilă)', () => {
    for (const l of LANGUAGES.filter((x) => x.flag === 'RO')) {
      for (const w of l.items) expect(/[şţŞŢ]/.test(w), `${l.id}: ${w}`).toBe(false);
    }
  });

  it('româna nu conține caractere care intră în conflict cu maparea US (; : \' " [ ] \\ { } |)', () => {
    for (const l of LANGUAGES.filter((x) => x.flag === 'RO')) {
      for (const w of l.items) expect(/[;:'"\[\]\\{}|]/.test(w), `${l.id}: ${w}`).toBe(false);
    }
  });

  it('lista de diacritice conține efectiv diacritice', () => {
    const l = LANGUAGES.find((x) => x.id === 'ro_diacritice')!;
    for (const w of l.items) expect(/[ăâîșț]/.test(w), w).toBe(true);
  });

  it('fiecare caracter din fiecare limbă poate fi localizat pe layout-ul corespunzător', () => {
    for (const l of LANGUAGES) {
      const layouts = l.flag === 'RO' ? (['ro-standard', 'ro-programmers', 'us-map'] as const) : (['us'] as const);
      for (const id of layouts) {
        const lay = getLayout(id);
        for (const item of l.items) {
          for (const ch of item) {
            if (ch === ' ') continue;
            expect(lay.locate(ch), `${l.id}/${id}: «${ch}» în «${item}»`).not.toBeNull();
          }
        }
      }
    }
  });

  it('generatorul produce numărul cerut de cuvinte, fără diacritice pe us-plain', () => {
    for (const l of LANGUAGES) {
      const src = makeWordSource(l.id, { roLayout: 'us-plain' });
      const w = src(120);
      expect(w.length).toBe(120);
      if (l.flag === 'RO') for (const x of w) expect(/[ăâîșț]/i.test(x)).toBe(false);
    }
  });

  it('focus pe litere favorizează cuvintele care le conțin', () => {
    const src = makeWordSource('ro_1k', { roLayout: 'ro-standard', focus: ['ț'] });
    const w = src(50);
    expect(w.every((x) => x.includes('ț'))).toBe(true);
  });
});
