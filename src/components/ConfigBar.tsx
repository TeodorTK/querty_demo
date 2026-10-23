import { Clock, Keyboard, Languages, ShieldAlert, Type } from 'lucide-react';
import { LANG_BY_ID } from '../engine/languages';
import type { Settings } from '../store/settings';

interface Props {
  s: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onOpenLanguages: () => void;
}

const TIMES = [15, 30, 60, 120] as const;
const WORDS = [10, 25, 50, 100] as const;

function Pill({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors ${active ? 'text-main' : 'text-sub hover:text-text'}`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="w-px h-4 bg-bg mx-1" />;

export function ConfigBar({ s, onChange, onOpenLanguages }: Props) {
  const lang = LANG_BY_ID[s.language];
  return (
    <div className="fade-on-type flex flex-wrap items-center justify-center rounded-xl bg-sub-alt px-3 py-1.5 text-sm">
      <Pill onClick={onOpenLanguages} title="Schimbă limba (Ctrl/Cmd+K sau Ctrl/Cmd+Shift+L)">
        <Languages size={14} />
        <span className="text-main text-xs font-bold">{lang.flag}</span>
        {lang.name}
      </Pill>
      <Sep />
      <Pill active={s.mode === 'time'} onClick={() => onChange({ mode: 'time' })}>
        <Clock size={14} /> timp
      </Pill>
      <Pill active={s.mode === 'words'} onClick={() => onChange({ mode: 'words' })}>
        <Type size={14} /> cuvinte
      </Pill>
      <Sep />
      {s.mode === 'time'
        ? TIMES.map((t) => (
            <Pill key={t} active={s.timeLimit === t} onClick={() => onChange({ timeLimit: t })}>
              {t}
            </Pill>
          ))
        : WORDS.map((w) => (
            <Pill key={w} active={s.wordLimit === w} onClick={() => onChange({ wordLimit: w })}>
              {w}
            </Pill>
          ))}
      <Sep />
      <Pill active={s.strict} onClick={() => onChange({ strict: !s.strict })} title="Mod strict: corectezi greșeala cu Backspace înainte să continui">
        <ShieldAlert size={14} /> strict
      </Pill>
      <Pill active={s.showKeyboard} onClick={() => onChange({ showKeyboard: !s.showKeyboard })} title="Tastatură virtuală cu ghidaj pe degete">
        <Keyboard size={14} /> tastatură
      </Pill>
    </div>
  );
}
