import { useEffect, useRef } from 'react';
import type { TypingEngine } from '../engine/TypingEngine';

interface Props {
  engine: TypingEngine;
  showWpm: boolean;
}

/**
 * Contor (timp rămas / cuvinte) și WPM live — actualizate direct în DOM (textContent),
 * fără re-randări React la fiecare tick.
 */
export function LiveStats({ engine, showWpm }: Props) {
  const counterRef = useRef<HTMLDivElement>(null);
  const wpmRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const counter = counterRef.current!;
    const wpm = wpmRef.current!;
    const set = (el: HTMLElement, text: string) => {
      if (el.textContent !== text) el.textContent = text;
    };
    const render = () => {
      if (engine.mode === 'time') {
        const left = Math.max(0, Math.ceil(engine.limit - engine.elapsedMs / 1000));
        set(counter, String(engine.status === 'idle' ? engine.limit : left));
      } else {
        set(counter, `${Math.min(engine.wordIdx, engine.limit)}/${engine.limit}`);
      }
      set(wpm, engine.status === 'running' ? String(engine.liveWpm()) : '');
    };
    render();

    const root = document.documentElement;
    // revenirea mouse-ului reafișează interfața (ca la Monkeytype)
    let lastX = -1;
    let lastY = -1;
    const onMove = (e: MouseEvent) => {
      if (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 12) delete root.dataset.typing;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    window.addEventListener('mousemove', onMove);

    const unsub = engine.subscribe({
      onStart: () => {
        root.dataset.typing = '1';
      },
      onTick: render,
      onActive: render,
      onFinish: () => {
        delete root.dataset.typing;
      },
    });
    return () => {
      unsub();
      window.removeEventListener('mousemove', onMove);
      delete root.dataset.typing;
    };
  }, [engine]);

  return (
    <div className="flex items-baseline gap-6 h-12 text-main">
      <div ref={counterRef} className="text-3xl font-medium tabular-nums" />
      <div ref={wpmRef} className={`text-3xl font-medium tabular-nums text-sub ${showWpm ? '' : 'invisible'}`} />
    </div>
  );
}
