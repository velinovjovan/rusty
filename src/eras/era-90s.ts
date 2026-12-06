import "../style.css";
import { getQuestions, answersOf, checkAnswer } from "../lib/quizApi.ts";
import type { Question, AnswerNumber } from "../lib/quizApi.ts";
import { showGameOver } from "../gameover.ts";
import { pushAnswer, clearAnswers } from "../lib/gameSession.ts";

const DECADE = 1990;

// 1990s Unix Green Palette (for main wheel 1990s slice):
// Phosphor Green: #33ff33 | Bright Green: #55ff55 | Dark Forest: #004400
export const ERA_1990_PALETTE = {
    primary: 0x33ff33,
    secondary: 0x55ff55,
    surface: 0x004400,
};

const STREAK_KEY = "rusty-streak";
const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");
if (streak === 0) clearAnswers();

document.title = "1990s — IDEs of Eras";

function escHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-height: 100dvh;
    background: #000;
    color: #33ff33;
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
      rgba(0, 30, 0, 0.2) 3px,
      rgba(0, 30, 0, 0.2) 4px
    );
  }
  body::after {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 9;
    background: radial-gradient(ellipse at center, transparent 60%, rgba(0, 0, 0, 0.5) 100%);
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
    border-bottom: 1px solid #004400;
    background: #001100;
    color: #55ff55;
    font-size: 11px;
  }
  .hdr-mark {
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    border: 1px solid #22aa22;
    color: #55ff55;
    font-weight: bold;
    font-size: 10px;
  }
  .hdr-era {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .hdr-streak { white-space: nowrap; color: #22aa22; font-weight: bold; }
  .hdr-streak.hot { color: #ffff00; }
  .terminal-banner {
    padding: 7px 14px 2px;
    color: #22aa22;
    font-size: 11px;
  }
  .prompt-line {
    padding: 2px 14px 8px;
    color: #33ff33;
    font-size: 11px;
  }
  .workspace {
    flex: 1;
    display: flex;
    flex-direction: row;
    min-height: 0;
    overflow: hidden;
  }
  .unix-sidebar {
    width: 220px;
    min-width: 220px;
    flex-shrink: 0;
    border-right: 1px solid #004400;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    overflow-y: auto;
    color: #22aa22;
    font-size: 11px;
    font-family: "Courier New", Consolas, monospace;
  }
  .unix-prompt {
    color: #55ff55;
    margin-top: 8px;
  }
  .unix-prompt:first-child { margin-top: 0; }
  .unix-ls-line { color: #33ff33; padding-left: 2px; }
  .unix-ls-line.dir { color: #55ff55; font-weight: bold; }
  .unix-ls-line.exe { color: #33ff33; }
  .unix-sb-section {
    color: #55ff55;
    margin-top: 10px;
    border-bottom: 1px solid #004400;
    padding-bottom: 2px;
    font-size: 10px;
    letter-spacing: 0.06em;
  }
  .unix-sb-section:first-child { margin-top: 0; }
  .unix-sb-row {
    display: flex;
    gap: 6px;
  }
  .unix-sb-row span:first-child { color: #22aa22; min-width: 52px; opacity: 0.7; }
  .unix-sb-row span:last-child { color: #33ff33; word-break: break-all; }
  .unix-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 8px 24px 18px;
    gap: 10px;
    overflow-y: auto;
  }
  .lang-bar {
    margin: 0;
    color: #22aa22;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .question {
    margin: 0;
    color: #55ff55;
    font-size: 13.5px;
    font-weight: bold;
    line-height: 1.45;
  }
  pre.code {
    margin: 0;
    padding: 12px 14px;
    border: 1px solid #004400;
    background: #001a00;
    color: #33ff33;
    font: 12.5px/1.6 "Courier New", Consolas, monospace;
    white-space: pre;
    overflow-x: auto;
    tab-size: 4;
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
    background: rgba(51, 255, 51, 0.14);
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
    color: #33ff33;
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
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid #004400;
    background: #001a00;
    color: #33ff33;
    font: 12.5px/1.3 "Courier New", Consolas, monospace;
    text-align: left;
    cursor: pointer;
  }
  .choice-btn:hover:not(:disabled) {
    background: #003300;
    border-color: #55ff55;
    color: #55ff55;
  }
  .choice-btn:active:not(:disabled) { transform: translateY(1px); }
  .choice-btn:disabled { cursor: default; }
  .choice-key {
    display: grid;
    place-items: center;
    min-width: 28px;
    color: #55ff55;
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
    background: #220000;
    border-color: #ff4444;
    color: #ff4444;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-top: 1px solid #004400;
    background: #001100;
    color: #22aa22;
    font-size: 10px;
    margin-top: auto;
  }
  .foot a {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    color: #55ff55;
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
    background: rgba(0, 0, 0, 0.88);
  }
  #overlay[hidden] { display: none; }
  .ov-box {
    max-width: 480px;
    width: 100%;
    padding: 20px 22px;
    border: 1px solid #22aa22;
    background: #001100;
    text-align: center;
  }
  .ov-title {
    font-size: 19px;
    font-weight: bold;
    margin-bottom: 10px;
  }
  .ov-title.success { color: #55ff55; }
  .ov-title.fail { color: #ff4444; }
  .ov-msg {
    color: #33ff33;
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
    border: 1px solid #22aa22;
    background: #002200;
    color: #55ff55;
    font: bold 12px "Courier New", monospace;
    text-decoration: none;
    cursor: pointer;
  }
  .ov-btn:hover { background: #003300; }

  @media (max-width: 768px) {
    .unix-sidebar { display: none; }
    .unix-main { padding: 8px 12px 16px; }
    pre.code {
      font-size: 12px;
      line-height: 1.5;
      padding: 10px;
    }
    .choices {
      grid-template-columns: 1fr;
      gap: 7px;
    }
  }
  @media (min-width: 769px) {
    html, body { width: 100%; height: 100%; overflow: hidden; }
    .shell { width: 100%; height: 100dvh; min-height: 100dvh; }
    .unix-sidebar { width: clamp(220px, 17vw, 320px); min-width: clamp(220px, 17vw, 320px); }
    .unix-main { padding-inline: clamp(24px, 2vw, 44px); }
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

    const labels = ["[1]", "[2]", "[3]", "[4]"];

    document.body.innerHTML = `
  <div class="shell">
    <header class="hdr">
      <span class="hdr-mark" aria-hidden="true">$</span>
      <span class="hdr-era">1990s UNIX · ${q.language}</span>
      <span class="hdr-streak${streak > 0 ? " hot" : ""}">STREAK: ${streak}</span>
    </header>
    <div class="prompt-line">$ cat ${q.id}.c</div>
    <div class="workspace">
        <aside class="unix-sidebar" aria-hidden="true">
          <span class="unix-prompt">user@unix:~$&nbsp;ls -la</span>
          <span class="unix-ls-line">total 48</span>
          <span class="unix-ls-line dir">drwxr-xr-x  .</span>
          <span class="unix-ls-line dir">drwxr-xr-x  ..</span>
          <span class="unix-ls-line exe">-rw-r--r--  source.c</span>
          <span class="unix-ls-line">-rw-r--r--  Makefile</span>
          <span class="unix-ls-line">-rw-r--r--  output.txt</span>
          <span class="unix-ls-line">-rw-------  core</span>
          <span class="unix-prompt">user@unix:~$&nbsp;uname -a</span>
          <span class="unix-ls-line">Linux 2.4.0</span>
          <span class="unix-ls-line">SMP i686</span>
          <div class="unix-sb-section">CHALLENGE</div>
          <div class="unix-sb-row"><span>Era</span><span>1990s</span></div>
          <div class="unix-sb-row"><span>Lang</span><span>${q.language.split(' ')[0]!}</span></div>
          <div class="unix-sb-row"><span>File</span><span>src_${q.id}.c</span></div>
          <div class="unix-sb-row"><span>Streak</span><span>${streak}</span></div>
        </aside>
        <main class="unix-main">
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
      <span>vi · cc · make</span>
      <a href="../..">$ cd ..</a>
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
            ovTitle.textContent = "$ echo CORRECT";
            ovTitle.className = "ov-title success";
            ovMsg.textContent = `Streak: ${ns}`;
            ovAction.textContent = "spin again →";
        } else {
            localStorage.setItem(STREAK_KEY, "0");
            ovTitle.textContent = "$ echo WRONG";
            ovTitle.className = "ov-title fail";
            const expl = explanation ? `\n\n${explanation}` : "";
            ovMsg.textContent = `Your streak was: ${streak}\nCorrect: ${opts[correctIdx]}${expl}`;
            ovAction.textContent = "start over →";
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