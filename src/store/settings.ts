import { useSyncExternalStore } from 'react';
import type { LangId } from '../engine/languages';
import type { RoLayout } from '../engine/layouts';
import type { Mode } from '../engine/TypingEngine';
import type { ThemeId } from '../themes';

export type CaretStyle = 'line' | 'block' | 'underline';
export type FontSize = 'sm' | 'md' | 'lg' | 'xl';

export interface Settings {
  theme: ThemeId;
  language: LangId;
  mode: Mode;
  timeLimit: 15 | 30 | 60 | 120;
  wordLimit: 10 | 25 | 50 | 100;
  strict: boolean;
  showKeyboard: boolean;
  caretStyle: CaretStyle;
  smoothCaret: boolean;
  fontSize: FontSize;
  showLiveWpm: boolean;
  roLayout: RoLayout;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'carbon',
  language: 'ro_1k',
  mode: 'time',
  timeLimit: 30,
  wordLimit: 25,
  strict: false,
  showKeyboard: true,
  caretStyle: 'line',
  smoothCaret: true,
  fontSize: 'md',
  showLiveWpm: true,
  roLayout: 'ro-standard',
};

const KEY = 'tasteaza.settings.v1';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* localStorage indisponibil — folosim valorile implicite */
  }
  return { ...DEFAULT_SETTINGS };
}

let state: Settings = load();
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  return state;
}

export function updateSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignorăm erorile de stocare */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings);
}
