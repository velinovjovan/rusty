import "../style.css";
import { getQuestions, answersOf, checkAnswer } from "../lib/quizApi.ts";
import type { Question, AnswerNumber } from "../lib/quizApi.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 1980;

// 1980s DOS Borland Palette (for main wheel 1980s slice):
// Borland Blue: #0000aa / #5555ff | Turbo Yellow: #ffff55 | DOS Silver: #aaaaaa
export const ERA_1980_PALETTE = {
    primary: 0x0000aa,
    secondary: 0xffff55,
    surface: 0xaaaaaa,
};

const STREAK_KEY = "rusty-streak";
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "1980s — IDEs of Eras";

const FILL = "═".repeat(300);

function frameRow(isTop: boolean, title?: string): string {
    if (isTop) {
        const lft = title ? `╔═[ ${title} ]` : "╔";
        return `<div class="f-row"><span>${lft}</span><span class="f-fill">${FILL}</span><span>═╗</span></div>`;
    }
    return `<div class="f-row"><span>╚</span><span class="f-fill">${FILL}</span><span>═╝</span></div>`;
}

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: #0000aa;
    color: #ffffff;
    font-family: "Lucida Console", "Courier New", Consolas, monospace;
    font-size: 13px;
    -webkit-tap-highlight-color: transparent;
    overflow-x: hidden;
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
      rgba(0, 0, 0, 0) 1px,
      rgba(0, 0, 0, 0.22) 2px,
      rgba(0, 0, 0, 0.22) 3px
    );
    animation: flicker 6s ease-in-out infinite;
  }
  @keyframes flicker {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.95; }
    75% { opacity: 0.98; }
  }
  .shell {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
  }
  .menu-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px;
    background: #0000aa;
    color: #ffffff;
    padding: 3px 6px;
    border-bottom: 1px solid #5555ff;
    font-size: 12px;
  }
  .menu-bar span { padding: 2px 8px; }
  .menu-bar span:first-child { background: #aaaaaa; color: #0000aa; font-weight: bold; }
  .menu-bar .u { text-decoration: underline; }
  .content {
    flex: 1;
    display: flex;
    flex-direction: row;
    min-height: 0;
    overflow: hidden;
  }
  .dos-sidebar {
    width: 200px;
    min-width: 200px;
    flex-shrink: 0;
    border-right: 2px solid #5555ff;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    gap: 1px;
    overflow-y: auto;
    color: #aaaaff;
    font-size: 12px;
  }
  .dos-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 8px 12px;
    overflow-y: auto;
  }
  .dos-sb-head {
    color: #ffff55;
    letter-spacing: 0.04em;
    margin: 8px 0 2px;
    border-bottom: 1px solid #5555ff;
    padding-bottom: 2px;
    font-size: 11px;
  }
  .dos-sb-head:first-child { margin-top: 0; }
  .dos-sb-file { color: #ffffff; padding-left: 2px; }
  .dos-sb-file.cur { color: #ffff55; background: rgba(0,0,85,0.8); }
  .dos-sb-key { color: #aaaaff; display: flex; gap: 6px; }
  .dos-sb-key span:first-child { color: #ffff55; min-width: 20px; }
  .dos-sb-info { color: #aaaaff; display: flex; justify-content: space-between; gap: 4px; }
  .dos-sb-info span:last-child { color: #ffffff; }
  .f-row {
    display: flex;
    min-width: 0;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    font-size: 13px;
  }
  .f-fill { flex: 1; overflow: hidden; min-width: 0; }
  .window-body {
    border-left: 1px solid #ffffff;
    border-right: 1px solid #ffffff;
    padding: 12px 14px;
    background: #0000aa;
  }
  .lang-bar {
    color: #aaaaff;
    font-size: 10px;
    margin-bottom: 8px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .question {
    color: #ffff55;
    font-size: 13px;
    font-weight: bold;
    margin: 0 0 12px;
    line-height: 1.45;
  }
  pre.code {
    margin: 0 0 14px;
    padding: 11px 13px;
    border: 1px solid #5555ff;
    background: #000055;
    color: #ffffff;
    font: 12.5px/1.6 "Lucida Console", "Courier New", monospace;
    white-space: pre;
    overflow-x: auto;
    tab-size: 4;
    max-width: 100%;
  }
  .timer-wrap { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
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
    background: rgba(255, 255, 255, 0.16);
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
    color: #ffff55;
  }
  .choices {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .choice-btn {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid #aaaaff;
    background: #0000aa;
    color: #ffffff;
    font: 13px/1.3 "Lucida Console", "Courier New", monospace;
    text-align: left;
    cursor: pointer;
    width: 100%;
  }
  .choice-btn:hover:not(:disabled) {
    background: #000077;
    border-color: #ffff55;
    color: #ffff55;
  }
  .choice-btn:active:not(:disabled) { transform: translateY(1px); }
  .choice-btn:disabled { cursor: default; }
  .choice-key {
    display: grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    padding: 0 5px;
    background: #aaaaaa;
    color: #0000aa;
    font-weight: bold;
    font-size: 11px;
    flex-shrink: 0;
  }
  .choice-btn.correct-choice {
    background: #004400;
    border-color: #55ff55;
    color: #55ff55;
  }
  .choice-btn.wrong-choice {
    background: #440000;
    border-color: #ff5555;
    color: #ff5555;
  }
  .statusbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 4px 12px;
    background: #aaaaaa;
    color: #0000aa;
    font-size: 11px;
    margin-top: auto;
  }
  .statusbar a {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    color: #0000aa;
    text-decoration: none;
    font-weight: bold;
  }
  .statusbar a:hover { text-decoration: underline; }
  #overlay {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  #overlay[hidden] { display: none; }
  #overlay.success-bg { background: rgba(0, 0, 90, 0.92); }
  #overlay.fail-bg { background: rgba(90, 0, 0, 0.92); }
  .ov-box {
    max-width: 480px;
    width: 100%;
    border: 2px double #ffffff;
    padding: 20px 22px;
    text-align: center;
    background: #000088;
  }
  .ov-title {
    font-size: 20px;
    font-weight: bold;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  .ov-title.success { color: #55ff55; }
  .ov-title.fail { color: #ff5555; }
  .ov-msg {
    color: #ffffff;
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
    padding: 8px 18px;
    border: 1px solid #ffffff;
    background: #aaaaaa;
    color: #0000aa;
    font: bold 12px "Lucida Console", monospace;
    text-decoration: none;
    cursor: pointer;
  }
  .ov-btn:hover { background: #ffffff; }

  @media (max-width: 768px) {
    .dos-sidebar { display: none; }
    .dos-main { padding: 4px 6px; }
    .content { padding: 6px; overflow: hidden; }
    .f-row { display: none; }
    .window-body {
      padding: 10px 8px;
      border: 1px solid #ffffff;
      border-top: 2px solid #aaaaaa;
    }
    pre.code {
      font-size: 11px;
      line-height: 1.45;
      padding: 8px 10px;
    }
    .question { font-size: 12px; }
    .choices {
      grid-template-columns: 1fr;
      gap: 7px;
    }
    .choice-btn { font-size: 12px; }
    .menu-bar { font-size: 11px; gap: 1px; }
    .menu-bar span { padding: 2px 5px; }
    .menu-bar span:nth-child(n+8) { display: none; }
    .statusbar { font-size: 10px; padding: 4px 8px; }
  }
  @media (min-width: 769px) {
    html, body { width: 100%; height: 100%; overflow: hidden; }
    .shell { width: 100%; height: 100dvh; min-height: 100dvh; }
    .dos-sidebar { width: clamp(200px, 16vw, 300px); min-width: clamp(200px, 16vw, 300px); }
    .dos-main { min-height: 0; }
    .window-body { display: flex; flex: 1; min-height: 0; flex-direction: column; }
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

    const keys = ["A", "B", "C", "D"];

    document.body.innerHTML = `
  <div class="shell">
    <div class="menu-bar">
      <span class="u">F</span><span>ile</span>
      <span><span class="u">E</span>dit</span>
      <span><span class="u">R</span>un</span>
      <span><span class="u">C</span>ompile</span>
      <span><span class="u">O</span>ptions</span>
      <span><span class="u">D</span>ebug</span>
      <span><span class="u">H</span>elp</span>
    </div>
    <div class="content">
      <aside class="dos-sidebar" aria-hidden="true">
        <div class="dos-sb-head">FILES</div>
        <div class="dos-sb-file cur">► ${q.id}.PAS</div>
        <div class="dos-sb-file">  TURBO.TPU</div>
        <div class="dos-sb-file">  SYSTEM.TPU</div>
        <div class="dos-sb-file">  PRINTER.TPU</div>
        <div class="dos-sb-file">  CRT.TPU</div>
        <div class="dos-sb-head">COMPILE</div>
        <div class="dos-sb-key"><span>F9</span><span>Compile</span></div>
        <div class="dos-sb-key"><span>F8</span><span>Step over</span></div>
        <div class="dos-sb-key"><span>F7</span><span>Trace into</span></div>
        <div class="dos-sb-key"><span>F5</span><span>Zoom</span></div>
        <div class="dos-sb-head">INFO</div>
        <div class="dos-sb-info"><span>ERA</span><span>1980s</span></div>
        <div class="dos-sb-info"><span>LANG</span><span>${q.language.split(' ')[0]!}</span></div>
        <div class="dos-sb-info"><span>STREAK</span><span>${streak}</span></div>
      </aside>
      <div class="dos-main">
        ${frameRow(true, q.language + " — OUTPUT?")}
        <div class="window-body">
          <div class="lang-bar">${q.language} · ${q.id}</div>
          <p class="question">${escHtml(q.question_text)}</p>
          <pre class="code">${escHtml(q.code)}</pre>
          <div class="timer-wrap">
            <div class="live-dot" id="live-dot" aria-hidden="true"></div>
            <div class="timer-bar-wrap"><div class="timer-bar" id="timer-bar"></div></div>
            <div class="timer-count" id="timer-count">10</div>
          </div>
          <div class="choices">
            ${opts.map((c, i) => `
              <button class="choice-btn" data-idx="${i}">
                <span class="choice-key">${keys[i]}</span>
                <span>${escHtml(c)}</span>
              </button>`).join("")}
          </div>
        </div>
        ${frameRow(false)}
      </div>
    </div>
    <div class="statusbar">
      <span>[F9]<b>Compile</b></span>
      <span>STREAK: ${streak}</span>
      <a href="../..">◀ Back to map</a>
    </div>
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

    function showOverlay(correct: boolean): void {
        if (!correct && streak > 0) { showGameOver(streak); return; }
        const overlay = document.getElementById("overlay")!;
        const ovTitle = document.getElementById("ov-title")!;
        const ovMsg = document.getElementById("ov-msg")!;
        const ovAction = document.getElementById("ov-action")!;

        overlay.className = correct ? "success-bg" : "fail-bg";

        if (correct) {
            const ns = streak + 1;
            localStorage.setItem(STREAK_KEY, String(ns));
            ovTitle.textContent = "[ CORRECT! ]";
            ovTitle.className = "ov-title success";
            ovMsg.textContent = `Program output verified. Streak: ${ns}`;
            ovAction.textContent = "SPIN AGAIN!";
        } else {
            localStorage.setItem(STREAK_KEY, "0");
            ovTitle.textContent = "[ WRONG! ]";
            ovTitle.className = "ov-title fail";
            const expl = explanation ? `\n\n${explanation}` : "";
            ovMsg.textContent = `Your streak was: ${streak}\nCorrect answer: ${opts[correctIdx]}${expl}`;
            ovAction.textContent = "START OVER";
        }

        overlay.removeAttribute("hidden");
    }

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

    buttons.forEach((btn, i) => {
        btn.addEventListener("click", () => { void handleChoice(i); });
    });

    startTimer();
})();