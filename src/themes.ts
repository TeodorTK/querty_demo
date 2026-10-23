export type ThemeId = 'carbon' | 'serika' | 'gruvbox' | 'dracula' | 'nord' | 'sepia';

export interface ThemeColors {
  bg: string;
  subAlt: string;
  sub: string;
  main: string;
  text: string;
  error: string;
  errorExtra: string;
  caret: string;
}

export interface Theme {
  id: ThemeId;
  name: string;
  colors: ThemeColors;
}

export const THEMES: Theme[] = [
  {
    id: 'carbon',
    name: 'Carbon',
    colors: { bg: '#313131', subAlt: '#2b2b2b', sub: '#616161', main: '#f66e0d', text: '#f5e6c8', error: '#e72d2d', errorExtra: '#7e2a33', caret: '#f66e0d' },
  },
  {
    id: 'serika',
    name: 'Serika Dark',
    colors: { bg: '#323437', subAlt: '#2c2e31', sub: '#646669', main: '#e2b714', text: '#d1d0c5', error: '#ca4754', errorExtra: '#7e2a33', caret: '#e2b714' },
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    colors: { bg: '#282828', subAlt: '#32302f', sub: '#7c6f64', main: '#d79921', text: '#ebdbb2', error: '#fb4934', errorExtra: '#9d0006', caret: '#d79921' },
  },
  {
    id: 'dracula',
    name: 'Dracula',
    colors: { bg: '#282a36', subAlt: '#232530', sub: '#6272a4', main: '#bd93f9', text: '#f8f8f2', error: '#ff5555', errorExtra: '#bd2c2c', caret: '#ff79c6' },
  },
  {
    id: 'nord',
    name: 'Nord',
    colors: { bg: '#2e3440', subAlt: '#292e39', sub: '#697386', main: '#88c0d0', text: '#d8dee9', error: '#bf616a', errorExtra: '#8a434a', caret: '#88c0d0' },
  },
  {
    id: 'sepia',
    name: 'Sepia',
    colors: { bg: '#f1e7d0', subAlt: '#e7dcc0', sub: '#a89a7c', main: '#8a4b1f', text: '#3b3022', error: '#b3261e', errorExtra: '#d9908a', caret: '#8a4b1f' },
  },
];

export const THEME_BY_ID: Record<ThemeId, Theme> = Object.fromEntries(THEMES.map((t) => [t.id, t])) as Record<ThemeId, Theme>;

function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export function applyTheme(id: ThemeId) {
  const c = THEME_BY_ID[id].colors;
  const s = document.documentElement.style;
  const set = (name: string, hex: string) => {
    s.setProperty(`--${name}`, hex); // pentru CSS propriu
    s.setProperty(`--${name}-rgb`, rgb(hex)); // pentru Tailwind (cu opacitate)
  };
  set('bg', c.bg);
  set('sub-alt', c.subAlt);
  set('sub', c.sub);
  set('main', c.main);
  set('text', c.text);
  set('error', c.error);
  set('error-extra', c.errorExtra);
  s.setProperty('--caret', c.caret);
  document.documentElement.style.colorScheme = id === 'sepia' ? 'light' : 'dark';
}
