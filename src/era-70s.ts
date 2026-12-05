import type { Challenge } from "./challenges/types.ts";
import { CHALLENGES_70S } from "./challenges/70s.ts";

// 1970s era IDE: pure-black amber-phosphor terminal (IBM 3270 / TSO-ISPF /
// teletype aesthetic per CLAUDE.md). One challenge is picked at random from
// the pool; the player edits in place and submits before the clock runs out.

const CASE_INSENSITIVE_LANGS = new Set(["fortran", "basic", "cobol"]);

function normalize(code: string, language: string): string {
    const lines = code
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => line.replace(/[ \t]+$/, ""));
    while (lines.length > 0 && lines[lines.length - 1] === "") {
        lines.pop();
    }
    const joined = lines.join("\n");
    return CASE_INSENSITIVE_LANGS.has(language.toLowerCase()) ? joined.toLowerCase() : joined;
}

// Flavour text per language: the boot banner each challenge "logs into",
// so the chrome nods at the real historical system behind the exercise.
const SYSTEM_BANNERS: Record<string, string[]> = {
    "macro-11-asm": [
        "DEC PDP-11/40 TIMESHARING SYSTEM",
        "UNIX V6 -- TTY33 (110 BAUD)",
        "",
        "login: STUDENT",
        "password:",
        "",
        "$ ed dirluk.s",
    ],
    c: [
        "MIT INSTRUMENTATION LABORATORY",
        "APOLLO GUIDANCE COMPUTER -- GROUND SIMULATOR",
        "LOADING EXECUTIVE ... OK",
        "",
        "$ vi apollo1202.c",
    ],
    "6502-asm": [
        "ATARI VCS DEVELOPMENT TERMINAL",
        "CROSS-ASSEMBLER: DASM 6502 (HOST: PDP-11/70)",
        "",
        "$ ed posobject.asm",
    ],
    fortran: [
        "IBM SYSTEM/370 -- OS/MVT BATCH MONITOR",
        "//TEMPER   JOB  (COMPILE,GO),'WEATHER STATION'",
        "//STEP1    EXEC FORTGCLG",
        "READY",
    ],
    cobol: [
        "IBM 3270 DISPLAY STATION",
        "TSO/ISPF -- LOGON APPLID(TSO) ACCT(1975)",
        "PANEL: EDIT AGECALC.COB",
    ],
};

function pickChallenge(): Challenge {
    const i = Math.floor(Math.random() * CHALLENGES_70S.length);
    return CHALLENGES_70S[i];
}

const challenge = pickChallenge();
const banner = SYSTEM_BANNERS[challenge.language] ?? ["SYSTEM READY"];

document.title = `70s :: ${challenge.id}`;

