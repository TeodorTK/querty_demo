import { useEffect, useRef } from 'react';
import type { TypingEngine } from '../engine/TypingEngine';
import { charFromKey, type LayoutId } from '../engine/layouts';

interface Options {
  engine: TypingEngine;
  layout: LayoutId;
  enabled: boolean;
  onRestart: () => void;
}

/**
 * Captează tastele global și le trimite direct motorului — fără setState.
 * Handler-ul citește valorile curente din `ref`, deci nu se re-înregistrează la fiecare schimbare.
 */
export function useTypingInput({ engine, layout, enabled, onRestart }: Options) {
  const ref = useRef({ engine, layout, enabled, onRestart });
  ref.current = { engine, layout, enabled, onRestart };

  useEffect(() => {
    // timer-ul testului (100 ms) — singurul lucru „periodic”
    const id = window.setInterval(() => ref.current.engine.tick(), 100);

    const onKeyDown = (e: KeyboardEvent) => {
      const { engine, layout, enabled, onRestart } = ref.current;
      if (!enabled || e.isComposing) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        onRestart();
        return;
      }
      if (engine.status === 'finished') {
        if (e.key === 'Enter') {
          e.preventDefault();
          onRestart();
        }
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        if (e.ctrlKey || e.altKey || e.metaKey) engine.deleteWord();
        else engine.backspace();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        engine.space();
        return;
      }

      // AltGr = Ctrl+Alt pe Windows; Option pe macOS produce direct caracterul final.
      const altGr = e.getModifierState?.('AltGraph') || (e.ctrlKey && e.altKey);
      if ((e.ctrlKey || e.metaKey) && !altGr) return;

      const ch = charFromKey(e.key, e.code, e.shiftKey, layout);
      if (ch) {
        e.preventDefault();
        engine.type(ch);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
