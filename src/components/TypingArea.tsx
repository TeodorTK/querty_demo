import { useEffect, useRef } from 'react';
import type { TypingEngine } from '../engine/TypingEngine';
import { TypingView } from '../engine/TypingView';
import type { CaretStyle, FontSize } from '../store/settings';

interface Props {
  engine: TypingEngine;
  caret: CaretStyle;
  smooth: boolean;
  fontSize: FontSize;
}

/**
 * Gazdă React pentru `TypingView`. Componenta se randează O SINGURĂ DATĂ per test;
 * apăsările de taste nu trec niciodată prin React.
 */
export function TypingArea({ engine, caret, smooth, fontSize }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<TypingView | null>(null);
  const optsRef = useRef({ caret, smooth });
  optsRef.current = { caret, smooth };

  useEffect(() => {
    const view = new TypingView(hostRef.current!, engine, optsRef.current);
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [engine]);

  useEffect(() => {
    viewRef.current?.setOptions({ caret, smooth });
  }, [caret, smooth, fontSize]);

  return <div ref={hostRef} className="tw-host w-full" data-size={fontSize} />;
}
