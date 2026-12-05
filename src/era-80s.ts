import type { Challenge } from "./challenges/types.ts";
import { CHALLENGES_80S } from "./challenges/80s.ts";

// 1980s era IDE: classic Borland blue-screen look (Turbo Pascal 3.0 era).
// Built edge-to-edge like a real full-screen DOS text-mode app, not a
// centered "card": the editor window is framed with actual Unicode
// box-drawing characters (CP437 single/double-line art, same glyphs a real
// DOS text-mode screen would show), and a runtime error/success takes over
// the WHOLE screen in solid reverse color - no translucent modal backdrop,
// because DOS text mode has no alpha blending. Each challenge still gets its
// own boot banner + DOS/Unix prompt line, in the same spirit as the
// 1970s/1990s per-challenge banners.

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

interface ChallengeEnv {
    banner: string;  // per CLAUDE.md's documented 1980s banner text
    prompt: string;  // the real shell/monitor prompt of that machine
    cmd: string;     // the command that "builds" this exercise
}

const ENV_BY_ID: Record<string, ChallengeEnv> = {
    "80s-windows1-msgloop": { banner: "MS-DOS 2.0 -- MICROSOFT C 3.0", prompt: "C:\\>", cmd: "CL HELLO.C" },
    "80s-turbopascal-average": { banner: "TURBO PASCAL 3.0 IDE", prompt: "C:\\TP>", cmd: "TURBO AVERAGE.PAS" },
    "80s-cwithclasses-stack": { banner: `CFRONT -- "C WITH CLASSES"`, prompt: "$", cmd: "CC STACK.C" },
    "80s-tetris-collision": { banner: "ELEKTRONIKA 60 -- TURBO PASCAL", prompt: ".", cmd: "RUN TETRIS.PAS" },
    "80s-arpanet-checksum": { banner: "4.2BSD -- ARPANET GATEWAY", prompt: "%", cmd: "cc -o checksum checksum.c" },
};

// Shows the task briefing as a comment in the challenge's own language, so
// it reads like a note left in the source file rather than a game-UI label.
function wrapBriefing(text: string, language: string): string {
    return language === "pascal" ? `{ ${text} }` : `/* ${text} */`;
}

function pickChallenge(): Challenge {
    const i = Math.floor(Math.random() * CHALLENGES_80S.length);
    return CHALLENGES_80S[i];
}

const challenge = pickChallenge();
const env = ENV_BY_ID[challenge.id] ?? { banner: "MS-DOS 2.0", prompt: "C:\\>", cmd: "RUN" };

document.title = `80s :: ${challenge.id}`;

// A CP437 box-drawing top/bottom border row, like a real Turbo Pascal window
// frame: "╔═[ TITLE ]══...══╗". The fill strip is a long static run of "═"
// clipped by overflow - cheaper and more reliable than measuring pixel width.
function frameRow(corner: "top" | "bottom", title?: string): string {
    const FILL = "═".repeat(400);
    if (corner === "top") {
        const left = title ? `╔═[ ${title} ]` : "╔";
        return `<div class="frame-row"><span>${left}</span><span class="fill">${FILL}</span><span>═╗</span></div>`;
    }
    return `<div class="frame-row"><span>╚</span><span class="fill">${FILL}</span><span>═╝</span></div>`;
}

// ---------- styles ----------
const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; min-height: 100vh; background: #000; color: #fff; }
  body {
    position: relative;
    overflow-x: hidden;
    font-family: "Lucida Console", "Courier New", Consolas, monospace;
    display: flex; flex-direction: column; min-height: 100vh;
  }
  body::before {
    content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 5;
    background: repeating-linear-gradient(to bottom,
      rgba(0,0,0,0) 0px, rgba(0,0,0,0) 1px, rgba(0,0,0,0.2) 2px, rgba(0,0,0,0.2) 3px);
  }
  #menubar {
    background: #aaaaaa; color: #000; font-weight: bold;
    display: flex; gap: 22px; padding: 3px 12px; font-size: 0.9rem;
  }
  #menubar u { text-decoration: underline; }
  #screen {
    flex: 1; background: #0000aa; padding: 8px 8px 50px;
    display: flex; flex-direction: column;
    animation: flicker 6s infinite;
  }
  @keyframes flicker { 0%, 100% { filter: brightness(1); } 48% { filter: brightness(1); } 50% { filter: brightness(0.96); } 52% { filter: brightness(1); } }
  #boot { white-space: pre-wrap; margin: 0 0 10px; opacity: 0.95; }
  #challenge { display: none; flex-direction: column; flex: 1; min-height: 0; }
  .frame-row {
    display: flex; white-space: nowrap; overflow: hidden; line-height: 1;
    font-weight: bold;
  }
  .frame-row .fill { flex: 1 1 auto; overflow: hidden; }
  #win-body {
    border-left: 5px double #fff; border-right: 5px double #fff;
    flex: 1; display: flex; flex-direction: column; min-height: 0;
  }
  #briefing { padding: 8px 12px 4px; color: #ffff55; line-height: 1.5; white-space: pre-wrap; }
  #meta { display: flex; justify-content: space-between; padding: 0 12px 6px; font-size: 0.85rem; }
  #timer.low { color: #ff5555; animation: blink 0.5s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0.2; } }
  #editor {
    flex: 1; width: calc(100% - 24px); margin: 0 12px 10px; min-height: 220px; resize: none;
    background: #0000aa; color: #fff; border: none; caret-color: #fff;
    font-family: inherit; font-size: 1rem; line-height: 1.4; white-space: pre;
    padding: 4px 0; outline: none;
  }
  #actions { display: flex; gap: 12px; align-items: center; padding: 0 12px 10px; }
  button {
    font-family: inherit; font-weight: bold; background: #aaaaaa; color: #000;
    border: 2px solid #fff; border-right-color: #000; border-bottom-color: #000;
    padding: 6px 16px; cursor: pointer; letter-spacing: 0.04em;
  }
  button:active { border-color: #000 #fff #fff #000; }
  #hint { opacity: 0.85; font-size: 0.85rem; }
  #statusbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 7;
    background: #aaaaaa; color: #000; font-weight: bold; font-size: 0.85rem;
    padding: 6px clamp(10px, 3vw, 40px);
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
  }
  .fkey { background: #000; color: #fff; padding: 0 4px; margin-right: 3px; }
  #overlay {
    display: none; position: fixed; inset: 0; z-index: 10;
    background: #0000aa; color: #fff;
    flex-direction: column; padding: 8px 8px 24px;
  }
  #overlay.fail { background: #aa0000; }
  #overlay-body {
    border-left: 5px double #fff; border-right: 5px double #fff;
    flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center;
    gap: 16px; text-align: center; padding: 24px;
  }
  #overlay-title { font-size: 1.4rem; font-weight: bold; letter-spacing: 0.05em; }
  #overlay-sub { max-width: 640px; line-height: 1.5; }
  .overlay-actions { display: flex; gap: 12px; }
  a.back {
    color: #000; text-decoration: none; background: #aaaaaa; font-weight: bold;
    border: 2px solid #fff; border-right-color: #000; border-bottom-color: #000;
    padding: 6px 16px;
  }
