import "../style.css";
import { getQuestions, answersOf, checkAnswer } from "../lib/quizApi.ts";
import type { Question, AnswerNumber } from "../lib/quizApi.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 1970;

// 1970s Amber Phosphor Palette (for main wheel 1970s slice):
// Phosphor Amber: #ffb000 | Warm Gold: #c08830 | CRT Dark: #080a07
export const ERA_1970_PALETTE = {
    primary: 0xffb000,
    secondary: 0xc08830,
    surface: 0x080a07,
};

const STREAK_KEY = "rusty-streak";
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "1970s — IDEs of Eras";

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: #080a07;
    color: #ffb000;
    font-family: "Courier New", Consolas, monospace;
    font-size: 13px;
    -webkit-tap-highlight-color: transparent;
  }
  body::before {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 10;
    background: repeating-linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0) 0px,
      rgba(0, 0, 0, 0) 2px,
      rgba(0, 0, 0, 0.18) 3px,
      rgba(0, 0, 0, 0.18) 4px
    );
  }
  .shell {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
  }
  .hdr {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-bottom: 1px solid #3a3010;
    background: linear-gradient(#1a1608, #0d0c06);
    color: #ffd060;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .hdr-mark {
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    border: 1px solid #c08830;
    color: #ffd060;
    font-weight: bold;
    font-size: 10px;
  }
  .hdr-era {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .hdr-streak { white-space: nowrap; color: #c09040; font-weight: bold; }
  .hdr-streak.hot { color: #ffd700; }
  .menu {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 2px 10px;
    border-bottom: 1px solid #2a2008;
    background: #0d0e08;
    color: #c09848;
    font-size: 11px;
  }
  .menu span { padding: 4px 8px; }
  .workspace {
    flex: 1;
    display: flex;
    flex-direction: row;
    min-height: 0;
    overflow: hidden;
  }
  .term-sidebar {
    width: 220px;
    min-width: 220px;
    flex-shrink: 0;
    border-right: 1px solid #3a3010;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    overflow-y: auto;
    color: #c08830;
    font-size: 11px;
  }
  .sb-section {
    color: #ffd060;
    font-size: 10px;
    letter-spacing: 0.06em;
    border-bottom: 1px solid #3a3010;
    padding-bottom: 3px;
    margin-top: 10px;
  }
  .sb-section:first-child { margin-top: 0; }
  .sb-row {
    display: flex;
    justify-content: space-between;
    gap: 6px;
  }
  .sb-row span:first-child { opacity: 0.55; }
  .sb-row span:last-child { color: #ffb000; text-align: right; word-break: break-all; }
  .sb-entry { padding-left: 2px; color: #c08830; }
  .sb-entry.active { color: #ffb000; }
  .term-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 16px 24px;
    gap: 12px;
    overflow-y: auto;
  }
  .lang-bar {
    margin: 0;
    color: #9e7b3c;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }
  .question {
    margin: 0;
    font-size: 14px;
    font-weight: bold;
    color: #ffd060;
    letter-spacing: 0.02em;
    line-height: 1.45;
  }
  pre.code {
    margin: 0;
    padding: 12px 14px;
    border: 1px solid #3a2c10;
    background: #050604;
    color: #ffb000;
    font: 13px/1.6 "Courier New", Consolas, monospace;
    white-space: pre;
    overflow-x: auto;
    tab-size: 4;
    border-radius: 2px;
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
    background: rgba(255, 176, 0, 0.15);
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
    font-weight: bold;
    min-width: 24px;
    text-align: right;
    color: #ffb000;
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
    border: 1px solid #3a2c10;
    background: #0c0e08;
    color: #e8b870;
    font: 13px/1.3 "Courier New", Consolas, monospace;
    text-align: left;
    cursor: pointer;
  }
  .choice-btn:hover:not(:disabled) {
    background: #18160a;
    border-color: #c08830;
    color: #ffd060;
  }
  .choice-btn:active:not(:disabled) { transform: translateY(1px); }
  .choice-btn:disabled { cursor: default; }
  .choice-key {
    display: grid;
    place-items: center;
    min-width: 26px;
    height: 24px;
    flex-shrink: 0;
    border: 1px solid #c08830;
    color: #ffd070;
    font-weight: bold;
    font-size: 11px;
  }
  .choice-btn.correct-choice {
    background: #0a1f0a;
    border-color: #3a9a3a;
    color: #6fdf6f;
  }
  .choice-btn.wrong-choice {
    background: #1f0a0a;
    border-color: #9a3a3a;
    color: #df6f6f;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-top: 1px solid #2a2008;
    background: #0d0e08;
    color: #877138;
    font-size: 10px;
    text-transform: uppercase;
    margin-top: auto;
  }
  .foot a {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    color: #ffd060;
    font-weight: bold;
    text-decoration: none;
  }
  .foot a:hover { text-decoration: underline; }
  #overlay {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.84);
  }
  #overlay[hidden] { display: none; }
  .ov-box {
    max-width: 480px;
    width: 100%;
    padding: 20px 22px;
    border: 1px solid #c08830;
    background: #0a0c06;
    text-align: center;
  }
  .ov-title {
    font-size: 20px;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 10px;
  }
  .ov-title.success { color: #6fdf6f; }
  .ov-title.fail { color: #df6f6f; }
  .ov-msg {
    color: #c09040;
    line-height: 1.6;
    margin-bottom: 18px;
    white-space: pre-wrap;
    font-size: 13px;
  }
  .ov-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 42px;
    width: 100%;
    padding: 8px 20px;
    border: 1px solid #c08830;
    background: #18160a;
    color: #ffd060;
    font: bold 12px "Courier New", monospace;
    text-decoration: none;
    text-transform: uppercase;
    cursor: pointer;
  }
  .ov-btn:hover { background: #2a2010; }

  @media (max-width: 768px) {
    .term-sidebar { display: none; }
    .term-main { padding: 12px; gap: 10px; }
    pre.code {
      font-size: 12px;
      line-height: 1.5;
      padding: 10px 12px;
    }
    .choices {
      grid-template-columns: 1fr;
      gap: 7px;
    }
    .menu span:nth-child(n+4) { display: none; }
  }
  @media (min-width: 769px) {
    html, body { width: 100%; height: 100%; overflow: hidden; }
    .shell { width: 100%; height: 100dvh; min-height: 100dvh; }
    .term-sidebar { width: clamp(220px, 17vw, 320px); min-width: clamp(220px, 17vw, 320px); }
    .term-main { padding-inline: clamp(24px, 2vw, 44px); }
    pre.code {
      flex: 1 1 auto;
      min-height: clamp(220px, 32vh, 440px);
      padding: clamp(14px, 1.2vw, 24px);
      font-size: clamp(13px, 0.78vw, 16px);
      line-height: 1.7;
    }
  }
`;
document.head.appendChild(style);

document.body.innerHTML = `<div class="shell"><div class="workspace" style="justify-content:center;align-items:center;flex:1;display:flex"><p>Loading…</p></div></div>`;

void (async () => {
    let q: Question;
    try {
        const questions = await getQuestions(DECADE);
        if (questions.length === 0) throw new Error("empty");
        q = questions[Math.floor(Math.random() * questions.length)]!;
    } catch {
        document.body.innerHTML = `<div class="shell"><div class="workspace">Failed to load. <a href="../..">Back</a></div></div>`;
        return;
    }
    const opts = answersOf(q);
    let correctIdx = -1;
    let explanation: string | null = null;

    const labels = ["A", "B", "C", "D"];

    document.body.innerHTML = `
  <div class="shell">
    <header class="hdr">
      <span class="hdr-mark" aria-hidden="true">R</span>
      <span class="hdr-era">1970s TERMINAL · ${q.language}</span>
      <span class="hdr-streak${streak > 0 ? " hot" : ""}">STREAK: ${streak}</span>
    </header>
    <nav class="menu" aria-hidden="true">
      <span>FILE</span><span>EDIT</span><span>SOURCE</span><span>COMPILE</span><span>RUN</span><span>HELP</span>
    </nav>
    <div class="workspace">
      <aside class="term-sidebar" aria-hidden="true">
        <div class="sb-section">SYSTEM INFO</div>
        <div class="sb-row"><span>HOST</span><span>UNIX V6</span></div>
        <div class="sb-row"><span>TERM</span><span>TTY33</span></div>
        <div class="sb-row"><span>USER</span><span>GUEST</span></div>
        <div class="sb-row"><span>JOB</span><span>#${String(q.id).padStart(5, '0')}</span></div>
        <div class="sb-section">DATASET</div>
        <div class="sb-entry active">► SOURCE.F</div>
        <div class="sb-entry">  RUN.JCL</div>
        <div class="sb-entry">  OUTPUT.LOG</div>
        <div class="sb-entry">  SYSPRINT</div>
        <div class="sb-entry">  CORE</div>
        <div class="sb-section">CHALLENGE</div>
        <div class="sb-row"><span>ERA</span><span>1970s</span></div>
        <div class="sb-row"><span>LANG</span><span>${q.language.split(' ')[0]!.toUpperCase()}</span></div>
        <div class="sb-row"><span>STREAK</span><span>${streak}</span></div>
      </aside>
      <main class="term-main">
        <p class="lang-bar">${q.language} · ${q.id}</p>
        <p class="question">${escHtml(q.question_text)}</p>
        <pre class="code">${escHtml(q.code)}</pre>
        <div class="timer-wrap">
          <div class="live-dot" id="live-dot" aria-hidden="true"></div>
          <div class="timer-bar-wrap"><div class="timer-bar" id="timer-bar"></div></div>
          <div class="timer-count" id="timer-count">5</div>
        </div>
        <div class="choices">
          ${opts.map((c, i) => `
            <button class="choice-btn" data-idx="${i}">
              <span class="choice-key">${labels[i]}</span>
              <span>${escHtml(c)}</span>
            </button>`).join("")}
        </div>
      </main>
    </div>
    <footer class="foot">
      <span>1970s CRT</span>
      <a href="../..">◀ BACK TO MAP</a>
    </footer>
  </div>
  <div id="overlay" hidden>
    <div class="ov-box">
      <div class="ov-title" id="ov-title"></div>
      <div class="ov-msg" id="ov-msg"></div>
      <a class="ov-btn" href="../.." id="ov-action"></a>
    </div>
  </div>
`;

    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".choice-btn"));

    const TOTAL_TIME = 20;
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

    async function handleTimeout(): Promise<void> {
        if (answered) return;
        answered = true;
        pushAnswer(DECADE, false);
        stopTimer();
        buttons.forEach((b) => { b.disabled = true; });
        try {
            const result = await checkAnswer(q.id, null);
            correctIdx = result.correct_answer - 1;
            explanation = result.explanation;
        } catch { /* best-effort reveal; ignore */ }
        buttons[correctIdx]?.classList.add("correct-choice");
        setTimeout(() => { showOverlay(false); }, 300);
    }

    function startTimer(): void {
        updateTimerDisplay(TOTAL_TIME);
        timerHandle = window.setInterval(() => {
            timeLeft -= 1;
            updateTimerDisplay(timeLeft);
            if (timeLeft <= 0) {
                window.clearInterval(timerHandle);
                void handleTimeout();
            }
        }, 1000);
    }

    function showOverlay(correct: boolean): void {
        if (!correct && streak > 0) { showGameOver(streak); return; }
        const overlay = document.getElementById("overlay")!;
        const ovTitle = document.getElementById("ov-title")!;
        const ovMsg = document.getElementById("ov-msg")!;
        const ovAction = document.getElementById("ov-action")!;

        if (correct) {
            const ns = streak + 1;
            localStorage.setItem(STREAK_KEY, String(ns));
            ovTitle.textContent = "*** CORRECT ***";
            ovTitle.className = "ov-title success";
            ovMsg.textContent = `PROGRAM OUTPUT VERIFIED. STREAK: ${ns}`;
            ovAction.textContent = "SPIN AGAIN!";
        } else {
            localStorage.setItem(STREAK_KEY, "0");
            ovTitle.textContent = "*** WRONG ***";
            ovTitle.className = "ov-title fail";
            const expl = explanation ? `\n\n${explanation}` : "";
            ovMsg.textContent = `YOUR STREAK WAS: ${streak}\nCORRECT ANSWER: ${opts[correctIdx]}${expl}`;
            ovAction.textContent = "START OVER";
        }
        overlay.removeAttribute("hidden");
    }

    async function handleChoice(idx: number): Promise<void> {
        if (answered) return;
        answered = true;
        stopTimer();
        buttons.forEach((b) => { b.disabled = true; });
        let correct: boolean;
        try {
            const result = await checkAnswer(q.id, (idx + 1) as AnswerNumber);
            correct = result.correct;
            correctIdx = result.correct_answer - 1;
            explanation = result.explanation;
        } catch {
            answered = false;
            buttons.forEach((b) => { b.disabled = false; });
            timeLeft = TOTAL_TIME;
            startTimer();
            return;
        }
        pushAnswer(DECADE, correct);
        buttons[correctIdx]?.classList.add("correct-choice");
        if (!correct) buttons[idx]?.classList.add("wrong-choice");
        setTimeout(() => { showOverlay(correct); }, 1000);
    }

    buttons.forEach((btn, i) => { btn.addEventListener("click", () => { void handleChoice(i); }); });

    startTimer();
})();