// ---------- styles ----------
const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; min-height: 100vh;
    background: #000;
    color: #ffb000;
  }
  body {
    position: relative;
    overflow-x: hidden;
    font-family: "Courier New", Consolas, monospace;
    padding: 24px clamp(16px, 4vw, 64px) 90px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  body::before {
    content: "";
    position: fixed; inset: 0; pointer-events: none; z-index: 5;
    background: repeating-linear-gradient(
      to bottom,
      rgba(0,0,0,0) 0px, rgba(0,0,0,0) 1px,
      rgba(0,0,0,0.25) 2px, rgba(0,0,0,0.25) 3px
    );
  }
  body::after {
    content: "";
    position: fixed; inset: 0; pointer-events: none; z-index: 6;
    box-shadow: inset 0 0 160px 40px rgba(0,0,0,0.85);
  }
  #boot {
    white-space: pre-wrap;
    margin: 0;
    text-transform: uppercase;
    opacity: 0.9;
  }
  #challenge { display: none; flex-direction: column; gap: 10px; }
  #briefing {
    border: 1px solid rgba(255,176,0,0.4);
    padding: 10px 14px;
    line-height: 1.5;
  }
  #briefing b { text-transform: uppercase; }
  #meta {
    display: flex; flex-wrap: wrap; gap: 8px 24px;
    text-transform: uppercase; font-size: 0.9rem; opacity: 0.85;
  }
  #timer { font-weight: bold; }
  #timer.low { animation: blink 0.5s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0.15; } }
  #ruler { white-space: pre; opacity: 0.5; font-size: 0.85rem; }
  #editor {
    width: 100%;
    min-height: 320px;
    resize: vertical;
    background: rgba(255,176,0,0.03);
    border: 1px solid rgba(255,176,0,0.5);
    color: #ffd166;
    caret-color: #ffb000;
    font-family: inherit;
    font-size: 1rem;
    line-height: 1.4;
    white-space: pre;
    padding: 10px 12px;
    outline: none;
  }
  #editor:focus { border-color: #ffb000; background: rgba(255,176,0,0.06); }
  #actions { display: flex; gap: 12px; align-items: center; }
  button {
    font-family: inherit;
    background: rgba(255,176,0,0.12);
    border: 1px solid #ffb000;
    color: #ffb000;
    text-transform: uppercase;
    padding: 8px 18px;
    cursor: pointer;
    letter-spacing: 0.05em;
  }
  button:hover { background: rgba(255,176,0,0.25); }
  #hint { opacity: 0.6; font-size: 0.85rem; }
  #statusbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 7;
    background: #1a0f00;
    border-top: 1px solid rgba(255,176,0,0.4);
    color: #ffb000;
    font-size: 0.85rem;
    padding: 8px clamp(16px, 4vw, 64px);
    text-transform: uppercase;
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
  }
  #overlay {
    display: none;
    position: fixed; inset: 0; z-index: 10;
    background: rgba(0,0,0,0.92);
    align-items: center; justify-content: center;
    text-align: center;
  }
  #overlay-box {
    border: 1px solid #ffb000;
    padding: 32px 40px;
    display: flex; flex-direction: column; gap: 16px; align-items: center;
    max-width: 90vw;
  }
  #overlay-title { font-size: 1.8rem; font-weight: bold; text-transform: uppercase; }
  #overlay-title.fail-title { color: #ff5555; }
  #overlay-sub { opacity: 0.85; }
  .overlay-actions { display: flex; gap: 14px; }
  a.back {
    color: #ffb000; text-decoration: none; border: 1px solid #ffb000;
    padding: 8px 18px; text-transform: uppercase;
  }
  a.back:hover { background: rgba(255,176,0,0.2); }
`;
document.head.appendChild(style);

// ---------- markup ----------
document.body.innerHTML = `
  <pre id="boot"></pre>
  <div id="challenge">
    <div id="briefing"><b>&gt; TASK:</b> ${challenge.description}</div>
    <div id="meta">
      <span>LANG: ${challenge.language}</span>
      <span id="timer">TIME: 00:00</span>
    </div>
    <pre id="ruler"></pre>
    <textarea id="editor" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <div id="actions">
      <button id="submit-btn">EXECUTE</button>
      <span id="hint">(CTRL+ENTER)</span>
    </div>
  </div>
  <div id="statusbar">
    <span>70S :: ${challenge.id}</span>
    <span>PF3=EXIT&nbsp;&nbsp;CTRL+ENTER=RUN</span>
  </div>
  <div id="overlay">
    <div id="overlay-box">
      <div id="overlay-title"></div>
      <div id="overlay-sub"></div>
      <div class="overlay-actions">
        <button id="retry-btn">TRY AGAIN</button>
        <a class="back" href="../">BACK TO MAP</a>
      </div>
    </div>
  </div>
