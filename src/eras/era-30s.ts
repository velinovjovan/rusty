import "../style.css";
import { CHALLENGES } from "../challenges/era-30s.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 2030;

// 2030s AI Studio Palette (for main wheel 2030s slice):
// Cyber Cyan: #00d4ff | AI Mint: #5ae6a8 | Studio Slate: #1e1f22
export const ERA_2030_PALETTE = {
    primary: 0x00d4ff,
    secondary: 0x5ae6a8,
    surface: 0x1e1f22,
};

const STREAK_KEY = "rusty-streak";
const challenge = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)]!;
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "2030s — IDEs of Eras";

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  :root { --cyan:#00d4ff; --accent:#5ae6a8; --muted:#9da0a8; --panel:#2b2d30; --bg:#1e1f22; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: var(--bg);
    color: #dfe1e5;
    font: 13px/1.45 "Inter", ui-sans-serif, system-ui, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }
  body::after {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    background: repeating-linear-gradient(transparent 0 3px, rgba(0, 212, 255, 0.025) 4px);
  }
  .shell { display: flex; flex-direction: column; min-height: 100dvh; }
  .topbar {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 4px 14px;
    border-bottom: 1px solid #3c3f41;
    background: var(--panel);
    position: relative;
    z-index: 2;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #eafaff;
    font-size: 12px;
    font-weight: 650;
  }
  .brand-mark {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border: 1px solid #12667d;
    border-radius: 8px;
    color: var(--cyan);
    box-shadow: 0 0 14px rgba(0, 212, 255, 0.18);
    font: 700 10px ui-monospace, monospace;
    flex-shrink: 0;
  }
  .nav {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-left: 20px;
    color: #c4c6cc;
    font-size: 12px;
  }
  .spacer { flex: 1; }
  .topbar a {
    display: inline-flex;
    align-items: center;
    min-height: 30px;
    color: #7ee8ff;
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    padding: 4px 8px;
    border: 1px solid transparent;
    border-radius: 5px;
  }
  .topbar a:hover { border-color: #1a7a90; color: #fff; background: rgba(0, 212, 255, 0.08); }
  .workspace {
    display: flex;
    flex: 1;
    min-height: 0;
    position: relative;
    z-index: 2;
  }
  .sidebar {
    width: 260px;
    min-width: 260px;
    overflow-y: auto;
    padding: 16px 14px;
    border-right: 1px solid #3c3f41;
    background: var(--panel);
  }
  .s-eyebrow {
    margin: 0 0 8px;
    color: var(--cyan);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.15em;
    text-transform: uppercase;
  }
  .s-title {
    margin: 0 0 14px;
    color: #eafaff;
    font-size: 17px;
    font-weight: 600;
  }
  .challenge-card {
    padding: 12px 14px;
    border: 1px solid #2a4a56;
    border-left: 3px solid var(--cyan);
    border-radius: 5px;
    background: rgba(0, 212, 255, 0.04);
  }
  .c-label {
    margin: 0 0 7px;
    color: #55c8d8;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
  }
  .c-desc {
    margin: 0;
    color: #d3eef4;
    font-size: 13px;
    line-height: 1.6;
  }
  .s-meta {
    display: grid;
    gap: 6px;
    margin-top: 14px;
    padding: 12px 0;
    border-top: 1px solid #2a4a56;
  }
  .s-meta span {
    color: #557a85;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.12em;
  }
  .s-meta strong { color: #c9e8ef; font-size: 12px; font-weight: 500; }
  .ai-section {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid #2a4a56;
  }
  .ai-heading {
    display: flex;
    align-items: center;
    gap: 7px;
    color: #8cecff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    margin-bottom: 10px;
  }
  .ai-spark { color: var(--cyan); font-size: 16px; }
  .ai-status {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--muted);
    font-size: 10px;
    margin-bottom: 10px;
  }
  .ai-status::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #5ae6a8;
    box-shadow: 0 0 7px #5ae6a8;
    flex-shrink: 0;
  }
  .hint-card {
    padding: 10px 12px;
    border: 1px solid rgba(0, 212, 255, 0.24);
    border-radius: 5px;
    background: rgba(0, 0, 0, 0.42);
    color: #9dc2cf;
    font-size: 12px;
    line-height: 1.55;
    margin-bottom: 10px;
  }
  .hint-label {
    display: block;
    margin-bottom: 5px;
    color: #547b89;
    font: 9px ui-monospace, monospace;
    letter-spacing: 0.15em;
  }
  .ai-solve-btn {
    display: flex;
    width: 100%;
    min-height: 42px;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border: 1px solid #1a7a90;
    border-radius: 6px;
    background: rgba(0, 212, 255, 0.09);
    color: #68d8f0;
    cursor: pointer;
    font: 600 12px "Inter", system-ui, sans-serif;
  }
  .ai-solve-btn:hover:not(:disabled) {
    border-color: var(--cyan);
    background: rgba(0, 212, 255, 0.16);
    color: #eafaff;
  }
  .ai-solve-btn:disabled { opacity: 0.45; cursor: default; }
  .mobile-ai-bar { display: none; }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 16px 20px 0;
    position: relative;
    z-index: 2;
  }
  .ed-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 42px;
    padding: 0 12px;
    border: 1px solid #1e3d4d;
    border-radius: 8px 8px 0 0;
    background: rgba(0, 0, 0, 0.52);
  }
  .file-tab {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #d9e8ef;
    font: 12px ui-monospace, Consolas, monospace;
    border-bottom: 2px solid var(--cyan);
    height: 42px;
  }
  .streak-badge {
    padding: 3px 10px;
    border: 1px solid #1a7a90;
    border-radius: 5px;
    background: rgba(0, 0, 0, 0.5);
    color: var(--cyan);
    font: bold 11px ui-monospace, monospace;
  }
  .streak-badge.hot { color: #ffd700; border-color: #5ae6a8; }
  pre.code {
    margin: 0;
    padding: 13px 15px;
    border: 1px solid #1e3d4d;
    border-top: 0;
    background: rgba(0, 0, 0, 0.62);
    color: #c9e6ef;
    font: 13px/1.65 ui-monospace, SFMono-Regular, Consolas, monospace;
    white-space: pre;
    overflow-x: auto;
    tab-size: 4;
  }
  .mcq-panel {
    padding: 14px 2px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .question {
    margin: 0;
    color: var(--cyan);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.45;
  }
  .timer-wrap { display: flex; align-items: center; gap: 10px; }
  .live-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #ff2222;
    box-shadow: 0 0 8px #ff0000;
    animation: blink-fast 280ms steps(1) infinite;
    flex-shrink: 0;
  }
  .live-dot.stopped { animation: none; background: #444; box-shadow: none; }
  @keyframes blink-fast { 50% { opacity: 0.2; } }
  .timer-bar-wrap {
    flex: 1;
    height: 6px;
    background: rgba(0, 212, 255, 0.12);
    border-radius: 3px;
    overflow: hidden;
  }
  .timer-bar {
    height: 100%;
    width: 100%;
    border-radius: 3px;
    background: #22cc22;
    transition: width 1s linear, background-color 0.25s ease;
  }
  .timer-count {
    font-size: 18px;
    font-weight: 700;
    min-width: 24px;
    text-align: right;
    color: var(--cyan);
  }
  .choices {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }
  .choice-btn {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 9px 12px;
    border: 1px solid #1e3d4d;
    border-radius: 7px;
    background: rgba(0, 0, 0, 0.45);
    color: #9cd4e4;
    font: 12px/1.3 ui-monospace, Consolas, monospace;
    text-align: left;
    cursor: pointer;
  }
  .choice-btn:hover:not(:disabled) {
    border-color: var(--cyan);
    background: rgba(0, 212, 255, 0.1);
    color: #e4f8ff;
  }
  .choice-btn:active:not(:disabled) { transform: translateY(1px); }
  .choice-btn:disabled { cursor: default; }
  .choice-key {
    display: grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    padding: 0 6px;
    flex-shrink: 0;
    border: 1px solid #1e3d4d;
    border-radius: 5px;
    background: rgba(0, 0, 0, 0.55);
    color: var(--cyan);
    font-weight: bold;
    font-size: 11px;
  }
  .choice-btn.correct-choice {
    background: rgba(0, 100, 70, 0.35);
    border-color: #4de8a0;
    color: #7fffd4;
  }
  .choice-btn.wrong-choice {
    background: rgba(100, 0, 0, 0.35);
    border-color: #ff4a6a;
    color: #ff9aaa;
  }
  .statusbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 4px 14px;
    min-height: 28px;
    border-top: 1px solid #3c3f41;
    background: var(--panel);
    color: #557a85;
    font: 10px ui-monospace, monospace;
    margin-top: auto;
  }
  #overlay {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(1, 5, 9, 0.9);
    backdrop-filter: blur(8px);
  }
  #overlay[hidden] { display: none; }
  .ov-box {
    max-width: 440px;
    width: 100%;
    padding: 20px 22px;
    border: 1px solid #17627a;
    border-radius: 12px;
    background: rgba(8, 19, 28, 0.98);
    box-shadow: 0 0 48px rgba(0, 212, 255, 0.16);
  }
  .ov-eyebrow {
    margin: 0 0 6px;
    color: var(--cyan);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
  }
  .ov-title {
    margin: 0 0 8px;
    font-size: 20px;
    color: var(--cyan);
    letter-spacing: -0.02em;
  }
  .ov-title.fail { color: #ff6b7a; }
  .ov-msg {
    margin: 0 0 18px;
    color: #9bb3bd;
    font-size: 13px;
    line-height: 1.6;
    white-space: pre-wrap;
  }
  .ov-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 42px;
    width: 100%;
    padding: 8px 16px;
    border: 1px solid #1a7a90;
    border-radius: 7px;
    background: rgba(0, 212, 255, 0.1);
    color: #68d8f0;
    font: 600 13px "Inter", system-ui, sans-serif;
    text-decoration: none;
    cursor: pointer;
  }
  .ov-btn:hover { border-color: var(--cyan); background: rgba(0, 212, 255, 0.18); color: #fff; }

  @media (max-width: 768px) {
    .sidebar, .nav { display: none; }
    .main { padding: 10px 12px 0; }
    pre.code {
      font-size: 12px;
      line-height: 1.5;
      padding: 10px 12px;
    }
    .mcq-panel {
      padding: 10px 0 14px;
      gap: 10px;
    }
    .choices {
      grid-template-columns: 1fr;
      gap: 7px;
    }
    .mobile-ai-bar {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      border: 1px solid rgba(0, 212, 255, 0.25);
      border-radius: 7px;
      background: rgba(0, 212, 255, 0.04);
    }
    .mobile-ai-bar .hint-card {
      margin-bottom: 0;
      font-size: 11px;
    }
  }
`;
document.head.appendChild(style);

const keys = ["A", "B", "C", "D"];

document.body.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="brand"><span class="brand-mark" aria-hidden="true">AI</span>JetBrains AI Studio</div>
      <nav class="nav" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Code</span><span>Run</span></nav>
      <div class="spacer"></div>
      <a href="../..">← Back to map</a>
    </header>
    <div class="workspace">
      <aside class="sidebar" aria-label="AI panel">
        <p class="s-eyebrow">2030s · AI-assisted</p>
        <h1 class="s-title">Trust, but verify.</h1>
        <div class="challenge-card">
          <p class="c-label">CHALLENGE</p>
          <p class="c-desc">${escHtml(challenge.question)}</p>
        </div>
        <div class="s-meta">
          <span>LANGUAGE</span><strong>${challenge.language}</strong>
          <span>ID</span><strong>${challenge.id}</strong>
        </div>
        <div class="ai-section">
          <div class="ai-heading"><span class="ai-spark">✳</span> AI Assistant</div>
          <div class="ai-status">Model online · local inference</div>
          <div class="hint-card">
            <span class="hint-label">MODEL HINT</span>
            ${escHtml(challenge.aiHint)}
          </div>
          <button class="ai-solve-btn ai-solve-trigger" type="button">✦ Let AI answer for me</button>
        </div>
      </aside>
      <main class="main">
        <div class="ed-header">
          <div class="file-tab"><span>Py</span><span>${challenge.id}.py4</span></div>
          <span class="streak-badge${streak > 0 ? " hot" : ""}">Streak: ${streak}</span>
        </div>
        <pre class="code">${escHtml(challenge.code)}</pre>
        <div class="mcq-panel">
          <p class="question">${escHtml(challenge.question)}</p>
          <div class="timer-wrap">
            <div class="live-dot" id="live-dot" aria-hidden="true"></div>
            <div class="timer-bar-wrap"><div class="timer-bar" id="timer-bar"></div></div>
            <div class="timer-count" id="timer-count">5</div>
          </div>
          <div class="choices">
            ${challenge.choices.map((c, i) => `
              <button class="choice-btn" data-idx="${i}">
                <span class="choice-key">${keys[i]}</span>
                <span>${escHtml(c)}</span>
              </button>`).join("")}
          </div>
          <div class="mobile-ai-bar" aria-label="Mobile AI Assistant">
            <div class="hint-card">
              <span class="hint-label">✳ AI HINT</span>
              ${escHtml(challenge.aiHint)}
            </div>
            <button class="ai-solve-btn ai-solve-trigger" type="button">✦ Let AI answer for me</button>
          </div>
        </div>
      </main>
    </div>
    <footer class="statusbar">
      <span>${challenge.language} · AI Studio 2034.09</span>
      <span>${challenge.id}</span>
    </footer>
  </div>
  <div id="overlay" hidden>
    <div class="ov-box">
      <p class="ov-eyebrow" id="ov-eyebrow">RESULT</p>
      <h2 class="ov-title" id="ov-title"></h2>
      <p class="ov-msg" id="ov-msg"></p>
      <a class="ov-btn" href="../.." id="ov-action"></a>
    </div>
  </div>
`;

const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".choice-btn"));
const aiSolveBtns = Array.from(document.querySelectorAll<HTMLButtonElement>(".ai-solve-trigger"));

