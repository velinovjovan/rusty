# Rusty — JetBrains Hackathon Web Game

## Project Overview
A browser-based 3D exploration game where the player walks through 7 era-themed city districts and enters each one to solve a decade-appropriate coding challenge inside an era-accurate IDE interface.

## Tech Stack
- **Engine**: BabylonJS v9 (`@babylonjs/core`, `@babylonjs/loaders`, `@babylonjs/havok`)
- **Language**: TypeScript (strict, ES2023 target)
- **Bundler**: Vite v8 (no vite.config — dev mode serves subdirectory index.html files automatically)
- **Inspector**: `@babylonjs/inspector` (devDependency, not imported in production code)

## Dev Commands
```bash
npm run dev      # start dev server
npm run build    # tsc + vite build
npm run preview  # preview production build
```

## Important Conventions
- **Communication**: After every code modification, start the explanation with the user's name: **Jowwan**
- TypeScript strict mode: `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`
- Named exports only — no default exports
- Import TS files with explicit `.ts` extension (required by `allowImportingTsExtensions`)

---

## Project Structure
```
index.html           # 3D world entry point (canvas + D-pad overlay + enter button)
src/
  main.ts            # BabylonJS scene: engine, player, ellipse movement, city spawning, proximity UI
  city.ts            # spawnCity() — generic city mesh cluster + floating label + entrance sign
  decade.ts          # shared decade page script (reads era from pathname, renders page)
  style.css          # fullscreen canvas + D-pad + enter button styles
{30s,20s,10s,00s,90s,80s,70s}/
  index.html         # era entry point — imports /src/decade.ts (or era-specific script on branch)
```

---

## 3D World — Scene Setup

- **Camera**: `ArcRotateCamera` alpha=`-π/2`, beta=`π×5/12` (75° from vertical), radius=15, fov=1.1. No `attachControl` — fully locked, follows player each frame.
- **Player**: 1×1×1 orange box. Free movement in XZ, constrained to ellipse interior `(a=20, b=12)`. Axis-independent clamping so diagonal movement slides along the wall. Spawns at `(0, 0.5, -11)`.
- **Movement**: WASD + Arrow keys + on-screen D-pad. Direction vector normalized before scaling by `SPEED=0.12`.
- **Floor**: 200×200 ground (dark green) + `CreateLineSystem` grid at y=0.01 (1-unit cells, 120×120 area).
- **Sky + Fog**: `clearColor` + `FOGMODE_EXP2` (density=0.015) both set to cornflower blue `(0.53, 0.81, 0.98)`.

## 3D World — Era Cities

Player ellipse: `a=20, b=12`. City ellipse: `a=38, b=26`. Cities span arc `PI×0.1 → PI×0.9`.
From spawn, **screen-right = newer/future, screen-left = older**.

| Era | Screen position | World approx |
|-----|----------------|--------------|
| 30s | far right | (37.4, 8.0) |
| 20s | right | (28.5, 15.2) |
| 10s | slightly right | (15.6, 23.3) |
| 00s | center | (0, 26) |
| 90s | slightly left | (-15.6, 23.3) |
| 80s | left | (-28.5, 15.2) |
| 70s | far left | (-37.4, 8.0) |

Each city (`src/city.ts`):
- A `TransformNode` root rotated to face origin (`Math.atan2(-cx, -cz)`)
- Era-specific GLB model loaded via `SceneLoader.ImportMeshAsync` and parented to the root
- Entrance sign: 6×1.5 plane at local `(0, 4, 5)` with `billboardMode=2` (always faces camera), `DynamicTexture` material (dark navy, blue accent bars, white bold text, `emissiveTexture`)
- All 7 models loaded in parallel with `Promise.all` before the render loop starts

**Model files** (`/models/` — served from project root in dev mode; move to `public/models/` before shipping):

| Era tag | GLB file |
|---------|----------|
| 30s | `City_2030s.glb` |
| 20s | `City_2020s.glb` |
| 10s | `City_2010s.glb` |
| 00s | `City_2000s.glb` |
| 90s | `City_1990s.glb` |
| 80s | `City_1980s.glb` |
| 70s | `City_1970s.glb` |

