// Layout-uri de tastatură, mapare pe degete și normalizarea caracterelor tastate.
//
// Fizic folosim mereu geometria ANSI (US). Ce se schimbă între layout-uri este
// ce caracter produce fiecare tastă fizică (identificată prin `KeyboardEvent.code`).

export type RoLayout = 'ro-standard' | 'ro-programmers' | 'us-map' | 'us-plain';
export type LayoutId = RoLayout | 'us';

export type Finger = 'lp' | 'lr' | 'lm' | 'li' | 'th' | 'ri' | 'rm' | 'rr' | 'rp';

export const FINGER_NAMES: Record<Finger, string> = {
  lp: 'degetul mic stâng',
  lr: 'degetul inelar stâng',
  lm: 'degetul mijlociu stâng',
  li: 'degetul arătător stâng',
  th: 'degetul mare',
  ri: 'degetul arătător drept',
  rm: 'degetul mijlociu drept',
  rr: 'degetul inelar drept',
  rp: 'degetul mic drept',
};

export interface KeyDef {
  code: string;
  base: string;
  shift?: string;
  altgr?: string;
  altgrShift?: string;
  /** lățime relativă (1 = o tastă normală) */
  w: number;
  /** text afișat pentru taste non-caracter (Shift, Tab, ...) */
  label?: string;
  /** tastă remapată de aplicație (mod US QWERTY cu diacritice) */
  mapped?: boolean;
}

export interface KeyLocation {
  code: string;
  shift: boolean;
  altgr: boolean;
}

export interface Layout {
  id: LayoutId;
  rows: KeyDef[][];
  locate(ch: string): KeyLocation | null;
}

// ---------------------------------------------------------------- degete

