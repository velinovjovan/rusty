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
- 8 box-buildings parented to a `TransformNode` rotated to face origin (`Math.atan2(-cx, -cz)`)
- Floating label at `y=11` (visible from afar)
- Entrance sign: two dark metal posts at `z=5` (local) + a 6×1.5 sign board at `y=4`, `z=5.15`
- Both signs share one `DynamicTexture` material (dark navy, blue accent bars, white bold text, `emissiveTexture` so always fully lit)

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
    hint: string;            // optional nudge the player can reveal if they're stuck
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

### 1990s — Real Projects of the Decade
- **Visual**: two distinct skins picked per challenge, because the real projects behind this pool were built in genuinely different environments. **Unix terminal** skin (four of the five challenges): black bg, green phosphor text (`#33ff33`, distinct from the 1970s' amber), light CRT scanline, a per-challenge boot banner that types in on load (e.g. `MINIX 1.5 -- 386 AT CLONE`, `SGI IRIX -- N64 DEVKIT TOOLCHAIN`), skippable with any key/click, status bar with `vi`/`cc`-flavoured hints. **Delphi/Windows 95** skin (the Pascal challenge): gray chrome (`#c0c0c0`), raised/inset 3D borders, blue title bar (`#000080`), MDI-style window, toolbar + component-palette strip, a status bar that tracks the real cursor Ln/Col in the editor, Windows-95-message-box-styled overlay.
- **Language**: the pool spans five real 1990s projects — C (Linux kernel 0.01's process scheduler, 1991), C (NCSA Mosaic's `<IMG SRC="...">` HTML parser, 1993), C (Super Mario 64's running-speed cap, 1996), C (early CPython's list-append reference counting), Object Pascal (WinRAR/RAR, Eugen Roshal, 1995 — the one challenge that gets the Delphi skin).
- **Challenge flavour**: each challenge is a single, self-contained bug inspired by a real story behind that software — a flipped comparison operator that starves the Linux scheduler's highest-priority job, an off-by-one pointer offset that eats the opening quote of a parsed URL, a missing negative-speed cap that is the real mechanism behind Mario 64's "Backward Long Jump" speedrun trick, a missing `Py_INCREF` that frees a list item while it's still referenced, and a missing `:=` assignment in Object Pascal.
- **Reference UI**: DEC/Minix-era Unix terminal session, SGI IRIX N64 devkit console, Borland Delphi 1.0 on Windows 95.
- **Pool & implementation**: `src/challenges/90s.ts` (5 challenges) and `src/era-90s.ts` (the dual-skin IDE itself, loaded by `90s/index.html`).

### 1980s — Real Projects of the Decade
- **Visual**: an edge-to-edge, full-screen DOS text-mode app, not a centered web "card" - the whole viewport is the classic Borland blue (`#0000aa`) with white/bright-yellow text, CRT scanline overlay, and a very slow, subtle brightness flicker (`@keyframes flicker`, ~6s period) for CRT realism. The editor window is framed with real CP437 box-drawing characters (`╔═[ TITLE ]══...══╗` / `╚═...═╝`, built from a long clipped `═` fill-span rather than CSS corners) with the per-challenge banner embedded directly in the top border, exactly like a real Turbo Pascal window title - plus double-line CSS borders (`border: 5px double`) on the sides. Top menu bar `File Edit Run Compile Options Debug` (mnemonic letters underlined). Status bar at bottom shows the F-keys as small reverse-video badges (black-on-white `F1`/`F2`/`F9` blocks) followed by their labels, e.g. `[F1]Help  [F2]Save  [F9]Compile`. On success/failure the **entire screen** flips to a solid reverse-video takeover (blue for success, red for failure) with its own box-drawing frame - no translucent modal backdrop, since real DOS text mode has no alpha blending. A **per-challenge banner + boot prompt** (e.g. `MS-DOS 2.0 -- MICROSOFT C 3.0` then `C:\>CL HELLO.C`, or `4.2BSD -- ARPANET GATEWAY` then `%cc -o checksum checksum.c`) types in on load and is skippable with any key/click, in the same spirit as the 1970s/1990s banners - each uses the real prompt character of that platform (`C:\>`, `C:\TP>`, `$` for cfront on Unix, `.` for Elektronika 60's RT-11, `%` for 4.2BSD csh). The task briefing itself is shown as a comment written in the challenge's own language (`{ ... }` for Pascal, `/* ... */` for C), so it reads like a note left in the source file rather than a game-UI label.
- **Language**: the pool spans five real 1980s projects rather than a single language — C (Windows 1.0's Win16 message loop), Pascal (Turbo Pascal), "C with Classes" (Stroustrup's pre-C++ dialect, compiled via cfront), Pascal (the original Tetris, written by Alexey Pajitnov on an Elektronika 60), C (ARPANET-era Internet checksum code, from around the January 1983 NCP→TCP/IP "flag day").
- **Challenge flavour**: each challenge is a single, self-contained, historically real bug — a missing `DispatchMessage` call in Windows 1.0's message loop (clicks and keys never reach the window procedure), a stray `=` where Turbo Pascal needs `:=`, a "C with Classes" `Stack` constructor that never initializes `top`, an off-by-one `>` vs `>=` wall-collision check in the original Tetris, and a checksum routine that forgets to fold the carry bits back in (RFC 1071).
- **Reference UI**: Turbo Pascal 3.0 IDE, early Microsoft C / Windows 1.0 SDK, cfront command-line compiler, DOS/Unix terminal sessions.
- **Pool & implementation**: `src/challenges/80s.ts` (5 challenges, see `src/challenges/types.ts` for the shared `Challenge` shape) and `src/era-80s.ts` (the IDE itself, loaded by `80s/index.html`).

### 1970s — Mainframe Terminal / Keypunch Era
- **Visual**: Pure black bg, amber phosphor text (`#ffb000`), CRT scanline + vignette overlay, blinking timer/cursor. Boot sequence types in character-by-character on load (skippable with any key or click) and shows a **per-challenge system banner** (e.g. `UNIX V6 -- TTY33`, `TSO/ISPF LOGON APPLID(TSO)`, `ATARI VCS DEVELOPMENT TERMINAL`) evoking the real machine behind that exercise. UI chrome (banner, status bar, timer, overlay text) is uppercase-only; the code itself keeps its real-world case, since several pool languages are case-sensitive. Primary interaction is the keyboard (`Ctrl+Enter` to run), with an `EXECUTE` button for usability.
- **Language**: the pool spans five real 1970s systems rather than a single language — PDP-11 MACRO-11 assembler (Unix V1 directory lookup), C (Apollo 11 Executive/alarm-1202 simulation), 6502 assembler (Atari 2600 sprite positioning), FORTRAN 77 (strict column formatting: cols 1–5 label, col 6 continuation, cols 7–72 code), COBOL (fixed format, col 7 indicator, Area A/Area B). FORTRAN and COBOL show a tens-column ruler above the editor.
- **Challenge flavour**: each challenge is a single, self-contained bug (not a multi-TODO exercise) — a missing decimal point that makes MACRO-11 read a literal as octal (wrong record stride), a missing `!critical` guard that lets a core-set restart wipe an important job, a missing `SEC` before a 6502 subtract-loop (every sprite off by one pixel), an implicit-typing trap (`MEAN` silently becomes `INTEGER`), and swapped Y2K windowing constants (`1900`/`2000`).
- **Reference UI**: IBM 3270 terminal / TSO-ISPF panel editor, DEC PDP-11 teletype session, Atari VCS cross-assembler terminal.
- **Pool & implementation**: `src/challenges/70s.ts` (5 challenges, see `src/challenges/types.ts` for the shared `Challenge` shape) and `src/era-70s.ts` (the IDE itself, loaded by `70s/index.html`).

---

## Known Issues / TODOs
- [ ] `src/counter.ts` — Vite template leftover, unused, delete when tidying
- [ ] Movement speed is frame-rate dependent — multiply by `engine.getDeltaTime()` when needed
- [ ] City building silhouettes are all identical placeholder — differentiate per era when polishing
- [ ] No `vite.config.ts` — `npm run build` only bundles `index.html`; add multi-page rollup inputs before shipping
- [ ] Era branch implementations (see Branch Architecture above)
