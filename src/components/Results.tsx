import { memo, useMemo } from 'react';
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Crosshair, RotateCcw, Repeat, Trophy } from 'lucide-react';
import type { TestResult } from '../engine/TypingEngine';
import { LANG_BY_ID, type LangId } from '../engine/languages';
import { problemKeys, type KeyReport } from '../store/db';
import { THEME_BY_ID, type ThemeId } from '../themes';

export interface FinishedTest extends TestResult {
  lang: LangId;
  /** cel mai bun WPM anterior pentru aceeași configurație (0 = niciunul) */
  prevBest: number;
}

interface Props {
  result: FinishedTest;
  theme: ThemeId;
  onRestart: () => void;
  onRepeat: () => void;
  onPracticeWeak: (keys: string[]) => void;
}

export function keyName(k: string): string {
  return k === ' ' ? '␣' : k;
}

function Stat({ label, value, sub, big }: { label: string; value: string | number; sub?: string; big?: boolean }) {
  return (
    <div>
      <div className="text-sm text-sub">{label}</div>
      <div className={`${big ? 'text-6xl' : 'text-3xl'} text-main leading-tight tabular-nums`}>{value}</div>
      {sub && <div className="text-xs text-sub mt-0.5">{sub}</div>}
    </div>
  );
}

function ErrDot(props: { cx?: number; cy?: number; payload?: { errors: number }; color: string }) {
  const { cx, cy, payload, color } = props;
  if (cx === undefined || cy === undefined || !payload || payload.errors <= 0) return <g />;
  const s = 4;
  return (
    <path
      d={`M${cx - s},${cy - s} L${cx + s},${cy + s} M${cx - s},${cy + s} L${cx + s},${cy - s}`}
      stroke={color}
      strokeWidth={2}
      fill="none"
    />
  );
}

function KeyRow({ r, mode }: { r: KeyReport; mode: 'missed' | 'slow' }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="w-9 h-9 rounded-md bg-sub-alt text-text flex items-center justify-center text-lg border border-sub/30">
        {keyName(r.key)}
      </div>
      {mode === 'missed' ? (
        <div className="text-sm">
          <span className="text-error">{r.err}×</span> greșit din {r.n}
          <span className="text-sub"> ({Math.round(r.errRate * 100)}%)</span>
          {r.confusedWith && <span className="text-sub"> · tastat «{keyName(r.confusedWith)}»</span>}
        </div>
      ) : (
        <div className="text-sm">
          <span className="text-main">{Math.round(r.avgMs)} ms</span>
          <span className="text-sub"> în medie</span>
        </div>
      )}
    </div>
  );
}