const FINGER_BY_CODE: Record<string, Finger> = {};
function assign(f: Finger, codes: string) {
  for (const c of codes.split(' ')) FINGER_BY_CODE[c] = f;
}
assign('lp', 'Backquote Digit1 Tab KeyQ CapsLock KeyA ShiftLeft KeyZ ControlLeft');
assign('lr', 'Digit2 KeyW KeyS KeyX');
assign('lm', 'Digit3 KeyE KeyD KeyC');
assign('li', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB');
assign('ri', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM');
assign('rm', 'Digit8 KeyI KeyK Comma');
assign('rr', 'Digit9 KeyO KeyL Period');
assign('rp', 'Digit0 Minus Equal Backspace KeyP BracketLeft BracketRight Backslash Semicolon Quote Enter Slash ShiftRight ControlRight');
assign('th', 'Space AltLeft AltRight MetaLeft MetaRight ContextMenu');

export function fingerFor(code: string): Finger {
  return FINGER_BY_CODE[code] ?? 'th';
}

/** Degetul mic care apasă Shift: cel de pe mâna opusă tastei de bază. */
export function shiftCodeFor(code: string): 'ShiftLeft' | 'ShiftRight' {
  return fingerFor(code).startsWith('l') ? 'ShiftRight' : 'ShiftLeft';
}

// ------------------------------------------------------------ layout US

type Spec = { code: string; base: string; shift?: string; w?: number; label?: string };

const sym = (code: string, base: string, shift: string, w = 1): Spec => ({ code, base, shift, w });
const letter = (ch: string): Spec => ({
  code: `Key${ch.toUpperCase()}`,
  base: ch,
  shift: ch.toUpperCase(),
  w: 1,
});
const special = (code: string, label: string, w: number): Spec => ({ code, base: '', label, w });

const US_ROWS: Spec[][] = [
  [
    sym('Backquote', '`', '~'),
    sym('Digit1', '1', '!'),
    sym('Digit2', '2', '@'),
    sym('Digit3', '3', '#'),
    sym('Digit4', '4', '$'),
    sym('Digit5', '5', '%'),
    sym('Digit6', '6', '^'),
    sym('Digit7', '7', '&'),
    sym('Digit8', '8', '*'),
    sym('Digit9', '9', '('),
    sym('Digit0', '0', ')'),
    sym('Minus', '-', '_'),
    sym('Equal', '=', '+'),
    special('Backspace', '⌫', 2),
  ],
  [
    special('Tab', 'Tab', 1.5),
    ...'qwertyuiop'.split('').map(letter),
    sym('BracketLeft', '[', '{'),
    sym('BracketRight', ']', '}'),
    sym('Backslash', '\\', '|', 1.5),
  ],
  [
    special('CapsLock', 'Caps', 1.75),
    ...'asdfghjkl'.split('').map(letter),
    sym('Semicolon', ';', ':'),
    sym('Quote', "'", '"'),
    special('Enter', 'Enter', 2.25),
  ],
  [
    special('ShiftLeft', 'Shift', 2.25),
    ...'zxcvbnm'.split('').map(letter),
    sym('Comma', ',', '<'),
    sym('Period', '.', '>'),
    sym('Slash', '/', '?'),
    special('ShiftRight', 'Shift', 2.75),
  ],
  [
    special('ControlLeft', 'Ctrl', 1.25),
    special('MetaLeft', '⌘', 1.25),
    special('AltLeft', 'Alt', 1.25),
    { code: 'Space', base: ' ', w: 6.25, label: '' },
    special('AltRight', 'AltGr', 1.25),
    special('MetaRight', '⌘', 1.25),
    special('ContextMenu', '≡', 1.25),
    special('ControlRight', 'Ctrl', 1.25),
  ],
];

// ---------------------------------------------------- diacritice românești

const D = {
  ă: ['ă', 'Ă'],
  â: ['â', 'Â'],
  î: ['î', 'Î'],
  ș: ['ș', 'Ș'],
  ț: ['ț', 'Ț'],
} as const;

/** Poziții Romanian Standard (SR 13392) — aceleași și pentru maparea din aplicație pe US. */
const RO_STANDARD_POS: Record<string, readonly [string, string]> = {
  BracketLeft: D.ă,
  BracketRight: D.î,
  Backslash: D.â,
  Semicolon: D.ș,
  Quote: D.ț,
};

/** Romanian Programmers: AltGr + literă. */
const RO_PROGRAMMERS_ALTGR: Record<string, readonly [string, string]> = {
  KeyA: D.ă,
  KeyQ: D.â,
  KeyI: D.î,
  KeyS: D.ș,
  KeyT: D.ț,
};

// ------------------------------------------------------------ construcție

function build(id: LayoutId): Layout {
  const rows: KeyDef[][] = US_ROWS.map((row) =>
    row.map((s) => {
      const k: KeyDef = { code: s.code, base: s.base, shift: s.shift, w: s.w ?? 1, label: s.label };
      if (id === 'ro-standard' || id === 'us-map') {
        const o = RO_STANDARD_POS[s.code];
        if (o) {
          k.base = o[0];
          k.shift = o[1];
          if (id === 'us-map') k.mapped = true;
        }
      } else if (id === 'ro-programmers') {
        const o = RO_PROGRAMMERS_ALTGR[s.code];
        if (o) {
          k.altgr = o[0];
          k.altgrShift = o[1];
        }
      }
      return k;
    }),
  );

  const index = new Map<string, KeyLocation>();
  const put = (ch: string | undefined, loc: KeyLocation) => {
    if (ch && !index.has(ch)) index.set(ch, loc);
  };
  // stratul de bază are prioritate (primul înregistrat câștigă)
  for (const row of rows) for (const k of row) put(k.base.length === 1 ? k.base : undefined, { code: k.code, shift: false, altgr: false });
  for (const row of rows) for (const k of row) put(k.shift, { code: k.code, shift: true, altgr: false });
  for (const row of rows) for (const k of row) put(k.altgr, { code: k.code, shift: false, altgr: true });
  for (const row of rows) for (const k of row) put(k.altgrShift, { code: k.code, shift: true, altgr: true });

  return { id, rows, locate: (ch) => index.get(ch) ?? null };
}

const cache = new Map<LayoutId, Layout>();
export function getLayout(id: LayoutId): Layout {
  let l = cache.get(id);
  if (!l) {
    l = build(id);
    cache.set(id, l);
  }
  return l;
}

/** Layout-ul efectiv pentru o limbă: engleza folosește mereu US, româna după setare. */
export function layoutFor(lang: string, ro: RoLayout): LayoutId {
  if (!lang.startsWith('ro')) return 'us';
  return ro === 'us-plain' ? 'us' : ro;
}

// ------------------------------------------------ normalizare text / taste

const STRIP: Record<string, string> = {
  ă: 'a', â: 'a', î: 'i', ș: 's', ț: 't', ş: 's', ţ: 't',
  Ă: 'A', Â: 'A', Î: 'I', Ș: 'S', Ț: 'T', Ş: 'S', Ţ: 'T',
};

/** Elimină diacriticele românești (pentru modul „fără diacritice”). */
export function stripDiacritics(s: string): string {
  return s.replace(/[ăâîșțşţĂÂÎȘȚŞŢ]/g, (c) => STRIP[c]);
}

/** Cedilă (legacy) -> virgulă dedesubt (standard românesc). */
const CEDILLA: Record<string, string> = { ş: 'ș', Ş: 'Ș', ţ: 'ț', Ţ: 'Ț' };
export function fixCedilla(s: string): string {
  return s.replace(/[şŞţŢ]/g, (c) => CEDILLA[c]);
}

/** Taste fizice care produc diacritice în modul US + mapare (shift = majusculă). */
const US_MAP: Record<string, readonly [string, string]> = RO_STANDARD_POS;

/**
 * Transformă un eveniment de tastă în caracterul de tastat, sau `null` dacă nu e un caracter.
 * - normalizează ş/ţ (cedilă) -> ș/ț (virgulă);
 * - în modul `us-map`, tastele [ ] \ ; ' produc ă î â ș ț (cu Shift: majuscule),
 *   dar numai dacă SO-ul nu a produs deja o literă (layout românesc real).
 */
export function charFromKey(key: string, code: string, shiftKey: boolean, layout: LayoutId): string | null {
  if (key.length !== 1) return null;
  if (layout === 'us-map') {
    const m = US_MAP[code];
    if (m && key.charCodeAt(0) < 128) return m[shiftKey ? 1 : 0];
  }
  return fixCedilla(key);
}
