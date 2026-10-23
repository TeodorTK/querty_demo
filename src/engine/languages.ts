// Registrul limbilor / dicționarelor și generatorul de cuvinte.

import { RO_1K } from '../data/ro_1k';
import { RO_DIACRITICS_PHRASES, RO_DIACRITICS_WORDS } from '../data/ro_diacritics';
import { RO_PROVERBE } from '../data/ro_proverbe';
import { EN_200 } from '../data/en_200';
import { EN_1K } from '../data/en_1k';
import { EN_QUOTES } from '../data/en_quotes';
import { stripDiacritics, type RoLayout } from './layouts';

export type LangId =
  | 'ro_1k'
  | 'ro_diacritice'
  | 'ro_diacritice_fraze'
  | 'ro_proverbe'
  | 'en_200'
  | 'en_1k'
  | 'en_quotes';

export interface Language {
  id: LangId;
  name: string;
  /** `list` = cuvinte amestecate aleatoriu; `quotes` = fraze întregi, concatenate */
  kind: 'list' | 'quotes';
  flag: 'RO' | 'EN';
  items: string[];
}

export const LANGUAGES: Language[] = [
  { id: 'ro_1k', name: 'română 1k', kind: 'list', flag: 'RO', items: RO_1K },
  { id: 'ro_diacritice', name: 'română diacritice', kind: 'list', flag: 'RO', items: RO_DIACRITICS_WORDS },
  { id: 'ro_diacritice_fraze', name: 'română diacritice (fraze)', kind: 'quotes', flag: 'RO', items: RO_DIACRITICS_PHRASES },
  { id: 'ro_proverbe', name: 'română proverbe', kind: 'quotes', flag: 'RO', items: RO_PROVERBE },
  { id: 'en_200', name: 'english 200', kind: 'list', flag: 'EN', items: EN_200 },
  { id: 'en_1k', name: 'english 1k', kind: 'list', flag: 'EN', items: EN_1K },
  { id: 'en_quotes', name: 'english quotes', kind: 'quotes', flag: 'EN', items: EN_QUOTES.map((q) => q.text) },
];

export const LANG_BY_ID: Record<LangId, Language> = Object.fromEntries(
  LANGUAGES.map((l) => [l.id, l]),
) as Record<LangId, Language>;

export function nextLanguage(id: LangId): LangId {
  const i = LANGUAGES.findIndex((l) => l.id === id);
  return LANGUAGES[(i + 1) % LANGUAGES.length].id;
}

export interface SourceOptions {
  roLayout: RoLayout;
  /** exersează aceste litere: favorizează cuvintele care le conțin */
  focus?: string[];
  rng?: () => number;
}

/** Returnează o funcție care produce `n` cuvinte noi la fiecare apel (flux nesfârșit). */
export function makeWordSource(lang: LangId, opts: SourceOptions): (n: number) => string[] {
  const language = LANG_BY_ID[lang];
  const rng = opts.rng ?? Math.random;
  const strip = lang.startsWith('ro') && opts.roLayout === 'us-plain';
  const tf = (s: string) => (strip ? stripDiacritics(s) : s);

  if (language.kind === 'quotes') {
    const queue: string[] = [];
    let bag: string[] = [];
    return (n) => {
      while (queue.length < n) {
        if (bag.length === 0) bag = shuffle(language.items, rng);
        queue.push(...tf(bag.pop()!).split(/\s+/).filter(Boolean));
      }
      return queue.splice(0, n);
    };
  }

  let pool = language.items.map(tf);
  if (opts.focus && opts.focus.length) {
    const f = opts.focus.map((c) => c.toLowerCase());
    const hit = pool.filter((w) => f.some((c) => w.toLowerCase().includes(c)));
    if (hit.length >= 15) pool = hit;
  }
  let prev = '';
  return (n) => {
    const out: string[] = [];
    while (out.length < n) {
      const w = pool[Math.floor(rng() * pool.length)];
      if (w === prev && pool.length > 1) continue;
      out.push(w);
      prev = w;
    }
    return out;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