**Enter button**: appears in the D-pad row when the player is within 18 units of a city. Navigates to `../{era}/`.

---

## Branch Architecture

The project is split across git branches. Each team member owns one or more era branches.

```
main
├── era/30s     (branched from main)
├── era/20s     (branched from main)
├── era/10s     (branched from main)
├── era/00s     (branched from main)
├── era/90s     (branched from main)
├── era/80s     (branched from main)
└── era/70s     (branched from main)
```

**Rules:**
- `main` owns everything under `src/main.ts`, `src/city.ts`, `src/style.css`, `index.html`. Era branches do not modify these.
- Each era branch replaces only its own `{era}/index.html` and adds `src/era-{era}.ts` (or equivalent).
- The shared `src/decade.ts` is the stub — era branches replace it with their full IDE implementation inside their own subfolder script, keeping `src/decade.ts` as the fallback stub on `main`.
- Merging an era branch into main merges only the era subfolder changes.

---

## Decade IDE Specification

### The Challenge Mechanic (identical across all branches)

Each era page is a fully styled, era-accurate fake IDE. The player sees a code snippet with a deliberate bug and must fix it within a time limit.

**Flow:**
1. Page loads → IDE chrome renders → challenge code appears in the editor
2. Timer starts counting down (visible, prominent)
3. Player edits the code in-place (the editor is a styled `<textarea>` or `contenteditable` region)
4. Player submits (button click or Enter shortcut) OR timer hits 0
5. Code is compared against the expected solution (normalized: trim trailing whitespace per line)
6. **Success**: show a "Fixed!" overlay with score/time remaining + "Back to map" link
7. **Failure** (wrong answer or timeout): show error overlay + "Try again" and "Back to map" options

**Challenge data shape (every branch must follow this):**
```typescript
interface Challenge {
    id: string;             // unique slug, e.g. "00s-nullpointer-1"
    description: string;    // one sentence: what is broken and what to do
    brokenCode: string;     // the full code shown in the editor, including the bug
    solution: string;       // the full corrected code (used for comparison)
    timeLimit: number;      // seconds (suggested defaults below)
    language: string;       // for display / syntax hint, e.g. "java", "pascal", "fortran"
    editableLines: number[]; // 1-based line numbers the player is expected to change (hint only)
}
```

**Comparison rule:** `normalize(input) === normalize(solution)` where `normalize` trims each line's trailing whitespace, removes trailing blank lines, and lowercases for case-insensitive languages (FORTRAN, BASIC, COBOL).

**Each era provides a pool of 2–3 challenges.** One is selected at random on page load. This keeps replays fresh.

**Suggested time limits:**
| Era | Seconds | Rationale |
|-----|---------|-----------|
| 30s | 45 | AI-era — expected to be fast |
| 20s | 60 | Modern, familiar syntax |
| 10s | 60 | Java/Kotlin, familiar |
| 00s | 75 | Java verbose, slightly slower |
| 90s | 90 | C/Pascal, less familiar today |
| 80s | 90 | BASIC/Pascal, slow typing simulation |
| 70s | 120 | FORTRAN columns, unfamiliar rules |

---

## Per-Decade IDE Aesthetic & Challenge Language

### 2030s — JetBrains AI Studio (speculative future)
- **Visual**: Pure black bg (`#000`), neon cyan/blue accents (`#00d4ff`), thin sans-serif UI font, animated glowing cursor, floating "AI suggestion" ghost panel to the right of the editor, subtle scan-line overlay.
- **Language**: Python 4 or TypeScript with AI annotations (fictional `@ai_generated` decorator)
- **Challenge flavour**: AI wrote the code but introduced a subtle logic error — a wrong operator, an off-by-one, a hallucinated method name. The player must spot what the AI got wrong.
- **Editor feel**: ultra-minimal, every pixel counts.