`;

const bootEl = document.getElementById("boot")!;
const challengeEl = document.getElementById("challenge")!;
const editor = document.getElementById("editor") as HTMLTextAreaElement;
const timerEl = document.getElementById("timer")!;
const rulerEl = document.getElementById("ruler")!;
const submitBtn = document.getElementById("submit-btn") as HTMLButtonElement;
const retryBtn = document.getElementById("retry-btn") as HTMLButtonElement;
const overlay = document.getElementById("overlay")!;
const overlayTitle = document.getElementById("overlay-title")!;
const overlaySub = document.getElementById("overlay-sub")!;

// Fixed-column languages (FORTRAN / COBOL) get a tens-column ruler, like the
// coding-sheet guides people used next to the keypunch or 3270 screen.
function buildRuler(): string {
    let s = "";
    for (let i = 1; i <= 72; i++) {
        s += i % 10 === 0 ? String((i / 10) % 10) : ".";
    }
    return s;
}
if (challenge.language === "fortran" || challenge.language === "cobol") {
    rulerEl.textContent = buildRuler();
}

let timeLeft = challenge.timeLimit;
let timerHandle: number | undefined;
let finished = false;

function formatTime(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function startTimer(): void {
    timeLeft = challenge.timeLimit;
    timerEl.textContent = `TIME: ${formatTime(timeLeft)}`;
    timerEl.classList.remove("low");
    window.clearInterval(timerHandle);
    timerHandle = window.setInterval(() => {
        timeLeft -= 1;
        timerEl.textContent = `TIME: ${formatTime(Math.max(timeLeft, 0))}`;
        if (timeLeft <= 10) timerEl.classList.add("low");
        if (timeLeft <= 0) {
            window.clearInterval(timerHandle);
            finish(false, "*** TIME EXPIRED ***", "PROGRAM WAS NOT FINISHED IN TIME.");
        }
    }, 1000);
}

function finish(success: boolean, title: string, sub: string): void {
    if (finished) return;
    finished = true;
    window.clearInterval(timerHandle);
    overlayTitle.textContent = title;
    overlayTitle.classList.toggle("fail-title", !success);
    overlaySub.textContent = sub;
    overlay.style.display = "flex";
}

function resetChallenge(): void {
    finished = false;
    editor.value = challenge.brokenCode;
    overlay.style.display = "none";
    startTimer();
    editor.focus();
}

function submit(): void {
    if (finished) return;
    const ok = normalize(editor.value, challenge.language) === normalize(challenge.solution, challenge.language);
    if (ok) {
        finish(true, "*** PROGRAM FIXED ***", `PROGRAM RUNS CORRECTLY. TIME REMAINING: ${formatTime(Math.max(timeLeft, 0))}`);
    } else {
        finish(false, "*** ERROR IN PROGRAM ***", "OUTPUT DOES NOT MATCH EXPECTED. TRY AGAIN.");
    }
}

submitBtn.addEventListener("click", submit);
retryBtn.addEventListener("click", resetChallenge);
editor.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submit();
    }
    if (e.key === "Tab") {
        e.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.value = editor.value.slice(0, start) + "    " + editor.value.slice(end);
        editor.selectionStart = start + 4;
        editor.selectionEnd = start + 4;
    }
});

// ---------- boot typewriter ----------
let aborted = false;
async function typeLines(lines: string[], el: HTMLElement): Promise<void> {
    for (const line of lines) {
        for (const ch of line) {
            if (aborted) return;
            el.textContent += ch;
            await new Promise((r) => setTimeout(r, 8));
        }
        if (aborted) return;
        el.textContent += "\n";
        await new Promise((r) => setTimeout(r, 90));
    }
}

let bootDone = false;
function revealChallenge(): void {
    if (bootDone) return;
    bootDone = true;
    challengeEl.style.display = "flex";
    editor.value = challenge.brokenCode;
    startTimer();
}

function skipBoot(): void {
    if (bootDone) return;
    aborted = true;
    bootEl.textContent = banner.join("\n") + "\n";
    revealChallenge();
}

window.addEventListener("keydown", skipBoot, { once: true });
window.addEventListener("pointerdown", skipBoot, { once: true });

typeLines(banner, bootEl).then(revealChallenge);