`;
document.head.appendChild(style);

// ---------- markup ----------
document.body.innerHTML = `
  <div id="menubar">
    <span><u>F</u>ile</span><span><u>E</u>dit</span><span><u>R</u>un</span>
    <span><u>C</u>ompile</span><span><u>O</u>ptions</span><span><u>D</u>ebug</span>
  </div>
  <div id="screen">
    <pre id="boot"></pre>
    <div id="challenge">
      ${frameRow("top", env.banner)}
      <div id="win-body">
        <div id="briefing">${wrapBriefing(challenge.description, challenge.language)}</div>
        <div id="meta">
          <span>LANG: ${challenge.language}</span>
          <span id="timer">TIME: 00:00</span>
        </div>
        <textarea id="editor" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
        <div id="actions">
          <button id="submit-btn">F9-Compile</button>
          <span id="hint">(Ctrl+Enter)</span>
        </div>
      </div>
      ${frameRow("bottom")}
    </div>
  </div>
  <div id="statusbar">
    <span><span class="fkey">F1</span>Help  <span class="fkey">F2</span>Save  <span class="fkey">F9</span>Compile</span>
    <span>80s :: ${challenge.id}</span>
  </div>
  <div id="overlay">
    ${frameRow("top", "")}
    <div id="overlay-body">
      <div id="overlay-title"></div>
      <div id="overlay-sub"></div>
      <div class="overlay-actions">
        <button id="retry-btn">Try Again</button>
        <a class="back" href="../">Back to Map</a>
      </div>
    </div>
    ${frameRow("bottom")}
  </div>
`;

const bootEl = document.getElementById("boot")!;
const challengeEl = document.getElementById("challenge")!;
const editor = document.getElementById("editor") as HTMLTextAreaElement;
const timerEl = document.getElementById("timer")!;
const submitBtn = document.getElementById("submit-btn") as HTMLButtonElement;
const retryBtn = document.getElementById("retry-btn") as HTMLButtonElement;
const overlay = document.getElementById("overlay")!;
const overlayTitle = document.getElementById("overlay-title")!;
const overlaySub = document.getElementById("overlay-sub")!;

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
            finish(false, "Runtime Error 201", "Time's up - the program was not finished in time.");
        }
    }, 1000);
}

function finish(success: boolean, title: string, sub: string): void {
    if (finished) return;
    finished = true;
    window.clearInterval(timerHandle);
    overlayTitle.textContent = title;
    overlaySub.textContent = sub;
    overlay.classList.toggle("fail", !success);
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
        finish(true, "Compiled OK", `No errors, no warnings. Time remaining: ${formatTime(Math.max(timeLeft, 0))}`);
    } else {
        finish(false, "Compilation Error", "Output doesn't match what's expected. Try again.");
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
        editor.value = editor.value.slice(0, start) + "  " + editor.value.slice(end);
        editor.selectionStart = start + 2;
        editor.selectionEnd = start + 2;
    }
});

// ---------- boot typewriter: a DOS/Unix prompt "running" the real toolchain ----------
let aborted = false;
let bootDone = false;
const bootLines = [env.banner, `${env.prompt} ${env.cmd}`];

async function typeLines(lines: string[], el: HTMLElement): Promise<void> {
    for (const line of lines) {
        for (const ch of line) {
            if (aborted) return;
            el.textContent += ch;
            await new Promise((r) => setTimeout(r, 10));
        }
        if (aborted) return;
        el.textContent += "\n";
        await new Promise((r) => setTimeout(r, 110));
    }
}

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
    bootEl.textContent = bootLines.join("\n") + "\n";
    revealChallenge();
}

window.addEventListener("keydown", skipBoot, { once: true });
window.addEventListener("pointerdown", skipBoot, { once: true });

typeLines(bootLines, bootEl).then(revealChallenge);
