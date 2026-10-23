import { useEffect, useMemo, useRef } from 'react';
import { EXPECT_BACKSPACE, type TypingEngine } from '../engine/TypingEngine';
import { FINGER_NAMES, fingerFor, getLayout, shiftCodeFor, type Finger, type KeyDef, type LayoutId } from '../engine/layouts';

interface Props {
  engine: TypingEngine;
  layoutId: LayoutId;
}

const FINGER_VAR: Record<Finger, string> = {
  lp: 'var(--f-lp)', lr: 'var(--f-lr)', lm: 'var(--f-lm)', li: 'var(--f-li)', th: 'var(--f-th)',
  ri: 'var(--f-ri)', rm: 'var(--f-rm)', rr: 'var(--f-rr)', rp: 'var(--f-rp)',
};

function keyLabel(k: KeyDef): { main: string; shift?: string } {
  if (k.label !== undefined && k.label !== '') return { main: k.label };
  if (k.code === 'Space') return { main: '' };
  const isLetter = k.base.length === 1 && k.shift && k.shift === k.base.toUpperCase() && k.base !== k.shift;
  // litere (și diacritice): doar majuscula; simboluri: caracterul de bază + Shift deasupra
  if (isLetter) return { main: k.shift! };
  return { main: k.base, shift: k.shift };
}

/**
 * Tastatură virtuală: evidențiază tasta următoare, Shift/AltGr necesare și degetul recomandat.
 * Se randează o singură dată; evidențierea se face imperativ prin clase CSS (fără re-randări).
 */
export function VirtualKeyboard({ engine, layoutId }: Props) {
  const layout = useMemo(() => getLayout(layoutId), [layoutId]);
  const rootRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const keys = new Map<string, HTMLElement>();
    root.querySelectorAll<HTMLElement>('[data-code]').forEach((el) => keys.set(el.dataset.code!, el));
    const hint = hintRef.current!;
    let lit: HTMLElement[] = [];

    const clear = () => {
      for (const el of lit) el.classList.remove('next', 'next-shift', 'next-warn');
      lit = [];
    };
    const light = (code: string, cls: string) => {
      const el = keys.get(code);
      if (!el) return;
      el.classList.add(cls);
      lit.push(el);
    };

    const update = () => {
      clear();
      const exp = engine.expected();
      if (exp === null) {
        hint.textContent = '';
        return;
      }
      if (exp === EXPECT_BACKSPACE) {
        light('Backspace', 'next-warn');
        hint.innerHTML = `<span style="color:var(--error)">Greșit — apasă Backspace</span> · ${FINGER_NAMES.rp}`;
        return;
      }
      const loc = layout.locate(exp);
      if (!loc) {
        hint.textContent = '';
        return;
      }
      light(loc.code, 'next');
      const f = fingerFor(loc.code);
      const parts = [`<span class="finger-dot" style="background:${FINGER_VAR[f]}"></span>${FINGER_NAMES[f]}`];
      if (loc.shift) {
        const sc = shiftCodeFor(loc.code);
        light(sc, 'next-shift');
        parts.push(`+ Shift (${FINGER_NAMES[fingerFor(sc)].replace('degetul ', '')})`);
      }
      if (loc.altgr) {
        light('AltRight', 'next-shift');
        parts.push('+ AltGr (degetul mare drept)');
      }
      hint.innerHTML = parts.join(' &nbsp; ');
    };

    update();
    const unsub = engine.subscribe({ onInput: update, onActive: update, onFinish: clear });

    const down = (e: KeyboardEvent) => keys.get(e.code)?.classList.add('pressed');
    const up = (e: KeyboardEvent) => keys.get(e.code)?.classList.remove('pressed');
    const blur = () => keys.forEach((el) => el.classList.remove('pressed'));
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      unsub();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [engine, layout]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={hintRef} className="h-5 text-sm text-sub" />
      <div ref={rootRef} className="vk">
        {layout.rows.map((row, ri) => (
          <div key={ri} className="vk-row">
            {row.map((k) => {
              const { main, shift } = keyLabel(k);
              const f = fingerFor(k.code);
              return (
                <div
                  key={k.code}
                  data-code={k.code}
                  data-finger={f}
                  className={`vk-key ${k.mapped ? 'mapped' : ''}`}
                  style={{ width: `calc(var(--u) * ${k.w} + ${(k.w - 1) * 5}px)` }}
                >
                  {shift && <span className="sh">{shift}</span>}
                  {main}
                  {k.altgr && <span className="ag">{k.altgr}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {layoutId === 'us-map' && (
        <div className="text-xs text-sub">
          Mod US + mapare: <span className="text-main">[</span>=ă <span className="text-main">]</span>=î{' '}
          <span className="text-main">\</span>=â <span className="text-main">;</span>=ș <span className="text-main">'</span>=ț (cu Shift: majuscule)
        </div>
      )}
    </div>
  );
}
