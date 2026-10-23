import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Keyboard, RotateCcw, Settings as SettingsIcon } from 'lucide-react';
import { TypingEngine } from './engine/TypingEngine';
import { LANGUAGES, makeWordSource, nextLanguage } from './engine/languages';
import { layoutFor, type RoLayout } from './engine/layouts';
import { applyTheme, THEMES } from './themes';
import { getSettings, updateSettings, useSettings, type CaretStyle, type Settings } from './store/settings';
import { addResult, bestFor, getResults } from './store/db';
import { TypingArea } from './components/TypingArea';
import { LiveStats } from './components/LiveStats';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { ConfigBar } from './components/ConfigBar';
import { CommandPalette, type Command } from './components/CommandPalette';
import type { FinishedTest } from './components/Results';
import { SettingsPage } from './components/SettingsPage';
import { useTypingInput } from './components/useTypingInput';

const Results = lazy(() => import('./components/Results').then((m) => ({ default: m.Results })));
const History = lazy(() => import('./components/History').then((m) => ({ default: m.History })));

type Page = 'test' | 'history' | 'settings';

interface Run {
  nonce: number;
  /** cuvinte fixe pentru „repetă textul” */
  preset: string[] | null;
  /** litere de exersat */
  focus: string[] | null;
}

const ROLAYOUT_NAMES: Record<RoLayout, string> = {
  'ro-standard': 'Romanian Standard',
  'ro-programmers': 'Romanian Programmers',
  'us-map': 'US QWERTY + mapare diacritice',
  'us-plain': 'US QWERTY fără diacritice',
};