function setAiButtonsDisabled(disabled: boolean): void {
    aiSolveBtns.forEach((b) => { b.disabled = disabled; });
}

const TOTAL_TIME = 13;
let timeLeft = TOTAL_TIME;
let timerHandle: number | undefined;
let answered = false;

function updateTimerDisplay(t: number): void {
    const countEl = document.getElementById("timer-count")!;
    const barEl = document.getElementById("timer-bar")!;
    countEl.textContent = String(t);
    barEl.style.width = `${(t / TOTAL_TIME) * 100}%`;
    barEl.style.backgroundColor = t > 3 ? "#22cc22" : t > 1 ? "#cc8800" : "#cc2222";
}

function stopTimer(): void {
    if (timerHandle !== undefined) {
        window.clearInterval(timerHandle);
        timerHandle = undefined;
    }
    document.getElementById("live-dot")?.classList.add("stopped");
}

function handleTimeout(): void {
    if (answered) return;
    answered = true;
    pushAnswer(DECADE, false);
    stopTimer();
    buttons.forEach((b) => { b.disabled = true; });
    setAiButtonsDisabled(true);
    buttons[challenge.correctIndex]?.classList.add("correct-choice");
    setTimeout(() => { showOverlay(false); }, 300);
}

function startTimer(): void {
    updateTimerDisplay(TOTAL_TIME);
    timerHandle = window.setInterval(() => {
        timeLeft -= 1;
        updateTimerDisplay(timeLeft);
        if (timeLeft <= 0) {
            window.clearInterval(timerHandle);
            handleTimeout();
        }
    }, 1000);
}

