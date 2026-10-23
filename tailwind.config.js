/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // variabilele --x-rgb ("r g b") permit modificatori de opacitate: border-sub/20, bg-bg/50 …
        bg: 'rgb(var(--bg-rgb) / <alpha-value>)',
        'sub-alt': 'rgb(var(--sub-alt-rgb) / <alpha-value>)',
        sub: 'rgb(var(--sub-rgb) / <alpha-value>)',
        main: 'rgb(var(--main-rgb) / <alpha-value>)',
        text: 'rgb(var(--text-rgb) / <alpha-value>)',
        error: 'rgb(var(--error-rgb) / <alpha-value>)',
        'error-extra': 'rgb(var(--error-extra-rgb) / <alpha-value>)',
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