### 2020s — JetBrains New UI / Fleet (2022–present)
- **Visual**: JetBrains New UI dark (`#1e1f22` bg, `#2d2f31` sidebar, `#3574f0` accent). Clean tab strip, compact toolbar icons, rounded corners on panels.
- **Language**: Kotlin (null safety, coroutines, data classes)
- **Challenge flavour**: Null safety violation — a `?.` that should be `!!` or vice versa; a missing `suspend` keyword; a wrong `when` branch.
- **Reference UI**: IntelliJ IDEA 2022+ New UI, Fleet.

### 2010s — JetBrains Darcula (2012–2021)
- **Visual**: Classic Darcula (`#2b2b2b` bg, `#3c3f41` toolbar, orange/yellow highlights `#cc7832` for keywords). Heavy traditional toolbar, project tree panel on left, status bar at bottom showing "ready".
- **Language**: Java 8–11 (lambdas, streams, generics)
- **Challenge flavour**: Broken lambda or stream — missing `.collect(...)`, wrong comparator, unclosed stream chain.
- **Reference UI**: IntelliJ IDEA 12–2021 with Darcula theme.

### 2000s — IntelliJ IDEA Classic (2001–2009)
- **Visual**: Light Swing theme — white editor bg, light gray toolbars (`#d4d0c8`), blue/gray menu bar. Heavier chrome, classic toolbar with icons that look hand-painted. Font: Courier New.
- **Language**: Java 1.4–1.5 (pre/early generics, checked exceptions, verbose)
- **Challenge flavour**: Missing `throws` declaration, wrong cast, forgotten `import` on a single line.
- **Reference UI**: IntelliJ IDEA 4–8, early Java Swing IDEs.

### 1990s — Borland Delphi / Visual C++ 6
- **Visual**: Windows 95/98 gray chrome (`#c0c0c0`), raised 3D borders (`inset`/`outset`), MDI-style inner window, component palette strip at top, classic Windows bitmap toolbar icons, blue title bar (`#000080`).
- **Language**: Object Pascal (Delphi) or C
- **Challenge flavour**: Missing `:=` assignment in Pascal, wrong pointer dereference in C, missing `begin`/`end` pair.
- **Reference UI**: Delphi 3–6, Borland C++ Builder, Visual C++ 6.

### 1980s — Borland Turbo Pascal / DOS BASIC
- **Visual**: Classic Borland blue background (`#0000aa`), white/bright-yellow text, top menu bar `File Edit Run Compile Options Debug`. CRT scanline effect via CSS. Monospace only. Status bar at bottom: `F1-Help F2-Save F9-Compile`.
- **Language**: Turbo Pascal 7 or QuickBASIC
- **Challenge flavour**: Missing `END;` for a block, wrong `THEN`/`DO` placement, typo in a keyword (`WRTIE` instead of `WRITE`).
- **Reference UI**: Turbo Pascal 7.0, Borland IDE 1986–1994.

### 1970s — Mainframe Terminal / Keypunch Era
- **Visual**: Pure black bg, amber phosphor text (`#ffb000`), uppercase-only display, slow character-by-character "typing in" animation on load, blinking block cursor, subtle CRT scanline and vignette overlay. No mouse — keyboard only.
- **Language**: FORTRAN 77 (strict column formatting: cols 1–5 label, col 6 continuation, cols 7–72 code) or COBOL
- **Challenge flavour**: Code in wrong column, label missing, `GO TO` target typo, `CONTINUE` statement missing to close a `DO` loop.
- **Reference UI**: IBM 3270 terminal, TSO/ISPF panel editor aesthetic.

---

## Known Issues / TODOs
- [ ] `src/counter.ts` — Vite template leftover, unused, delete when tidying
- [ ] Movement speed is frame-rate dependent — multiply by `engine.getDeltaTime()` when needed
- [ ] City building silhouettes are all identical placeholder — differentiate per era when polishing
- [ ] No `vite.config.ts` — `npm run build` only bundles `index.html`; add multi-page rollup inputs before shipping
- [ ] Era branch implementations (see Branch Architecture above)
