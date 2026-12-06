import "../style.css";
import { getQuestions, answersOf, checkAnswer } from "../lib/quizApi.ts";
import type { Question, AnswerNumber } from "../lib/quizApi.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 2000;

// 2000s Swing Palette (for main wheel 2000s slice):
// Primary Gold/Amber: #d7953c / #b9802c | Swing Gray: #d4d0c8 | Java Blue: #164b82
export const ERA_2000_PALETTE = {
    primary: 0xd7953c,
    secondary: 0x164b82,
    surface: 0xd4d0c8,
};

const STREAK_KEY = "rusty-streak";
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "2000s — IDEs of Eras";

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: #c9c9c9;
    color: #202020;
    font: 12px/1.4 Tahoma, Arial, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }
  .ide {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    background: #ececec;
    border: 1px solid #888;
  }
  .title-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    padding: 4px 8px;
    border-bottom: 1px solid #aaa;
    background: linear-gradient(#f7f7f7, #dedede);
    color: #333;
  }
  .product-mark {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    border: 1px solid #8e642f;
    background: #d7953c;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
  }
  .wt {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 600;
  }
  .wc { display: flex; gap: 3px; margin-left: auto; }
  .wc span {
    display: grid;
    place-items: center;
    width: 22px;
    height: 18px;
    border: 1px solid #bbb;
    background: #eee;
    font-size: 11px;
  }
  .menu-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    min-height: 26px;
    padding: 3px 10px;
    border-bottom: 1px solid #aaa;
    background: #e8e8e8;
    color: #242424;
    font-size: 11px;
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 36px;
    padding: 4px 10px;
    border-bottom: 1px solid #a7a7a7;
    background: #d4d0c8;
  }
  .tb-left { display: flex; align-items: center; gap: 6px; }
  .tb-btn {
    display: grid;
    place-items: center;
    width: 28px;
    height: 26px;
    border: 1px solid #aaa;
    border-radius: 2px;
    background: linear-gradient(#fff, #e1e1e1);
    color: #333;
    font-size: 13px;
  }
  .tb-era { color: #555; font-size: 11px; font-weight: 600; }
  .tb-back a {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 0 6px;
    color: #164b82;
    font-weight: 700;
    text-decoration: none;
    font-size: 12px;
  }
  .tb-back a:hover { text-decoration: underline; }
  .work { display: flex; flex: 1; min-height: 0; }
  .sidebar {
    width: 220px;
    min-width: 220px;
    display: flex;
    flex-direction: column;
    border-right: 1px solid #aaa;
    background: #e8e8e8;
  }
  .panel-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 27px;
    padding: 0 9px;
    border-bottom: 1px solid #bbb;
    background: linear-gradient(#f6f6f6, #ddd);
    color: #333;
    font-size: 11px;
    font-weight: 700;
  }
  .tree { padding: 7px 0; font-size: 11px; color: #333; }
  .trow { display: flex; align-items: center; gap: 7px; height: 22px; padding: 0 9px; white-space: nowrap; }
  .trow.indent { padding-left: 24px; }
  .trow.active { background: #d8e6f5; }
  .ji {
    display: grid;
    place-items: center;
    width: 15px;
    height: 15px;
    border: 1px solid #977332;
    background: #e5c777;
    color: #473b1f;
    font: bold 9px Georgia, serif;
  }
  .editor {
    flex: 1;
    display: flex;
    flex-direction: column;
    background: #fff;
    min-width: 0;
  }
  .tab-strip {
    display: flex;
    align-items: stretch;
    height: 30px;
    border-bottom: 1px solid #aaa;
    background: #dedede;
  }
  .file-tab {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 0 12px;
    border-right: 1px solid #aaa;
    border-top: 2.5px solid #b9802c;
    background: #fff;
    color: #222;
    font-size: 11px;
    font-weight: 600;
  }
  .ed-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 12px;
    border-bottom: 1px solid #d8d8d8;
    background: #f7f7f7;
    color: #444;
    font-size: 12px;
  }
  .streak-badge {
    padding: 2px 8px;
    border: 1px solid #b9802c;
    border-radius: 2px;
    background: #fff8eb;
    color: #784b0c;
    font: bold 12px "Courier New", monospace;
  }
  .streak-badge.hot { background: #ffe8c2; color: #9c4700; }
  pre.code {
    margin: 0;
    padding: 12px 14px;
    font: 13px/1.6 "Courier New", Courier, monospace;
    white-space: pre;
    overflow-x: auto;
    tab-size: 4;
    background: #fff;
    color: #1c1c1c;
    border-bottom: 1px solid #e0e0e0;
  }
  .mcq-panel {
    padding: 14px 12px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .question {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: #222;
    line-height: 1.45;
  }
  .timer-wrap { display: flex; align-items: center; gap: 10px; }
  .live-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #e52424;
    box-shadow: 0 0 8px rgba(229, 36, 36, 0.7);
    animation: blink-fast 280ms steps(1) infinite;
    flex-shrink: 0;
  }
  .live-dot.stopped { animation: none; background: #bbb; box-shadow: none; }
  @keyframes blink-fast { 50% { opacity: 0.2; } }
  .timer-bar-wrap {
    flex: 1;
    height: 7px;
    background: rgba(0, 0, 0, 0.12);
    border-radius: 4px;
    overflow: hidden;
  }
  .timer-bar {
    height: 100%;
    width: 100%;
    border-radius: 4px;
    background: #164b82;
    transition: width 1s linear, background-color 0.25s ease;
  }
  .timer-count {
    font-size: 18px;
    font-weight: 700;
    min-width: 24px;
    text-align: right;
    color: #784b0c;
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
    border: 1px solid #999;
    border-radius: 3px;
    background: linear-gradient(#fff, #efefef);
    color: #202020;
    font: 13px/1.3 Tahoma, Arial, sans-serif;
    text-align: left;
    cursor: pointer;
    width: 100%;
  }
  .choice-btn:hover:not(:disabled) {
    border-color: #164b82;
    background: #edf4fc;
  }
  .choice-btn:active:not(:disabled) {
    transform: translateY(1px);
  }
  .choice-btn:disabled { cursor: default; }
  .choice-key {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    flex-shrink: 0;
    border: 1px solid #aaa;
    border-radius: 2px;
    background: #e8e8e8;
    color: #222;
    font: bold 11px "Courier New", monospace;
  }
  .choice-btn.correct-choice {
    background: #dff3df;
    border-color: #2f7d2f;
    color: #194d19;
    font-weight: 700;
  }
  .choice-btn.wrong-choice {
    background: #fde2e2;
    border-color: #b83232;
    color: #6e1717;
  }
  .statusbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-height: 24px;
    padding: 3px 10px;
    border-top: 1px solid #aaa;
    background: #d4d0c8;
    color: #333;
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
    background: rgba(0, 0, 0, 0.55);
  }
  #overlay[hidden] { display: none; }
  .ov-box {
    max-width: 440px;
    width: 100%;
    padding: 18px 20px;
    border: 1px solid #777;
    border-radius: 4px;
    background: #ededed;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  }
  .ov-eyebrow {
    margin: 0 0 6px;
    color: #805719;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
  }
  .ov-title { margin: 0 0 8px; font-size: 20px; color: #222; }
  .ov-title.fail { color: #a33; }
  .ov-msg {
    margin: 0 0 16px;
    color: #444;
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
    padding: 8px 14px;
    border: 1px solid #777;
    border-radius: 3px;
    background: linear-gradient(#fff, #ddd);
    color: #222;
    font: bold 13px Tahoma, Arial, sans-serif;
    text-decoration: none;
    cursor: pointer;
  }
  .ov-btn:hover { border-color: #164b82; background: #edf4fc; }

  @media (max-width: 768px) {
    .sidebar, .menu-bar, .wc, .tb-left { display: none; }
    .work { flex-direction: column; }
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
    .editor { min-height: 0; overflow-y: auto; }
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
    const className = q.code.match(/(?:class|public class)\s+(\w+)/)?.[1] ?? "Test";

    const keys = ["A", "B", "C", "D"];

    document.body.innerHTML = `
  <div class="ide">
    <header class="title-bar">
      <span class="product-mark" aria-hidden="true">IJ</span>
      <span class="wt">${className}.java — IntelliJ IDEA 5.0</span>
      <div class="wc" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
    </header>
    <nav class="menu-bar" aria-label="IDE menu">
      <span>File</span><span>Edit</span><span>View</span><span>Navigate</span><span>Code</span>
      <span>Analyze</span><span>Refactor</span><span>Build</span><span>Run</span><span>Help</span>
    </nav>
    <div class="toolbar">
      <div class="tb-left">
        <span class="tb-btn" aria-hidden="true">📂</span>
        <span class="tb-btn" aria-hidden="true">▣</span>
        <span class="tb-btn" aria-hidden="true">▶</span>
      </div>
      <span class="tb-era">JAVA 1.4–1.5 · SWING</span>
      <span class="tb-back"><a href="../..">← Back to map</a></span>
    </div>
    <div class="work">
      <aside class="sidebar" aria-label="Project">
        <div class="panel-title">PROJECT <span>⌄</span></div>
        <div class="tree">
          <div class="trow"><span>▾</span><span>IdeaProject</span></div>
          <div class="trow indent"><span>▾</span><span>src</span></div>
          <div class="trow indent active"><span class="ji">J</span><span>${className}.java</span></div>
        </div>
      </aside>
      <section class="editor">
        <div class="tab-strip">
          <div class="file-tab"><span class="ji">J</span><span>${className}.java</span></div>
        </div>
        <div class="ed-hdr">
          <strong>${q.language}</strong>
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
      <span>Ready · Java 1.4</span>
      <span>${q.id}</span>
      <span>Windows / Swing</span>
    </footer>
  </div>
  <div id="overlay" hidden>
    <div class="ov-box">
      <p class="ov-eyebrow" id="ov-eyebrow">CHALLENGE RESULT</p>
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
            ovEyeb.textContent = "COMPILE SUCCESSFUL";
            ovTitle.textContent = "Correct!";
            ovTitle.className = "ov-title";
            ovMsg.textContent = `Streak: ${ns}`;
            ovAction.textContent = "Spin again →";
        } else {
            localStorage.setItem(STREAK_KEY, "0");
            ovEyeb.textContent = "WRONG ANSWER";
            ovTitle.textContent = "Not quite.";
            ovTitle.className = "ov-title fail";
            const expl = explanation ? `\n\n${explanation}` : "";
            ovMsg.textContent = `Your streak was: ${streak}\nCorrect answer: ${opts[correctIdx]}${expl}`;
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
        barEl.style.backgroundColor = t > 3 ? "#164b82" : t > 1 ? "#cc8800" : "#cc2222";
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