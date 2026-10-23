import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Trash2 } from 'lucide-react';
import { LANG_BY_ID } from '../engine/languages';
import { clearResults, getResults, mergeKeyStats, problemKeys, type StoredResult } from '../store/db';
import { THEME_BY_ID, type ThemeId } from '../themes';
import { keyName } from './Results';

const TIMES = [15, 30, 60, 120];
const WORDS = [10, 25, 50, 100];

function avg(xs: number[]) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

export function History({ theme }: { theme: ThemeId }) {
  const colors = THEME_BY_ID[theme].colors;
  const [rows, setRows] = useState<StoredResult[] | null>(null);

  useEffect(() => {
    getResults().then(setRows);
  }, []);

  const stats = useMemo(() => {
    const r = rows ?? [];
    const last10 = r.slice(0, 10);
    const best = (mode: string, limit: number) =>
      r.filter((x) => x.mode === mode && x.limit === limit).reduce((m, x) => Math.max(m, x.wpm), 0);
    return {
      total: r.length,
      best: r.reduce((m, x) => Math.max(m, x.wpm), 0),
      avg10: avg(last10.map((x) => x.wpm)),
      acc10: avg(last10.map((x) => x.accuracy)),
      seconds: r.reduce((s, x) => s + x.duration, 0),
      pb: { time: TIMES.map((t) => best('time', t)), words: WORDS.map((w) => best('words', w)) },
      trend: r
        .slice(0, 50)
        .reverse()
        .map((x, i) => ({ i: i + 1, wpm: Math.round(x.wpm), acc: Math.round(x.accuracy) })),
      weak: problemKeys(mergeKeyStats(r.slice(0, 100))).missed,
    };
  }, [rows]);

  if (rows === null) return <div className="text-sub">Se încarcă…</div>;

  const wipe = async () => {
    if (!window.confirm('Ștergi tot istoricul de teste? Acțiunea nu poate fi anulată.')) return;
    await clearResults();
    setRows([]);
  };

  if (rows.length === 0) {
    return <div className="text-sub text-center py-20">Nu ai teste salvate încă. Termină un test și va apărea aici.</div>;
  }

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-8 pb-10">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
        {[
          ['teste', stats.total],
          ['cel mai bun wpm', Math.round(stats.best)],
          ['medie ultimele 10', Math.round(stats.avg10)],
          ['acuratețe medie', `${Math.round(stats.acc10)}%`],
          ['timp total', stats.seconds < 120 ? `${Math.round(stats.seconds)} s` : `${Math.round(stats.seconds / 60)} min`],
        ].map(([l, v]) => (
          <div key={l as string}>
            <div className="text-sm text-sub">{l}</div>
            <div className="text-3xl text-main tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      <div>
        <div className="text-sm text-sub mb-2">recorduri personale (wpm)</div>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-3 text-center">
          {TIMES.map((t, i) => (
            <div key={`t${t}`} className="rounded-lg bg-sub-alt py-2">
              <div className="text-xs text-sub">{t}s</div>
              <div className="text-xl text-text">{stats.pb.time[i] ? Math.round(stats.pb.time[i]) : '–'}</div>
            </div>
          ))}
          {WORDS.map((w, i) => (
            <div key={`w${w}`} className="rounded-lg bg-sub-alt py-2">
              <div className="text-xs text-sub">{w} cuv.</div>
              <div className="text-xl text-text">{stats.pb.words[i] ? Math.round(stats.pb.words[i]) : '–'}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="h-[200px]">
        <div className="text-sm text-sub mb-1">evoluție (ultimele 50 de teste)</div>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={stats.trend} margin={{ top: 8, right: 8, bottom: 16, left: -16 }}>
            <CartesianGrid stroke={colors.sub} strokeOpacity={0.25} vertical={false} />
            <XAxis dataKey="i" tick={{ fill: colors.sub, fontSize: 12 }} stroke={colors.sub} />
            <YAxis tick={{ fill: colors.sub, fontSize: 12 }} stroke={colors.sub} />
            <Tooltip
              contentStyle={{ background: colors.subAlt, border: `1px solid ${colors.sub}`, borderRadius: 8, color: colors.text, fontSize: 12 }}
              formatter={(v, n) => [v, n === 'wpm' ? 'wpm' : 'acuratețe %']}
              labelFormatter={(i) => `testul #${i}`}
            />
            <Line type="monotone" dataKey="acc" stroke={colors.sub} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="wpm" stroke={colors.main} strokeWidth={2.5} dot={{ r: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {stats.weak.length > 0 && (
        <div>
          <div className="text-sm text-sub mb-2">tastele cu cele mai multe greșeli (ultimele 100 de teste)</div>
          <div className="flex flex-wrap gap-3">
            {stats.weak.map((k) => (
              <div key={k.key} className="flex items-center gap-2 rounded-lg bg-sub-alt px-3 py-2">
                <span className="text-xl text-text">{keyName(k.key)}</span>
                <span className="text-sm text-error">{k.err}×</span>
                <span className="text-xs text-sub">{Math.round(k.errRate * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm text-sub">ultimele teste</div>
          <button onClick={wipe} className="flex items-center gap-1 text-xs text-sub hover:text-error">
            <Trash2 size={13} /> șterge istoricul
          </button>
        </div>
        <div className="text-sm overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead>
              <tr className="text-sub text-xs text-left">
                <th className="font-normal pb-1">data</th>
                <th className="font-normal pb-1">test</th>
                <th className="font-normal pb-1">limbă</th>
                <th className="font-normal pb-1 text-right">wpm</th>
                <th className="font-normal pb-1 text-right">brut</th>
                <th className="font-normal pb-1 text-right">acuratețe</th>
                <th className="font-normal pb-1 text-right">consist.</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 20).map((r) => (
                <tr key={r.id} className="border-t border-sub/20">
                  <td className="py-1.5 text-sub">{new Date(r.ts).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td className="py-1.5">{r.mode === 'time' ? `${r.limit}s` : `${r.limit} cuv.`}{r.strict ? ' · strict' : ''}</td>
                  <td className="py-1.5 text-sub">{LANG_BY_ID[r.lang]?.name ?? r.lang}</td>
                  <td className="py-1.5 text-right text-main">{Math.round(r.wpm)}</td>
                  <td className="py-1.5 text-right">{Math.round(r.raw)}</td>
                  <td className="py-1.5 text-right">{Math.round(r.accuracy)}%</td>
                  <td className="py-1.5 text-right">{Math.round(r.consistency)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
