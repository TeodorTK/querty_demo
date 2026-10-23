import type { ReactNode } from 'react';
import { THEMES } from '../themes';
import { updateSettings, type CaretStyle, type FontSize, type Settings } from '../store/settings';
import type { RoLayout } from '../engine/layouts';

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-2 md:gap-6 py-4 border-t border-sub/20 first:border-t-0">
      <div>
        <div className="text-text">{title}</div>
        {hint && <div className="text-xs text-sub mt-1 leading-relaxed">{hint}</div>}
      </div>
      <div className="flex flex-wrap gap-2 content-start">{children}</div>
    </div>
  );
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
        active ? 'bg-main text-bg' : 'bg-sub-alt text-text hover:text-main'
      }`}
    >
      {children}
    </button>
  );
}

const LAYOUTS: { id: RoLayout; name: string; hint: string }[] = [
  { id: 'ro-standard', name: 'Romanian Standard', hint: 'ă î â ș ț direct pe [ ] \\ ; \'' },
  { id: 'ro-programmers', name: 'Romanian Programmers', hint: 'AltGr + a i q s t' },
  { id: 'us-map', name: 'US QWERTY + mapare', hint: '[ ] \\ ; \' produc ă î â ș ț' },
  { id: 'us-plain', name: 'US QWERTY, fără diacritice', hint: 'textul e transliterat (ă→a, ș→s…)' },
];

export function SettingsPage({ s }: { s: Settings }) {
  return (
    <div className="w-full max-w-4xl mx-auto pb-10">
      <Row title="temă">
        {THEMES.map((t) => (
          <button
            key={t.id}
            onClick={() => updateSettings({ theme: t.id })}
            className={`flex items-center gap-3 pl-2 pr-4 py-2 rounded-lg text-sm border-2 transition-colors ${
              s.theme === t.id ? 'border-main' : 'border-transparent hover:border-sub'
            }`}
            style={{ background: t.colors.bg, color: t.colors.text }}
          >
            <span className="flex">
              {[t.colors.main, t.colors.text, t.colors.sub, t.colors.error].map((c, i) => (
                <span key={i} className="w-3.5 h-3.5 rounded-full -ml-1 first:ml-0 border" style={{ background: c, borderColor: t.colors.bg }} />
              ))}
            </span>
            {t.name}
          </button>
        ))}
      </Row>

      <Row
        title="tastatura mea (pentru română)"
        hint="Alege ce layout folosești de fapt. „Standard” și „Programmers” presupun că sistemul de operare este setat pe tastatură românească; pe US QWERTY folosește maparea din aplicație sau modul fără diacritice."
      >
        {LAYOUTS.map((l) => (
          <Choice key={l.id} active={s.roLayout === l.id} onClick={() => updateSettings({ roLayout: l.id })}>
            <div>{l.name}</div>
            <div className={`text-[11px] ${s.roLayout === l.id ? 'text-bg/70' : 'text-sub'}`}>{l.hint}</div>
          </Choice>
        ))}
      </Row>

      <Row title="mod strict" hint="Nu poți continua după o greșeală până nu o corectezi cu Backspace.">
        <Choice active={!s.strict} onClick={() => updateSettings({ strict: false })}>oprit</Choice>
        <Choice active={s.strict} onClick={() => updateSettings({ strict: true })}>pornit</Choice>
      </Row>

      <Row title="tastatură virtuală" hint="Arată tasta următoare, Shift/AltGr și degetul recomandat.">
        <Choice active={s.showKeyboard} onClick={() => updateSettings({ showKeyboard: true })}>afișată</Choice>
        <Choice active={!s.showKeyboard} onClick={() => updateSettings({ showKeyboard: false })}>ascunsă</Choice>
      </Row>

      <Row title="stil cursor">
        {(['line', 'block', 'underline'] as CaretStyle[]).map((c) => (
          <Choice key={c} active={s.caretStyle === c} onClick={() => updateSettings({ caretStyle: c })}>
            {c === 'line' ? 'linie |' : c === 'block' ? 'bloc ▮' : 'sublinie _'}
          </Choice>
        ))}
      </Row>

      <Row title="cursor neted" hint="Animație la mutarea cursorului. Dezactivează-o dacă preferi răspuns instant.">
        <Choice active={s.smoothCaret} onClick={() => updateSettings({ smoothCaret: true })}>pornit</Choice>
        <Choice active={!s.smoothCaret} onClick={() => updateSettings({ smoothCaret: false })}>oprit</Choice>
      </Row>

      <Row title="mărime text">
        {(['sm', 'md', 'lg', 'xl'] as FontSize[]).map((f) => (
          <Choice key={f} active={s.fontSize === f} onClick={() => updateSettings({ fontSize: f })}>
            {{ sm: 'mic', md: 'mediu', lg: 'mare', xl: 'foarte mare' }[f]}
          </Choice>
        ))}
      </Row>

      <Row title="WPM live">
        <Choice active={s.showLiveWpm} onClick={() => updateSettings({ showLiveWpm: true })}>afișat</Choice>
        <Choice active={!s.showLiveWpm} onClick={() => updateSettings({ showLiveWpm: false })}>ascuns</Choice>
      </Row>
    </div>
  );
}