function showOverlay(correct: boolean): void {
    if (!correct && streak > 0) { showGameOver(streak); return; }
    const overlay = document.getElementById("overlay")!;
    const ovEyeb = document.getElementById("ov-eyebrow")!;
    const ovTitle = document.getElementById("ov-title")!;
    const ovMsg = document.getElementById("ov-msg")!;
    const ovAction = document.getElementById("ov-action")!;
    if (correct) {
        const ns = streak + 1;
        localStorage.setItem(STREAK_KEY, String(ns));
        ovEyeb.textContent = "✓ PATCH VERIFIED";
        ovTitle.textContent = "Correct!";
        ovTitle.className = "ov-title";
        ovMsg.textContent = `Streak: ${ns}`;
        ovAction.textContent = "Spin again →";
    } else {
        localStorage.setItem(STREAK_KEY, "0");
        ovEyeb.textContent = "✗ REJECTED";
        ovTitle.textContent = "Wrong answer.";
        ovTitle.className = "ov-title fail";
        ovMsg.textContent = `Your streak was: ${streak}\nCorrect: ${challenge.choices[challenge.correctIndex]}`;
        ovAction.textContent = "Start over →";
    }
    overlay.removeAttribute("hidden");
}

function handleChoice(idx: number): void {
    if (answered) return;
    answered = true;
    stopTimer();
    setAiButtonsDisabled(true);
    const correct = idx === challenge.correctIndex;
    pushAnswer(DECADE, correct);
    buttons.forEach((b) => { b.disabled = true; });
    buttons[challenge.correctIndex]?.classList.add("correct-choice");
    if (!correct) buttons[idx]?.classList.add("wrong-choice");
    setTimeout(() => { showOverlay(correct); }, 1000);
}

aiSolveBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        stopTimer();
        setAiButtonsDisabled(true);
        buttons[challenge.correctIndex]?.classList.add("correct-choice");
        setTimeout(() => {
            buttons.forEach((b) => { b.disabled = true; });
            showOverlay(true);
        }, 900);
    });
});

buttons.forEach((btn, i) => {
    btn.addEventListener("click", () => { handleChoice(i); });
});

startTimer();