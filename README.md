# Tastează

Aplicație desktop de tastare rapidă (touch typing), inspirată de Monkeytype, cu accent pe limba română
(diacritice `ă â î ș ț` cu virgulă, conform standardului) și suport complet pentru engleză.

**Stack:** Tauri 2 · React 19 · Vite · TypeScript · Tailwind CSS 3 · Recharts. Date locale în IndexedDB / localStorage.

## Structura proiectului

```
├─ index.html
├─ package.json · vite.config.ts · tsconfig.json · tailwind.config.js · postcss.config.js
├─ app-icon.png                      # sursa pictogramei (regenerezi cu `npx tauri icon app-icon.png`)
├─ src/
│  ├─ main.tsx · App.tsx             # shell: pagini, scurtături globale, paleta de comenzi
│  ├─ index.css                      # Tailwind + stilurile zonei de text, cursorului, tastaturii virtuale
│  ├─ themes.ts                      # Carbon, Serika Dark, Gruvbox, Dracula, Nord, Sepia
│  ├─ engine/
│  │  ├─ TypingEngine.ts             # ★ motorul: taste, greșeli, strict, WPM, acuratețe, statistici pe taste
│  │  ├─ TypingView.ts               # ★ randare imperativă (DOM direct): litere, cursor neted, derulare
│  │  ├─ layouts.ts                  # layout-uri RO Standard / Programmers / US+mapare / fără diacritice, degete
│  │  ├─ languages.ts                # registrul dicționarelor + generatorul de cuvinte
│  │  └─ *.test.ts                   # teste unitare (vitest)
│  ├─ data/
│  │  ├─ ro_1k.ts                    # 1000 de cuvinte românești
│  │  ├─ ro_diacritics.ts            # cuvinte + fraze dense în diacritice
│  │  ├─ ro_proverbe.ts              # proverbe românești
│  │  ├─ en_200.ts · en_1k.ts · en_quotes.ts
│  ├─ components/
│  │  ├─ TypingArea.tsx · useTypingInput.ts · LiveStats.tsx
│  │  ├─ VirtualKeyboard.tsx         # tasta următoare + degetul recomandat
│  │  ├─ ConfigBar.tsx · CommandPalette.tsx
│  │  ├─ Results.tsx                 # WPM brut/net, acuratețe, grafic, taste problematice
│  │  └─ History.tsx · SettingsPage.tsx
│  └─ store/
│     ├─ settings.ts                 # setări (localStorage, useSyncExternalStore)
│     └─ db.ts                       # istoric sesiuni (IndexedDB) + agregări
└─ src-tauri/                        # shell-ul nativ Tauri (Rust)
   ├─ tauri.conf.json · Cargo.toml · build.rs
   ├─ src/main.rs · src/lib.rs
   ├─ capabilities/default.json
   └─ icons/
```

## Rulare (dezvoltare)

Cerințe: **Node.js 20+**.

```bash
npm install
npm run dev        # rulează interfața în browser: http://localhost:1420
npm test           # teste unitare (motor, layout-uri, dicționare)
```

Pentru fereastra desktop nativă ai nevoie și de **Rust** (vezi mai jos), apoi:

```bash
npm run tauri:dev
```

## Împachetare ca aplicație nativă

Tauri generează pachetele **pentru sistemul pe care rulezi build-ul** (nu face cross-compile): `.dmg` doar pe macOS,
`.exe`/`.msi` doar pe Windows, `.deb`/`.AppImage` doar pe Linux. Pentru toate trei, folosește trei mașini sau CI.

### 1. Instalează Rust (o singură dată)

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