export default function App() {
  const s = useSettings();
  const [page, setPage] = useState<Page>('test');
  const [palette, setPalette] = useState<string | null>(null); // null = închisă; string = interogarea inițială
  const [run, setRun] = useState<Run>({ nonce: 0, preset: null, focus: null });
  const [finished, setFinished] = useState<FinishedTest | null>(null);

  useEffect(() => applyTheme(s.theme), [s.theme]);

  // Graficele (recharts) nu sunt necesare la primul test. Le încărcăm după ce pagina e gata.
  useEffect(() => {
    const id = window.setTimeout(() => {
      void import('./components/Results');
      void import('./components/History');
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);

  const layoutId = layoutFor(s.language, s.roLayout);
  const limit = s.mode === 'time' ? s.timeLimit : s.wordLimit;

  // Un motor nou per test. Setările vizuale (temă, cursor…) nu fac parte din dependențe.
  const engine = useMemo(() => {
    const source = makeWordSource(s.language, { roLayout: s.roLayout, focus: run.focus ?? undefined });
    const words = run.preset ?? (s.mode === 'time' ? source(80) : source(limit));
    return new TypingEngine({
      mode: s.mode,
      limit,
      strict: s.strict,
      words,
      more: s.mode === 'time' ? source : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.language, s.roLayout, s.mode, limit, s.strict, run]);

  // finalizarea testului -> rezultate + salvare
  useEffect(() => {
    let alive = true;
    const lang = s.language;
    const unsub = engine.subscribe({
      onFinish: async (r) => {
        const history = await getResults().catch(() => []);
        if (!alive) return;
        setFinished({ ...r, lang, prevBest: bestFor(history, lang, r.mode, r.limit) });
        if (r.keystrokes.correct + r.keystrokes.incorrect > 0 && r.duration >= 1) {
          addResult({
            ts: Date.now(),
            lang,
            layout: layoutId,
            mode: r.mode,
            limit: r.limit,
            strict: r.strict,
            duration: r.duration,
            wpm: r.wpm,
            raw: r.raw,
            accuracy: r.accuracy,
            consistency: r.consistency,
            chars: r.chars,
            samples: r.samples,
            keyStats: r.keyStats,
          });
        }
      },
    });
    return () => {
      alive = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  const restart = useCallback(() => {
    setFinished(null);
    setRun((r) => ({ nonce: r.nonce + 1, preset: null, focus: r.focus }));
  }, []);

  /** Schimbă o setare care înseamnă un test nou diferit (limbă, mod, limită) și anulează antrenamentul țintit. */
  const change = useCallback((patch: Partial<Settings>) => {
    updateSettings(patch);
    setFinished(null);
    setRun((r) => ({ nonce: r.nonce + 1, preset: null, focus: null }));
  }, []);

  const repeat = useCallback(() => {
    const words = engine.words.slice();
    setFinished(null);
    setRun((r) => ({ nonce: r.nonce + 1, preset: words, focus: r.focus }));
  }, [engine]);

  const practiceWeak = useCallback((keys: string[]) => {
    setFinished(null);
    setRun((r) => ({ nonce: r.nonce + 1, preset: null, focus: keys }));
  }, []);

  const goTest = () => setPage('test');

  useTypingInput({ engine, layout: layoutId, enabled: page === 'test' && palette === null, onRestart: restart });

  // scurtături globale
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => (p === null ? '' : null));
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        change({ language: nextLanguage(getSettings().language) });
      } else if (e.key === 'Escape' && palette === null) {
        e.preventDefault();
        setPalette('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [palette, change]);

  const commands = useMemo<Command[]>(() => {
    const c: Command[] = [];
    LANGUAGES.forEach((l) =>
      c.push({
        id: `lang-${l.id}`,
        group: 'Limbă',
        label: `${l.flag} · ${l.name}`,
        keywords: l.flag === 'RO' ? 'romana romanian' : 'english engleza',
        hint: l.id === 'ro_1k' ? 'Ctrl/Cmd+Shift+L trece la următoarea' : undefined,
        active: s.language === l.id,
        run: () => {
          change({ language: l.id });
          goTest();
        },
      }),
    );
    (['ro-standard', 'ro-programmers', 'us-map', 'us-plain'] as RoLayout[]).forEach((id) =>
      c.push({
        id: `layout-${id}`,
        group: 'Tastatura mea (română)',
        label: ROLAYOUT_NAMES[id],
        keywords: 'layout tastatura diacritice qwerty',
        active: s.roLayout === id,
        run: () => updateSettings({ roLayout: id }),
      }),
    );
    c.push(
      { id: 'mode-time', group: 'Mod', label: 'timp', active: s.mode === 'time', run: () => { change({ mode: 'time' }); goTest(); } },
      { id: 'mode-words', group: 'Mod', label: 'cuvinte', active: s.mode === 'words', run: () => { change({ mode: 'words' }); goTest(); } },
    );
    ([15, 30, 60, 120] as const).forEach((t) =>
      c.push({
        id: `time-${t}`,
        group: 'Timp',
        label: `${t} secunde`,
        active: s.mode === 'time' && s.timeLimit === t,
        run: () => { change({ mode: 'time', timeLimit: t }); goTest(); },
      }),
    );
    ([10, 25, 50, 100] as const).forEach((w) =>
      c.push({
        id: `words-${w}`,
        group: 'Cuvinte',
        label: `${w} cuvinte`,
        active: s.mode === 'words' && s.wordLimit === w,
        run: () => { change({ mode: 'words', wordLimit: w }); goTest(); },
      }),
    );
    THEMES.forEach((t) =>
      c.push({ id: `theme-${t.id}`, group: 'Temă', label: t.name, active: s.theme === t.id, run: () => updateSettings({ theme: t.id }) }),
    );
    (['line', 'block', 'underline'] as CaretStyle[]).forEach((cs) =>
      c.push({
        id: `caret-${cs}`,
        group: 'Cursor',
        label: { line: 'linie', block: 'bloc', underline: 'sublinie' }[cs],
        keywords: 'caret',
        active: s.caretStyle === cs,
        run: () => updateSettings({ caretStyle: cs }),
      }),
    );
    c.push(
      { id: 'opt-strict', group: 'Opțiuni', label: `Mod strict: ${s.strict ? 'oprește' : 'pornește'}`, keywords: 'strict', active: s.strict, run: () => updateSettings({ strict: !s.strict }) },
      { id: 'opt-kb', group: 'Opțiuni', label: `Tastatură virtuală: ${s.showKeyboard ? 'ascunde' : 'arată'}`, keywords: 'keyboard tastatura ghidaj degete', active: s.showKeyboard, run: () => updateSettings({ showKeyboard: !s.showKeyboard }) },
      { id: 'opt-smooth', group: 'Opțiuni', label: `Cursor neted: ${s.smoothCaret ? 'oprește' : 'pornește'}`, keywords: 'caret smooth', active: s.smoothCaret, run: () => updateSettings({ smoothCaret: !s.smoothCaret }) },
      { id: 'opt-wpm', group: 'Opțiuni', label: `WPM live: ${s.showLiveWpm ? 'ascunde' : 'arată'}`, active: s.showLiveWpm, run: () => updateSettings({ showLiveWpm: !s.showLiveWpm }) },
      { id: 'nav-test', group: 'Navigare', label: 'Test nou', hint: 'Tab', run: () => { goTest(); restart(); } },
      { id: 'nav-history', group: 'Navigare', label: 'Istoric și statistici', run: () => setPage('history') },
      { id: 'nav-settings', group: 'Navigare', label: 'Setări', run: () => setPage('settings') },
    );
    return c;
  }, [s, change, restart]);

  const nav = (p: Page, icon: React.ReactNode, title: string) => (
    <button
      title={title}
      onClick={() => setPage(p)}
      className={`p-2 rounded-lg transition-colors ${page === p ? 'text-main' : 'text-sub hover:text-text'}`}
    >
      {icon}
    </button>
  );

  return (
    <div className="h-full flex flex-col">
      <header className="fade-on-type flex items-center justify-between px-8 pt-6 pb-2">
        <button onClick={() => { goTest(); restart(); }} className="flex items-center gap-3 select-none">
          <Keyboard size={28} className="text-main" />
          <span className="text-2xl font-bold text-text tracking-tight">
            tasteaz<span className="text-main">ă</span>
          </span>
        </button>
        <nav className="flex items-center gap-1">
          {nav('test', <Keyboard size={20} />, 'Test')}
          {nav('history', <BarChart3 size={20} />, 'Istoric')}
          {nav('settings', <SettingsIcon size={20} />, 'Setări')}
        </nav>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto flex flex-col px-8">
        <div className="my-auto w-full flex flex-col items-center gap-8 py-6">
          {page === 'test' && (
            <>
              {!finished && (
                <>
                  <ConfigBar
                    s={s}
                    onChange={(p) => ('mode' in p || 'timeLimit' in p || 'wordLimit' in p ? change(p) : updateSettings(p))}
                    onOpenLanguages={() => setPalette('limba ')}
                  />
                  <div className="w-full max-w-5xl">
                    <LiveStats engine={engine} showWpm={s.showLiveWpm} />
                    <TypingArea engine={engine} caret={s.caretStyle} smooth={s.smoothCaret} fontSize={s.fontSize} />
                  </div>
                  <button
                    onClick={restart}
                    title="Test nou (Tab)"
                    className="fade-on-type p-3 rounded-lg text-sub hover:text-text transition-colors"
                  >
                    <RotateCcw size={20} />
                  </button>
                  {s.showKeyboard && <VirtualKeyboard key={layoutId} engine={engine} layoutId={layoutId} />}
                  {s.showKeyboard && layoutId !== 'us' && layoutId !== 'us-map' && (
                    <div className="fade-on-type text-xs text-sub -mt-4">
                      Layout: {ROLAYOUT_NAMES[s.roLayout]} · sistemul de operare trebuie setat pe aceeași tastatură
                    </div>
                  )}
                </>
              )}
              {finished && (
                <Suspense fallback={<p className="text-sub text-sm">se încarcă rezultatul…</p>}>
                  <Results result={finished} theme={s.theme} onRestart={restart} onRepeat={repeat} onPracticeWeak={practiceWeak} />
                </Suspense>
              )}
            </>
          )}
          {page === 'history' && (
            <Suspense fallback={<p className="text-sub text-sm">se încarcă istoricul…</p>}>
              <History theme={s.theme} />
            </Suspense>
          )}
          {page === 'settings' && <SettingsPage s={s} />}
        </div>
      </main>

      <footer className="fade-on-type px-8 py-4 text-xs text-sub flex flex-wrap justify-center gap-x-6 gap-y-1">
        <span><kbd className="text-text">tab</kbd> test nou</span>
        <span><kbd className="text-text">esc</kbd> / <kbd className="text-text">ctrl+k</kbd> comenzi</span>
        <span><kbd className="text-text">ctrl+shift+l</kbd> schimbă limba</span>
        <span><kbd className="text-text">ctrl+backspace</kbd> șterge cuvântul</span>
      </footer>

      {palette !== null && (
        <CommandPalette commands={commands} initialQuery={palette} onClose={() => setPalette(null)} />
      )}
    </div>
  );
}
