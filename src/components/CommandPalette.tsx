import { useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';

export interface Command {
  id: string;
  group: string;
  label: string;
  /** text suplimentar de căutare */
  keywords?: string;
  /** afișat în dreapta (ex. scurtătură) */
  hint?: string;
  /** opțiunea este activă acum */
  active?: boolean;
  run: () => void;
}

/** Fără diacritice și litere mici: „romana” găsește „română”. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-̧̦ͯ]/g, '')
    .toLowerCase();
}

interface Props {
  commands: Command[];
  initialQuery?: string;
  onClose: () => void;
}

export function CommandPalette({ commands, initialQuery = '', onClose }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const tokens = fold(query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return commands;
    return commands.filter((c) => {
      const hay = fold(`${c.group} ${c.label} ${c.keywords ?? ''}`);
      return tokens.every((t) => hay.includes(t));
    });
  }, [commands, query]);

  useEffect(() => {
    inputRef.current?.focus();
    if (initialQuery) inputRef.current?.setSelectionRange(initialQuery.length, initialQuery.length);
  }, [initialQuery]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-sel="1"]')?.scrollIntoView({ block: 'nearest' });
  }, [index, results]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    onClose();
    c.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(results[index]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
    e.stopPropagation();
  };

  let lastGroup = '';
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/50" onMouseDown={onClose}>
      <div
        className="w-[560px] max-w-[92vw] rounded-xl bg-bg border border-sub/40 shadow-2xl overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Caută o comandă: limbă, temă, timp, layout…"
          className="w-full bg-sub-alt px-4 py-3 text-text placeholder:text-sub outline-none select-text"
          spellCheck={false}
          autoComplete="off"
        />
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-1">
          {results.length === 0 && <div className="px-4 py-6 text-sm text-sub">Niciun rezultat.</div>}
          {results.map((c, i) => {
            const header = c.group !== lastGroup;
            lastGroup = c.group;
            return (
              <div key={c.id}>
                {header && <div className="px-4 pt-2 pb-1 text-[11px] uppercase tracking-wider text-sub">{c.group}</div>}
                <button
                  data-sel={i === index ? '1' : undefined}
                  className={`w-full flex items-center gap-2 px-4 py-1.5 text-left text-sm ${
                    i === index ? 'bg-main text-bg' : 'text-text hover:bg-sub-alt'
                  }`}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => run(c)}
                >
                  <span className="w-4 shrink-0">{c.active && <Check size={14} />}</span>
                  <span className="flex-1">{c.label}</span>
                  {c.hint && <span className={`text-xs ${i === index ? 'text-bg/70' : 'text-sub'}`}>{c.hint}</span>}
                </button>
              </div>
            );
          })}
        </div>
        <div className="px-4 py-2 text-[11px] text-sub border-t border-sub/30 flex gap-4">
          <span>↑↓ navighează</span>
          <span>enter selectează</span>
          <span>esc închide</span>
        </div>
      </div>
    </div>
  );
}