export const Results = memo(function Results({ result, theme, onRestart, onRepeat, onPracticeWeak }: Props) {
  const colors = THEME_BY_ID[theme].colors;
  const { missed, slow } = useMemo(() => problemKeys(result.keyStats), [result]);
  const weak = useMemo(() => {
    const set = new Set<string>();
    for (const r of [...missed.slice(0, 4), ...slow.slice(0, 3)]) if (r.key.trim()) set.add(r.key);
    return Array.from(set);
  }, [missed, slow]);

  const isPb = result.wpm > result.prevBest && result.wpm > 0;
  const lang = LANG_BY_ID[result.lang];
  const testName = result.mode === 'time' ? `timp ${result.limit}s` : `${result.limit} cuvinte`;
  const c = result.chars;

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-8">
      <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] gap-6">
        <div className="flex md:flex-col gap-6 md:gap-4">
          <Stat label="wpm" value={Math.round(result.wpm)} sub={`${result.wpm.toFixed(2)} net`} big />
          <Stat label="acuratețe" value={`${Math.round(result.accuracy)}%`} sub={`${result.accuracy.toFixed(2)}%`} big />
        </div>

        <div className="h-[230px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={result.samples} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid stroke={colors.sub} strokeOpacity={0.25} vertical={false} />
              <XAxis dataKey="t" type="number" domain={[1, 'dataMax']} tick={{ fill: colors.sub, fontSize: 12 }} stroke={colors.sub} allowDecimals={false} />
              <YAxis yAxisId="w" tick={{ fill: colors.sub, fontSize: 12 }} stroke={colors.sub} allowDecimals={false} />
              <YAxis yAxisId="e" orientation="right" tick={{ fill: colors.sub, fontSize: 12 }} stroke={colors.sub} allowDecimals={false} />
              <Tooltip
                cursor={{ stroke: colors.sub, strokeOpacity: 0.5 }}
                contentStyle={{ background: colors.subAlt, border: `1px solid ${colors.sub}`, borderRadius: 8, color: colors.text, fontSize: 12 }}
                labelStyle={{ color: colors.sub }}
                labelFormatter={(t) => `secunda ${t}`}
                formatter={(v, name) => [v, name === 'wpm' ? 'wpm' : name === 'raw' ? 'brut' : 'greșeli']}
              />
              <Line yAxisId="w" type="monotone" dataKey="raw" stroke={colors.sub} strokeWidth={2} dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />
              <Line yAxisId="w" type="monotone" dataKey="wpm" stroke={colors.main} strokeWidth={3} dot={{ r: 3, fill: colors.main, stroke: colors.main }} activeDot={{ r: 5 }} isAnimationActive={false} />
              <Line
                yAxisId="e"
                type="linear"
                dataKey="errors"
                stroke="none"
                dot={(p) => (
                  <ErrDot
                    key={String(p.key ?? p.cx)}
                    cx={p.cx}
                    cy={p.cy}
                    payload={p.payload as { errors: number } | undefined}
                    color={colors.error}
                  />
                )}
                activeDot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
        <Stat label="test" value={testName} sub={`${lang.name}${result.strict ? ' · strict' : ''}`} />
        <Stat label="brut" value={Math.round(result.raw)} sub="toate caracterele" />
        <Stat
          label="caractere"
          value={`${c.correct}/${c.incorrect}/${c.extra}/${c.missed}`}
          sub="corecte / greșite / în plus / lipsă"
        />
        <Stat label="consistență" value={`${Math.round(result.consistency)}%`} />
        <Stat label="timp" value={`${Math.round(result.duration)}s`} />
      </div>

      {isPb && (
        <div className="flex items-center gap-2 text-main">
          <Trophy size={18} />
          <span>
            {result.prevBest ? `Record nou! Anterior: ${Math.round(result.prevBest)} wpm.` : 'Primul rezultat pentru această configurație.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <div className="text-sm text-sub mb-2">taste greșite des</div>
          {missed.length === 0 ? <div className="text-sm text-text">Nicio greșeală pe taste — excelent.</div> : missed.map((r) => <KeyRow key={r.key} r={r} mode="missed" />)}
        </div>
        <div>
          <div className="text-sm text-sub mb-2">taste cu ezitare (cele mai lente)</div>
          {slow.length === 0 ? <div className="text-sm text-sub">Prea puține date pentru acest test.</div> : slow.map((r) => <KeyRow key={r.key} r={r} mode="slow" />)}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button onClick={onRestart} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sub-alt hover:bg-main hover:text-bg transition-colors">
          <RotateCcw size={16} /> test nou <kbd className="text-xs opacity-60">tab</kbd>
        </button>
        <button onClick={onRepeat} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sub-alt hover:bg-main hover:text-bg transition-colors">
          <Repeat size={16} /> repetă textul
        </button>
        {weak.length > 0 && (
          <button
            onClick={() => onPracticeWeak(weak)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sub-alt hover:bg-main hover:text-bg transition-colors"
          >
            <Crosshair size={16} /> exersează literele slabe ({weak.map(keyName).join(' ')})
          </button>
        )}
      </div>
    </div>
  );
});