(Pe Windows: instalatorul de la <https://rustup.rs> cu toolchain-ul `msvc`.)

### 2. Dependențe de sistem

| Sistem | Ce instalezi |
| --- | --- |
| **macOS** | `xcode-select --install` |
| **Windows** | *Microsoft C++ Build Tools* (workload „Desktop development with C++”); WebView2 vine cu Windows 11 |
| **Linux (Debian/Ubuntu)** | `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev` |

### 3. Build

```bash
npm install
npm run tauri:build
```

Rezultatele apar în `src-tauri/target/release/bundle/`:

| Sistem | Fișier |
| --- | --- |
| macOS | `dmg/Tasteaza_0.1.0_<arch>.dmg` și `macos/Tasteaza.app` |
| Windows | `nsis/Tasteaza_0.1.0_x64-setup.exe` și `msi/Tasteaza_0.1.0_x64_en-US.msi` |
| Linux | `deb/tasteaza_0.1.0_amd64.deb` și `appimage/…AppImage` |

Pentru un singur format: `npm run tauri:build -- --bundles dmg` (sau `nsis`, `msi`, `deb`, `appimage`).

> Aplicațiile nesemnate declanșează avertismente la prima rulare (macOS Gatekeeper: click dreapta → Open;
> Windows SmartScreen: „More info → Run anyway”). Pentru distribuție publică ai nevoie de certificate de semnare.

## Scurtături

| Tastă | Acțiune |
| --- | --- |
| `Tab` | test nou |
| `Esc` sau `Ctrl/Cmd + K` | paleta de comenzi (limbă, mod, timp, temă, layout, cursor…) — caută fără diacritice: „romana”, „nord” |
| `Ctrl/Cmd + Shift + L` | trece instant la următoarea limbă/dicționar |
| `Ctrl/Alt/Cmd + Backspace` | șterge cuvântul curent |
| `Enter` (după rezultat) | test nou |

## Tastaturi și diacritice

Setezi în **Setări → tastatura mea (pentru română)**:

| Opțiune | Cum se scriu `ă â î ș ț` | Presupune |
| --- | --- | --- |
| **Romanian Standard** | direct pe `[` `\` `]` `;` `'` | SO setat pe tastatura *Romanian (Standard)* |
| **Romanian Programmers** | `AltGr` + `a q i s t` | SO setat pe *Romanian (Programmers)* |
| **US QWERTY + mapare** | aplicația transformă `[ \ ] ; '` în `ă â î ș ț` (cu Shift: majuscule) | SO pe US; nu trebuie să schimbi nimic |
| **US QWERTY fără diacritice** | textul e transliterat (`ă→a`, `ș→s`…) | SO pe US |

Indiferent de mod, `ş`/`ţ` cu **sedilă** (layout-uri vechi) sunt convertite automat în `ș`/`ț` cu **virgulă**.
Engleza folosește mereu US QWERTY.

## Cum e obținută latența zero

- `TypingEngine` este o clasă simplă, fără React: starea e în câmpuri mutabile, ceasul e injectabil (testabil).
- `keydown` e ascultat o singură dată, global, și apelează direct `engine.type()` — **fără `setState`**.
- `TypingView` construiește DOM-ul cuvintelor o singură dată per test; la o apăsare modifică doar `className`-ul
  literelor cuvântului curent și mută cursorul cu `transform` (un singur element, compozitat pe GPU).
- Cronometrul și WPM-ul live scriu direct în `textContent`. React se re-randează doar la terminarea testului.
- Măsurat în dezvoltare: ~0,2 ms mediu / ~1 ms maxim per apăsare (handler + actualizare DOM + poziționare cursor).

## Cum se calculează

- **WPM net** = (caractere din cuvintele corecte, cu spațiile lor) ÷ 5 ÷ minute. **WPM brut** = toate caracterele tastate ÷ 5 ÷ minute.
- **Acuratețe** = apăsări corecte ÷ apăsări totale — o greșeală corectată cu Backspace scade totuși acuratețea.
- **Consistență** — din variația WPM brut pe secunde (formula Monkeytype).
- **Taste problematice** — cele mai greșite (cu tasta tastată în loc) și cele mai lente (latență medie până la apăsarea corectă, pauzele > 3 s plafonate).
- Butonul „exersează literele slabe” generează un test doar din cuvinte care conțin acele litere.
- **Mod strict:** greșeala rămâne vizibilă (roșu) și orice altă tastă, inclusiv Space, e blocată până apeși Backspace.

## Demo pe VPS

Interfața este statică: pe server nu rulează Node și nu se deschide un port nou.
Fișierele stau în `/var/www/quertydemo`, iar nginx răspunde doar pentru `quertydemo.duckdns.org`.
Celelalte site-uri de pe același VPS nu sunt modificate.

Build local:

```bash
npm run build:web
```

Prima publicare (după ce domeniul DuckDNS arată spre VPS):

```bash
chmod +x deploy/publish.sh deploy/setup-vps.sh
./deploy/publish.sh --setup
```

Actualizările următoare copiază doar `dist/`:

```bash
./deploy/publish.sh
```

Dacă nu te conectezi ca `root`, rulează `DEPLOY_HOST=utilizator@46.225.226.107 ./deploy/publish.sh --setup`.
HTTPS, după ce site-ul răspunde pe HTTP: `sudo certbot --nginx -d quertydemo.duckdns.org` (doar acest domeniu).

## Limite cunoscute

- Cuvintele din `ro_1k` / `en_1k` sunt o listă comună alcătuită manual, **nu** extrasă dintr-un corpus cu frecvențe măsurate.
- Taste moarte (dead keys) și IME nu sunt suportate; se folosește `KeyboardEvent.key` final.
- Interfața este doar în limba română.
