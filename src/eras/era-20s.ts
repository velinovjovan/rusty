import "../style.css";
import { getQuestions, answersOf, checkAnswer } from "../lib/quizApi.ts";
import type { Question, AnswerNumber } from "../lib/quizApi.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 2020;

// 2020s New UI / Fleet Palette (for main wheel 2020s slice):
// Lilac/Violet: #b69cff / #704ad7 | Fleet Magenta: #d94c9b | Graphite: #1e1f22
export const ERA_2020_PALETTE = {
    primary: 0xb69cff,
    secondary: 0xd94c9b,
    surface: 0x1e1f22,
};

const STREAK_KEY = "rusty-streak";
const TOTAL_TIME = 20;
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "2020s — IDEs of Eras";

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: #1e1f22;
    color: #dfe1e5;
    font: 13px/1.45 "Inter", ui-sans-serif, system-ui, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }
  .ide {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
  }
  .topbar {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 4px 14px;
    border-bottom: 1px solid #3c3f41;
    background: #2b2d30;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #dfe1e5;
    font-size: 12px;
    font-weight: 650;
  }
  .brand-mark {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 5px;
    flex-shrink: 0;
    background: linear-gradient(135deg, #d94c9b, #704ad7);
    color: #fff;
    font: 700 10px system-ui, sans-serif;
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
    color: #c6b6ff;
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    padding: 4px 8px;
    border: 1px solid transparent;
    border-radius: 5px;
  }
  .topbar a:hover { border-color: #65518b; color: #fff; background: #37343e; }
  .workspace { display: flex; flex: 1; min-height: 0; }
  .sidebar {
    width: 260px;
    min-width: 260px;
    overflow-y: auto;
    padding: 16px 14px;
    border-right: 1px solid #3c3f41;
    background: #2b2d30;
  }
  .s-eyebrow {
    margin: 0 0 8px;
    color: #b69cff;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .s-title {
    margin: 0 0 14px;
    color: #e2e2e5;
    font-size: 17px;
    font-weight: 600;
  }
  .challenge-card {
    padding: 12px 14px;
    border: 1px solid #4c4e55;
    border-left: 3px solid #b69cff;
    border-radius: 6px;
    background: #33343a;
  }
  .c-label {
    margin: 0 0 8px;
    color: #cdb9ff;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
  }
  .c-desc {
    margin: 0;
    color: #f0f0f2;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.6;
  }
  .s-meta {
    display: grid;
    gap: 6px;
    margin-top: 14px;
    padding: 12px 0;
    border-top: 1px solid #3c3f41;
  }
  .s-meta span {
    color: #858992;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.12em;
  }
  .s-meta strong { color: #dfe1e5; font-size: 12px; font-weight: 500; }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 16px 20px 0;
  }
  .ed-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 42px;
    padding: 0 12px;
    border: 1px solid #3a3d45;
    border-radius: 8px 8px 0 0;
    background: #27292d;
  }
  .file-tab {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #e2e4ea;
    font: 12px ui-monospace, Consolas, monospace;
    border-bottom: 2px solid #b69cff;
    height: 42px;
  }
  .streak-badge {
    padding: 3px 10px;
    border: 1px solid #4c4e55;
    border-radius: 5px;
    background: #1e1f22;
    color: #b69cff;
    font: bold 11px ui-monospace, monospace;
  }
  .streak-badge.hot { color: #ffd700; border-color: #d94c9b; }
  pre.code {
    margin: 0;
    padding: 13px 15px;
    border: 1px solid #3a3d45;
    border-top: 0;
    background: #17181b;
    color: #d4d7df;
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
    color: #cbb8ff;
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
    background: rgba(182, 156, 255, 0.14);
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
    color: #b69cff;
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
    border: 1px solid #45474d;
    border-radius: 7px;
    background: #2b2d30;
    color: #d5d7de;
    font: 12px/1.3 ui-monospace, Consolas, monospace;
    text-align: left;
    cursor: pointer;
  }
  .choice-btn:hover:not(:disabled) {
    border-color: #b69cff;
    background: #37343e;
    color: #f3eeff;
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
    border: 1px solid #555860;
    border-radius: 5px;
    background: #1e1f22;
    color: #b69cff;
    font-weight: bold;
    font-size: 11px;
  }
  .choice-btn.correct-choice {
    background: #1a3a2a;
    border-color: #4a9a6a;
    color: #6fdf9f;
  }
  .choice-btn.wrong-choice {
    background: #3a1a1a;
    border-color: #9a4a4a;
    color: #df6f6f;
  }
  .statusbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 4px 14px;
    min-height: 28px;
    border-top: 1px solid #3c3f41;
    background: #2b2d30;
    color: #aeb1b9;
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
    background: rgba(16, 17, 19, 0.86);
    backdrop-filter: blur(6px);
  }
  #overlay[hidden] { display: none; }
  .ov-box {
    max-width: 440px;
    width: 100%;
    padding: 20px 22px;
    border: 1px solid #65518b;
    border-radius: 12px;
    background: #2b2d30;
    box-shadow: 0 0 48px rgba(137, 95, 255, 0.16);
  }
  .ov-eyebrow {
    margin: 0 0 6px;
    color: #b69cff;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
  }
  .ov-title {
    margin: 0 0 8px;
    font-size: 20px;
    color: #cbb8ff;
    letter-spacing: -0.02em;
  }
  .ov-title.fail { color: #df6f6f; }
  .ov-msg {
    margin: 0 0 18px;
    color: #c4c6cc;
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
    border: 1px solid #65518b;
    border-radius: 7px;
    background: #37343e;
    color: #f0eaff;
    font: 600 13px "Inter", system-ui, sans-serif;
    text-decoration: none;
    cursor: pointer;
  }
  .ov-btn:hover { border-color: #b69cff; background: #41394f; }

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
  }
  @media (min-width: 769px) {
    html, body { width: 100%; height: 100%; overflow: hidden; }
    .ide { width: 100%; height: 100dvh; min-height: 100dvh; }
    .sidebar { width: clamp(240px, 18vw, 340px); min-width: clamp(240px, 18vw, 340px); }
    .main { min-height: 0; overflow-y: auto; padding-inline: clamp(20px, 2vw, 40px); }
    pre.code {
      flex: 1 1 auto;
      min-height: clamp(220px, 32vh, 440px);
      padding: clamp(14px, 1.2vw, 24px);
      font-size: clamp(13px, 0.78vw, 16px);
      line-height: 1.7;
    }
    .mcq-panel { padding-top: clamp(16px, 1.5vw, 28px); }
  }
`;
document.head.appendChild(style);

document.body.innerHTML = `<div class="ide"><div class="workspace" style="justify-content:center;align-items:center;flex:1;display:flex"><p>Loading…</p></div></div>`;

void (async () => {
    let q: Question;
    try {
        const questions = await getQuestions(DECADE);
        if (questions.length === 0) throw new Error("empty");
        q = questions[Math.floor(Math.random() * questions.length)]!;
    } catch {
        document.body.innerHTML = `<div class="ide"><div class="workspace">Failed to load. <a href="../..">Back</a></div></div>`;
        return;
    }
    const opts = answersOf(q);
    let correctIdx = -1;
    let explanation: string | null = null;

    const keys = ["A", "B", "C", "D"];

    document.body.innerHTML = `
  <div class="ide">
    <header class="topbar">
      <div class="brand"><span class="brand-mark" aria-hidden="true">Kt</span>IntelliJ IDEA New UI</div>
      <nav class="nav" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Code</span><span>Run</span></nav>
      <div class="spacer"></div>
      <a href="../..">← Back to map</a>
    </header>
    <div class="workspace">
      <aside class="sidebar" aria-label="Challenge details">
        <p class="s-eyebrow">2020s · Kotlin</p>
        <h1 class="s-title">What's the output?</h1>
        <div class="challenge-card">
          <p class="c-label">CHALLENGE</p>
          <p class="c-desc">${escHtml(q.question_text)}</p>
        </div>
        <div class="s-meta">
          <span>LANGUAGE</span><strong>${q.language}</strong>
          <span>ID</span><strong>${q.id}</strong>
        </div>
      </aside>
      <main class="main">
        <div class="ed-header">
          <div class="file-tab"><span>Kt</span><span>${q.id}.kt</span></div>
          <span class="streak-badge${streak > 0 ? " hot" : ""}">Streak: ${streak}</span>
        </div>
        <pre class="code">${escHtml(q.code)}</pre>
        <div class="mcq-panel">
          <p class="question">${escHtml(q.question_text)}</p>
          <div class="timer-wrap">
            <div class="live-dot" id="live-dot" aria-hidden="true"></div>
            <div class="timer-bar-wrap"><div class="timer-bar" id="timer-bar"></div></div>
            <div class="timer-count" id="timer-count">5</div>
          </div>
          <div class="choices">
            ${opts.map((c, i) => `
              <button class="choice-btn" data-idx="${i}">
                <span class="choice-key">${keys[i]}</span>
                <span>${escHtml(c)}</span>
              </button>`).join("")}
          </div>
        </div>
      </main>
    </div>
    <footer class="statusbar">
      <span>${q.language} · New UI</span>
      <span>${q.id}</span>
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
        const ovEyeb = document.getElementById("ov-eyebrow")!;
        const ovTitle = document.getElementById("ov-title")!;
        const ovMsg = document.getElementById("ov-msg")!;
        const ovAction = document.getElementById("ov-action")!;
        if (correct) {
            const ns = streak + 1;
            localStorage.setItem(STREAK_KEY, String(ns));
            ovEyeb.textContent = "✓ CORRECT";
            ovTitle.textContent = "Correct!";
            ovTitle.className = "ov-title";
            ovMsg.textContent = `Streak: ${ns}`;
            ovAction.textContent = "Spin again →";
        } else {
            localStorage.setItem(STREAK_KEY, "0");
            ovEyeb.textContent = "✗ WRONG";
            ovTitle.textContent = "Wrong answer.";
            ovTitle.className = "ov-title fail";
            const expl = explanation ? `\n\n${explanation}` : "";
            ovMsg.textContent = `Your streak was: ${streak}\nCorrect: ${opts[correctIdx]}${expl}`;
            ovAction.textContent = "Start over →";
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