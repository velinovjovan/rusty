import "../style.css";
import { getQuestions, answersOf, checkAnswer } from "../lib/quizApi.ts";
import type { Question, AnswerNumber } from "../lib/quizApi.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 2010;

// 2010s Darcula Palette (for main wheel 2010s slice):
// Darcula Orange: #cc7832 | Darcula Chrome: #3c3f41 | Darcula Blue: #4a88c7
export const ERA_2010_PALETTE = {
    primary: 0xcc7832,
    secondary: 0x4a88c7,
    surface: 0x3c3f41,
};

const STREAK_KEY = "rusty-streak";
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "2010s — IDEs of Eras";

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: #2b2b2b;
    color: #a9b7c6;
    font: 12px/1.45 "Segoe UI", Arial, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }
  .ide {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
  }
  .menu-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    padding: 4px 12px;
    border-bottom: 1px solid #202020;
    background: #3c3f41;
    color: #c5c5c5;
    font-size: 12px;
  }
  .menu-bar .mark {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    flex-shrink: 0;
    border: 1px solid #4a88c7;
    border-radius: 4px;
    background: transparent;
    color: #8ab4f8;
    font-size: 11px;
    font-weight: 700;
  }
  .menu-bar .items {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .menu-bar .spacer { flex: 1; }
  .menu-bar a {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    color: #a9b7c6;
    text-decoration: none;
    font-size: 12px;
    font-weight: 600;
  }
  .menu-bar a:hover { color: #8ab4f8; }
  .toolbar {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 36px;
    padding: 4px 12px;
    border-bottom: 1px solid #202020;
    background: #3c3f41;
  }
  .tb-btn {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: #bcbec0;
    font-size: 14px;
  }
  .tb-sep { height: 20px; margin: 0 3px; border-left: 1px solid #55585a; }
  .tb-sp { flex: 1; }
  .era-lbl { color: #999; font-size: 11px; }
  .work { display: flex; flex: 1; min-height: 0; }
  .sidebar {
    width: 230px;
    min-width: 230px;
    display: flex;
    flex-direction: column;
    border-right: 1px solid #202020;
    background: #313335;
  }
  .panel-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 34px;
    padding: 0 12px;
    border-bottom: 1px solid #252627;
    color: #c5c5c5;
    font-size: 11px;
    font-weight: 600;
  }
  .tree { padding: 8px 0; color: #bcbec0; font-size: 12px; }
  .trow { display: flex; align-items: center; gap: 7px; height: 25px; padding: 0 12px; }
  .trow.indent { padding-left: 28px; }
  .trow.active { background: #365880; color: #fff; }
  .editor-pane {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: #2b2b2b;
  }
  .tab-strip {
    display: flex;
    min-height: 36px;
    border-bottom: 1px solid #202020;
    background: #2b2b2b;
  }
  .file-tab {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 0 12px;
    border-right: 1px solid #202020;
    border-top: 2.5px solid #cc7832;
    color: #ccc;
    font-size: 12px;
  }
  .ed-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 12px;
    border-bottom: 1px solid #202020;
    color: #9aa5b1;
    font-size: 11px;
  }
  .streak-badge {
    padding: 2px 8px;
    border: 1px solid #55585a;
    border-radius: 2px;
    background: #313335;
    color: #cc7832;
    font: bold 11px "Courier New", monospace;
  }
  .streak-badge.hot { color: #ffd700; border-color: #cc7832; }
  pre.code {
    margin: 0;
    padding: 12px 14px;
    background: #1e1e1e;
    color: #a9b7c6;
    font: 13px/1.6 "Courier New", Consolas, monospace;
    white-space: pre;
    overflow-x: auto;
    tab-size: 4;
    border-bottom: 1px solid #202020;
  }
  .mcq-panel {
    padding: 14px 12px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .question {
    margin: 0;
    color: #e08a42;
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
    background: rgba(255, 255, 255, 0.08);
    border-radius: 3px;
    overflow: hidden;
  }
  .timer-bar {
    height: 100%;
    width: 100%;
    border-radius: 3px;
    background: #cc7832;
    transition: width 1s linear, background-color 0.25s ease;
  }
  .timer-count {
    font-size: 18px;
    font-weight: 700;
    min-width: 24px;
    text-align: right;
    color: #cc7832;
  }
  .choices {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .choice-btn {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid #414345;
    border-radius: 3px;
    background: #313335;
    color: #a9b7c6;
    font: 12px/1.3 "Courier New", Consolas, monospace;
    text-align: left;
    cursor: pointer;
    width: 100%;
  }
  .choice-btn:hover:not(:disabled) {
    background: #415e80;
    border-color: #6a9fd8;
    color: #fff;
  }
  .choice-btn:active:not(:disabled) { transform: translateY(1px); }
  .choice-btn:disabled { cursor: default; }
  .choice-key {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    flex-shrink: 0;
    border: 1px solid #55585a;
    border-radius: 2px;
    background: #3c3f41;
    color: #cc7832;
    font-weight: bold;
    font-size: 11px;
  }
  .choice-btn.correct-choice {
    background: #1a3a1a;
    border-color: #4a9a4a;
    color: #6fdf6f;
  }
  .choice-btn.wrong-choice {
    background: #3a1a1a;
    border-color: #9a4a4a;
    color: #df6f6f;
  }
  .statusbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 4px;
    min-height: 24px;
    padding: 3px 10px;
    border-top: 1px solid #202020;
    background: #3c3f41;
    color: #888;
    font-size: 10px;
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
    background: rgba(0, 0, 0, 0.65);
  }
  #overlay[hidden] { display: none; }
  .ov-box {
    max-width: 440px;
    width: 100%;
    padding: 18px 20px;
    border: 1px solid #55585a;
    border-radius: 6px;
    background: #3c3f41;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  }
  .ov-eyebrow {
    margin: 0 0 6px;
    color: #cc7832;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
  }
  .ov-title { margin: 0 0 8px; font-size: 20px; color: #eee; }
  .ov-title.fail { color: #df6f6f; }
  .ov-msg {
    margin: 0 0 16px;
    color: #a9b7c6;
    font-size: 13px;
    line-height: 1.5;
    white-space: pre-wrap;
  }
  .ov-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    width: 100%;
    padding: 8px 16px;
    border: 1px solid #55585a;
    border-radius: 4px;
    background: #4a4f52;
    color: #eee;
    font: bold 13px "Segoe UI", Arial, sans-serif;
    text-decoration: none;
    cursor: pointer;
  }
  .ov-btn:hover { border-color: #6a9fd8; background: #415e80; color: #fff; }

  @media (max-width: 768px) {
    .sidebar, .menu-bar .items, .toolbar { display: none; }
    pre.code {
      font-size: 12px;
      line-height: 1.5;
      padding: 10px 12px;
    }
    .mcq-panel {
      padding: 10px 10px 14px;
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
    .sidebar { width: clamp(220px, 17vw, 320px); min-width: clamp(220px, 17vw, 320px); }
    .editor-pane { min-height: 0; overflow-y: auto; }
    pre.code {
      flex: 1 1 auto;
      min-height: clamp(220px, 32vh, 440px);
      padding: clamp(14px, 1.2vw, 24px);
      font-size: clamp(13px, 0.78vw, 16px);
      line-height: 1.7;
    }
    .mcq-panel { padding: clamp(16px, 1.5vw, 28px); }
  }
`;
document.head.appendChild(style);

document.body.innerHTML = `<div class="ide"><div class="work" style="justify-content:center;align-items:center;flex:1;display:flex"><p>Loading…</p></div></div>`;

void (async () => {
    let q: Question;
    try {
        const questions = await getQuestions(DECADE);
        if (questions.length === 0) throw new Error("empty");
        q = questions[Math.floor(Math.random() * questions.length)]!;
    } catch {
        document.body.innerHTML = `<div class="ide"><div class="work">Failed to load. <a href="../..">Back</a></div></div>`;
        return;
    }
    const opts = answersOf(q);
    let correctIdx = -1;
    let explanation: string | null = null;

    const keys = ["A", "B", "C", "D"];

    document.body.innerHTML = `
  <div class="ide">
    <header class="menu-bar">
      <span class="mark" aria-hidden="true">IJ</span>
      <div class="items"><span>File</span><span>Edit</span><span>View</span><span>Navigate</span><span>Code</span><span>Run</span><span>Tools</span><span>Help</span></div>
      <div class="spacer"></div>
      <a href="../..">← Back to map</a>
    </header>
    <div class="toolbar">
      <span class="tb-btn" aria-hidden="true">🔨</span>
      <span class="tb-btn" aria-hidden="true">▶</span>
      <span class="tb-sep"></span>
      <span class="tb-sp"></span>
      <span class="era-lbl">JAVA 8–11 / KOTLIN · DARCULA</span>
    </div>
    <div class="work">
      <aside class="sidebar" aria-label="Project">
        <div class="panel-title">PROJECT <span>⌄</span></div>
        <div class="tree">
          <div class="trow"><span>▾</span><span>src</span></div>
          <div class="trow indent active"><span>▸</span><span>${q.id}</span></div>
        </div>
      </aside>
      <section class="editor-pane">
        <div class="tab-strip">
          <div class="file-tab"><span>${q.language}</span><span>${q.id}</span></div>
        </div>
        <div class="ed-hdr">
          <span>${q.language} · Darcula</span>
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
      </section>
    </div>
    <footer class="statusbar">
      <span>Ready · ${q.language}</span>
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
            ovEyeb.textContent = "CORRECT";
            ovTitle.textContent = "Correct!";
            ovTitle.className = "ov-title";
            ovMsg.textContent = `Streak: ${ns}`;
            ovAction.textContent = "Spin again →";
        } else {
            localStorage.setItem(STREAK_KEY, "0");
            ovEyeb.textContent = "WRONG";
            ovTitle.textContent = "Wrong answer.";
            ovTitle.className = "ov-title fail";
            const expl = explanation ? `\n\n${explanation}` : "";
            ovMsg.textContent = `Your streak was: ${streak}\nCorrect: ${opts[correctIdx]}${expl}`;
            ovAction.textContent = "Start over →";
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
        barEl.style.backgroundColor = t > 3 ? "#cc7832" : t > 1 ? "#cc8800" : "#cc2222";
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