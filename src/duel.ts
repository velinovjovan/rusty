import {
    ensureGuest, joinDuo, waitForMatch, getDuoMatch, getDuoQuestions,
    submitDuoAnswer, subscribeToDuoMatch, claimDuoTimeout, duoView, DuoError,
} from "./lib/duoApi.ts";
import type { DuoView } from "./lib/duoApi.ts";
import { checkAnswer } from "./lib/quizApi.ts";
import type { Question, AnswerNumber } from "./lib/quizApi.ts";

// ── state ──────────────────────────────────────────────────────────────────

const VISIBLE_QUESTIONS = 10;
const QUESTION_TIME = 20;

let myUserId = "";
let matchId = 0;
let questions: Question[] = [];
let currentQIdx = 0;
let liveView: DuoView | null = null;
let matchFinished = false;
let unsubMatch: (() => void) | null = null;
let timeoutInterval: ReturnType<typeof setInterval> | null = null;
let questionTimer: ReturnType<typeof setInterval> | null = null;

function stopQuestionTimer(): void {
    if (questionTimer !== null) { clearInterval(questionTimer); questionTimer = null; }
}

function cleanup(): void {
    matchFinished = false;
    stopQuestionTimer();
    unsubMatch?.(); unsubMatch = null;
    if (timeoutInterval !== null) { clearInterval(timeoutInterval); timeoutInterval = null; }
    document.body.className = "";
}

function root(): HTMLElement { return document.getElementById("root")!; }
function esc(s: string): string {
    return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
function short(s: string, n = 11): string { return s.length > n ? s.slice(0, n - 1) + "…" : s; }

// ── era theming ────────────────────────────────────────────────────────────

type EraTheme = { accent: string; codeBg: string; codeBorder: string; codeColor: string };
const ERA_THEMES: Record<number, EraTheme> = {
    1970: { accent: "#ffb000", codeBg: "rgba(8,10,7,.88)",   codeBorder: "#3a2c10", codeColor: "#ffb000" },
    1980: { accent: "#ffff55", codeBg: "rgba(0,0,120,.75)",  codeBorder: "#5555ff", codeColor: "#ffffff" },
    1990: { accent: "#33ff33", codeBg: "rgba(0,20,0,.88)",   codeBorder: "#004400", codeColor: "#33ff33" },
    2000: { accent: "#d7953c", codeBg: "rgba(240,236,224,.07)", codeBorder: "#c4bfb8", codeColor: "#333" },
    2010: { accent: "#cc7832", codeBg: "rgba(26,26,26,.88)", codeBorder: "#3c3f41", codeColor: "#a9b7c6" },
    2020: { accent: "#b69cff", codeBg: "rgba(14,15,18,.88)", codeBorder: "#3c3f41", codeColor: "#dfe1e5" },
    2030: { accent: "#00d4ff", codeBg: "rgba(2,14,20,.88)",  codeBorder: "#12667d", codeColor: "#c9e6ef" },
};
function eraTheme(decade: number): EraTheme {
    return ERA_THEMES[decade] ?? { accent: "#7aa2f7", codeBg: "rgba(0,0,0,.55)", codeBorder: "rgba(122,162,247,.14)", codeColor: "#9ec8e0" };
}

function eraChrome(decade: number, language: string): string {
    const l = esc(language);
    switch (decade) {
        case 1970: return `❯ ${l.toUpperCase()} — UNIX V6 TTY`;
        case 1980: return `╔═[ ${l.toUpperCase()} ]══════════════╗`;
        case 1990: return `$ vi challenge.${l}`;
        case 2000: return `${l} — IntelliJ IDEA 5.0`;
        case 2010: return `${l} — IntelliJ IDEA Darcula`;
        case 2020: return `${l} — JetBrains New UI`;
        case 2030: return `✦ AI Studio — ${l}`;
        default:   return l;
    }
}

// ── screens ────────────────────────────────────────────────────────────────

function showNameScreen(errorMsg = ""): void {
    cleanup();
    root().innerHTML = `
      <div class="screen center">
        <div class="card">
          <div class="brand-tag">◈ RUSTY? — DUEL</div>
          <h1 class="screen-title red">◈ DUEL</h1>
          <p class="subtitle">Race another player on the same code challenges. Most correct answers wins.</p>
          ${errorMsg ? `<p class="error-msg">${esc(errorMsg)}</p>` : ""}
          <div class="field-wrap">
            <label class="field-label" for="name-inp">Your name</label>
            <input class="text-input" id="name-inp" type="text" placeholder="Enter your name…"
              maxlength="24" autocomplete="off" spellcheck="false" enterkeyhint="go" />
          </div>
          <button class="btn btn-duel" id="find-btn" disabled>Find Opponent →</button>
          <a href="/" class="link-btn">← Back to Home</a>
        </div>
      </div>`;

    const inp = root().querySelector<HTMLInputElement>("#name-inp")!;
    const btn = root().querySelector<HTMLButtonElement>("#find-btn")!;
    inp.addEventListener("input", () => { btn.disabled = inp.value.trim().length === 0; });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !btn.disabled) btn.click(); });
    btn.addEventListener("click", async () => {
        const name = inp.value.trim();
        if (!name) return;
        btn.disabled = true; inp.disabled = true;
        btn.textContent = "Connecting…";
        try { await startDuo(name); }
        catch (e) {
            console.error("[duel] startDuo failed:", e);
            showNameScreen(e instanceof DuoError ? e.message : "Could not connect. Try again.");
        }
    });
    setTimeout(() => inp.focus(), 60);
}

async function startDuo(name: string): Promise<void> {
    const j = await joinDuo(name);
    if (j.status === "matched") {
        await enterMatch(j.match_id);
    } else {
        showWaitingScreen(name, j.queue_id);
    }
}

function showWaitingScreen(name: string, queueId: number): void {
    root().innerHTML = `
      <div class="screen center">
        <div class="card">
          <div class="brand-tag">WAITING ROOM</div>
          <div class="pulse-ring">◈</div>
          <h2 class="screen-title" style="font-size:1.4rem">Finding opponent…</h2>
          <p class="subtitle">Playing as <strong style="color:#eef4ff">${esc(name)}</strong></p>
          <p class="subtitle muted" id="wait-status">Searching…</p>
          <button class="btn btn-ghost" id="cancel-btn">Cancel</button>
        </div>
      </div>`;

    const { cancel } = waitForMatch(queueId, {
        onMatched: (mid) => void enterMatch(mid),
        onExpired: () => void startDuo(name),
    });

    root().querySelector<HTMLButtonElement>("#cancel-btn")!.addEventListener("click", async () => {
        cleanup();
        try {
            const r = await cancel();
            if (!r.cancelled && r.match_id) { await enterMatch(r.match_id); }
            else { window.location.href = "/"; }
        } catch { window.location.href = "/"; }
    });
}

async function enterMatch(mid: number): Promise<void> {
    matchId = mid;
    cleanup();
    root().innerHTML = `<div class="screen center"><div class="card"><p class="subtitle">Match found — loading…</p></div></div>`;

    const [match, qs] = await Promise.all([getDuoMatch(mid), getDuoQuestions(mid)]);
    questions = qs;
    liveView = duoView(match, myUserId);

    unsubMatch = subscribeToDuoMatch(mid, (m) => {
        liveView = duoView(m, myUserId);
        onMatchUpdate(liveView);
    });

    showCountdown(liveView.opponentName);
}

function showCountdown(opponentName: string): void {
    let n = 5;
    const render = (count: number) => {
        root().innerHTML = `
          <div class="screen center">
            <div class="card">
              <div class="brand-tag">MATCH FOUND</div>
              <p class="vs-label">VS</p>
              <p class="opp-name">${esc(opponentName)}</p>
              <div class="countdown-num">${count}</div>
              <p class="subtitle">Get ready!</p>
            </div>
          </div>`;
    };
    render(n);
    const t = setInterval(() => {
        n--;
        if (n <= 0) {
            clearInterval(t);
            currentQIdx = 0;
            showQuestion();
        } else {
            render(n);
        }
    }, 1000);
}

function topbarHTML(v: DuoView, qIdx: number, displayTotal: number): string {
    return `
      <div class="duel-topbar" id="duel-topbar">
        <div class="p-score me">${esc(short(v.myName))}: ${v.myCorrect}✓</div>
        <div class="q-counter">Q ${qIdx + 1} / ${displayTotal}</div>
        <div class="p-score opp">${v.opponentCorrect}✓ :${esc(short(v.opponentName))}</div>
      </div>`;
}

function showQuestion(): void {
    if (matchFinished) return;
    const displayTotal = Math.min(questions.length, VISIBLE_QUESTIONS);
    if (currentQIdx >= displayTotal) { void finishMyQuestions(); return; }

    const q = questions[currentQIdx]!;
    const v = liveView!;
    const opts = [q.answer_1, q.answer_2, q.answer_3, q.answer_4];
    const keys = ["A", "B", "C", "D"];
    const th = eraTheme(q.decade);

    document.body.className = `era-${q.decade}`;

    root().innerHTML = `
      ${topbarHTML(v, currentQIdx, displayTotal)}
      <div class="timer-row">
        <div class="timer-track">
          <div class="timer-fill" id="timer-fill" style="background:${th.accent}"></div>
        </div>
        <div class="timer-count" id="timer-count" style="color:${th.accent}">${QUESTION_TIME}</div>
      </div>
      <div class="q-body">
        <div class="ide-chrome">${eraChrome(q.decade, q.language)}</div>
        <pre class="code-block" style="background:${th.codeBg};border-color:${th.codeBorder};color:${th.codeColor}">${esc(q.code)}</pre>
        <p class="q-text">${esc(q.question_text)}</p>
        <div class="choices">
          ${opts.map((opt, i) => `
            <button class="choice-btn" data-idx="${i + 1}" style="--hover:${th.accent}22;--hover-border:${th.accent}">
              <span class="choice-key">${keys[i]!}</span>
              <span class="choice-text">${esc(opt)}</span>
              <span class="answer-state"></span>
            </button>`).join("")}
        </div>
        <div id="expl" class="explanation hidden"></div>
      </div>`;

    root().querySelectorAll<HTMLButtonElement>(".choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const raw = Number(btn.dataset["idx"]);
            if (raw < 1 || raw > 4 || !Number.isInteger(raw)) return;
            void handleAnswer(raw as AnswerNumber, q);
        });
    });

    startQuestionTimer(q);
}

function startQuestionTimer(q: Question): void {
    stopQuestionTimer();
    let timeLeft = QUESTION_TIME;
    questionTimer = setInterval(() => {
        timeLeft--;
        const fill = document.getElementById("timer-fill");
        const count = document.getElementById("timer-count");
        if (fill) fill.style.width = `${(timeLeft / QUESTION_TIME) * 100}%`;
        if (count) count.textContent = String(timeLeft);
        if (timeLeft <= 0) {
            stopQuestionTimer();
            void handleTimeout(q);
        }
    }, 1000);
}

function markChoice(btn: HTMLButtonElement | undefined, state: "correct" | "wrong"): void {
    if (!btn) return;
    btn.classList.add(state);
    btn.querySelector<HTMLElement>(".answer-state")!.textContent =
        state === "correct" ? "✓ CORRECT" : "✕ YOUR ANSWER";
}

async function handleTimeout(q: Question): Promise<void> {
    if (matchFinished) return;
    const btns = Array.from(root().querySelectorAll<HTMLButtonElement>(".choice-btn"));
    btns.forEach((b) => { b.disabled = true; });
    try {
        const r = await submitDuoAnswer(matchId, q.id, 1 as AnswerNumber);
        markChoice(btns[r.correct_answer - 1], "correct");
    } catch { /* ignore */ }
    setTimeout(() => { if (!matchFinished) advanceQuestion(); }, 900);
}

async function handleAnswer(chosen: AnswerNumber, q: Question): Promise<void> {
    if (matchFinished) return;
    stopQuestionTimer();

    const btns = Array.from(root().querySelectorAll<HTMLButtonElement>(".choice-btn"));
    btns.forEach((b) => { b.disabled = true; });

    let result: Awaited<ReturnType<typeof submitDuoAnswer>>;
    try {
        result = await submitDuoAnswer(matchId, q.id, chosen);
    } catch (e) {
        if (e instanceof DuoError && e.code === "23505") {
            try { const m = await getDuoMatch(matchId); liveView = duoView(m, myUserId); } catch { /* ignore */ }
            advanceQuestion();
            return;
        }
        // Network error — re-enable and restart timer so player can retry
        btns.forEach((b) => { b.disabled = false; });
        startQuestionTimer(q);
        return;
    }

    const correctIdx = result.correct_answer;
    btns.forEach((b) => {
        const idx = Number(b.dataset["idx"]) as AnswerNumber;
        if (idx === correctIdx) markChoice(b, "correct");
        else if (idx === chosen && !result.correct) markChoice(b, "wrong");
    });

    // submitDuoAnswer already decided correct/wrong server-side; this second
    // call only fetches the explanation text (also server-checked, so it's
    // never present in the question payload before the player answers).
    try {
        const { explanation } = await checkAnswer(q.id, chosen);
        if (explanation) {
            const el = root().querySelector<HTMLElement>("#expl")!;
            el.textContent = explanation;
            el.classList.remove("hidden");
        }
    } catch { /* explanation is a nice-to-have; ignore failures */ }

    setTimeout(() => { if (!matchFinished) advanceQuestion(); }, 1500);
}

function advanceQuestion(): void {
    if (matchFinished) return;
    currentQIdx++;
    const displayTotal = Math.min(questions.length, VISIBLE_QUESTIONS);
    if (currentQIdx >= displayTotal) void finishMyQuestions();
    else showQuestion();
}

async function finishMyQuestions(): Promise<void> {
    if (matchFinished) return;
    // Auto-submit any DB questions beyond our visible 10 (server needs all answered to close the match)
    const remaining = questions.slice(VISIBLE_QUESTIONS);
    if (remaining.length > 0) {
        await Promise.allSettled(
            remaining.map((q) => submitDuoAnswer(matchId, q.id, 1 as AnswerNumber)),
        );
    }
    if (!matchFinished) showWaitingOpponent();
}

function progressRowsHTML(v: DuoView): string {
    const cap = VISIBLE_QUESTIONS;
    const myAns  = Math.min(v.myAnswered,       cap);
    const oppAns = Math.min(v.opponentAnswered,  cap);
    const myCorrect = Math.min(v.myCorrect, cap);
    const oppCorrect = Math.min(v.opponentCorrect, cap);
    const myPct  = (myAns  / cap) * 100;
    const oppPct = (oppAns / cap) * 100;
    return `
      <div class="p-row">
        <span class="p-name me">${esc(short(v.myName, 14))}</span>
        <div class="p-track"><div class="p-fill me" style="width:${myPct}%"></div></div>
        <span class="p-cnt">${myCorrect}✓ / ${myAns}</span>
      </div>
      <div class="p-row">
        <span class="p-name opp">${esc(short(v.opponentName, 14))}</span>
        <div class="p-track"><div class="p-fill opp" style="width:${oppPct}%"></div></div>
        <span class="p-cnt">${oppCorrect}✓ / ${oppAns}</span>
      </div>`;
}

function showWaitingOpponent(): void {
    document.body.className = "";
    const v = liveView!;
    root().innerHTML = `
      <div class="screen center">
        <div class="card">
          <div class="brand-tag">ALL DONE</div>
          <div class="pulse-ring opp">⏳</div>
          <h2 class="screen-title" style="font-size:1.3rem">Waiting for<br>${esc(v.opponentName)}…</h2>
          <div class="prog-section" id="prog">${progressRowsHTML(v)}</div>
        </div>
      </div>`;

    timeoutInterval = setInterval(async () => {
        try { await claimDuoTimeout(matchId); }
        catch { /* result arrives via subscription */ }
    }, 10_000);
}

function onMatchUpdate(v: DuoView): void {
    // Update topbar during question screen
    const topbar = root().querySelector<HTMLElement>("#duel-topbar");
    if (topbar) {
        topbar.querySelector<HTMLElement>(".p-score.me")!.textContent =
            `${short(v.myName)}: ${v.myCorrect}✓`;
        topbar.querySelector<HTMLElement>(".p-score.opp")!.textContent =
            `${v.opponentCorrect}✓ :${short(v.opponentName)}`;
    }

    // Update progress during waiting-opponent screen
    const prog = root().querySelector<HTMLElement>("#prog");
    if (prog) prog.innerHTML = progressRowsHTML(v);

    // Show result when match finishes — guard so a subscription firing mid-question
    // can't race against advanceQuestion() callbacks
    if (v.outcome !== null && !matchFinished) {
        matchFinished = true;
        stopQuestionTimer();
        if (timeoutInterval !== null) { clearInterval(timeoutInterval); timeoutInterval = null; }
        showResult(v);
    }
}

function showResult(v: DuoView): void {
    cleanup();
    const { outcome } = v;
    const displayTotal = VISIBLE_QUESTIONS;

    let icon: string;
    let verdict: string;
    let cls: string;
    let brandTag: string;
    if (outcome === "won") {
        icon = "🏆"; verdict = "YOU WON!"; cls = "won"; brandTag = "VICTORY";
    } else if (outcome === "lost") {
        icon = "⚡"; verdict = "YOU LOST."; cls = "lost"; brandTag = "DUEL OVER";
    } else {
        icon = "🤝"; verdict = "IT'S A DRAW."; cls = "draw"; brandTag = "DRAW";
    }

    root().innerHTML = `
      <div class="screen center">
        <div class="card${outcome === "draw" ? " card-draw" : ""}">
          <div class="brand-tag">${brandTag}</div>
          <div class="result-icon">${icon}</div>
          <h1 class="result-verdict ${cls}">${verdict}</h1>
          <div class="score-table">
            <div class="score-row">
              <span class="sname" style="color:#fc315d">${esc(v.myName)}</span>
              <span class="sval">${Math.min(v.myCorrect, displayTotal)} / ${displayTotal} correct</span>
            </div>
            <div class="score-row">
              <span class="sname" style="color:#7dcfff">${esc(v.opponentName)}</span>
              <span class="sval">${Math.min(v.opponentCorrect, displayTotal)} / ${displayTotal} correct</span>
            </div>
          </div>
          <a href="/" class="btn btn-duel" style="text-decoration:none;text-align:center">← Back to Home</a>
        </div>
      </div>`;
}

// ── styles ─────────────────────────────────────────────────────────────────

const CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}

body{
  font-family:'JetBrains Mono',monospace;
  background:#091326;color:#eef4ff;
  min-height:100dvh;overflow-x:hidden;
}

body::before{
  content:'';position:fixed;inset:0;
  background-image:
    linear-gradient(rgba(29,53,87,.18)1px,transparent 1px),
    linear-gradient(90deg,rgba(29,53,87,.18)1px,transparent 1px);
  background-size:48px 48px;pointer-events:none;z-index:0;
}

#root{position:relative;z-index:1;}

/* ── screens ── */
.screen{min-height:100dvh;display:flex;flex-direction:column;}
.screen.center{align-items:center;justify-content:center;padding:24px 16px;}

/* ── card ── */
.card{
  width:100%;max-width:440px;
  background:rgba(9,19,38,.97);
  border:1.5px solid rgba(122,162,247,.18);
  border-radius:14px;padding:36px 24px;
  display:flex;flex-direction:column;align-items:center;gap:20px;text-align:center;
}

.brand-tag{font-size:10px;font-weight:700;letter-spacing:3px;color:#334e6e;text-transform:uppercase;}

.screen-title{
  font-size:clamp(1.6rem,5vw,2.4rem);
  font-weight:700;letter-spacing:-1px;color:#eef4ff;line-height:1.1;
}
.screen-title.red{color:#fc315d;text-shadow:0 0 30px rgba(252,49,93,.35);}

.subtitle{font-size:12px;color:#4a6fa5;line-height:1.65;max-width:320px;}
.subtitle.muted{color:#2a3f5a;}

.error-msg{color:#fc315d;font-size:11px;line-height:1.6;}

/* ── field ── */
.field-wrap{width:100%;display:flex;flex-direction:column;gap:7px;text-align:left;}
.field-label{font-size:10px;font-weight:700;letter-spacing:2px;color:#4a6fa5;text-transform:uppercase;}
.text-input{
  width:100%;padding:14px 16px;
  background:rgba(29,53,87,.3);
  border:1px solid rgba(122,162,247,.2);
  border-radius:8px;color:#eef4ff;
  font:15px 'JetBrains Mono',monospace;
  outline:none;transition:border-color .2s,box-shadow .2s;
}
.text-input::placeholder{color:#2a3f5a;}
.text-input:focus{border-color:#fc315d;box-shadow:0 0 0 3px rgba(252,49,93,.12);}

/* ── buttons ── */
.btn{
  width:100%;min-height:52px;padding:14px 20px;
  border-radius:10px;border:1.5px solid;
  font:700 13px 'JetBrains Mono',monospace;
  letter-spacing:.06em;cursor:pointer;
  transition:background .15s,color .15s,box-shadow .15s;
  display:flex;align-items:center;justify-content:center;gap:8px;
}
.btn-duel{background:rgba(252,49,93,.1);border-color:#fc315d;color:#fc315d;}
.btn-duel:hover:not(:disabled){
  background:rgba(252,49,93,.2);color:#fff;
  box-shadow:0 0 24px rgba(252,49,93,.25);
}
.btn-duel:disabled{opacity:.35;cursor:default;}

.btn-ghost{
  background:none;border-color:rgba(122,162,247,.2);
  color:#4a6fa5;font-size:11px;min-height:40px;
}
.btn-ghost:hover{color:#7dcfff;border-color:rgba(125,207,255,.3);}

.link-btn{
  background:none;border:none;color:#2a3f5a;
  font:11px 'JetBrains Mono',monospace;
  cursor:pointer;text-decoration:none;
  padding:4px 0;letter-spacing:.06em;
  transition:color .15s;
}
.link-btn:hover{color:#7dcfff;}

/* ── waiting animation ── */
.pulse-ring{
  width:64px;height:64px;border-radius:50%;
  border:2px solid #fc315d;
  box-shadow:0 0 20px rgba(252,49,93,.3);
  animation:pulse 1.6s ease-in-out infinite;
  display:flex;align-items:center;justify-content:center;
  font-size:24px;color:#fc315d;
}
.pulse-ring.opp{border-color:#7dcfff;box-shadow:0 0 20px rgba(125,207,255,.3);color:#7dcfff;}
@keyframes pulse{0%,100%{transform:scale(1);opacity:1;}50%{transform:scale(1.08);opacity:.7;}}

/* ── countdown ── */
.vs-label{font-size:11px;letter-spacing:3px;color:#4a6fa5;text-transform:uppercase;}
.opp-name{font-size:1.5rem;font-weight:700;color:#7dcfff;}
.countdown-num{
  font-size:7rem;font-weight:700;color:#fc315d;line-height:1;
  text-shadow:0 0 48px rgba(252,49,93,.5);
  animation:pop .3s ease-out;
}
@keyframes pop{from{transform:scale(1.35);opacity:0;}to{transform:scale(1);opacity:1;}}

/* ── timer ── */
.timer-row{
  display:flex;align-items:center;gap:10px;
  padding:6px 16px;
  background:rgba(9,19,38,.92);
  border-bottom:1px solid rgba(122,162,247,.07);
  position:sticky;top:48px;z-index:19;
}
.timer-track{flex:1;height:5px;background:rgba(255,255,255,.07);border-radius:3px;overflow:hidden;}
.timer-fill{height:100%;border-radius:3px;width:100%;transition:width 1s linear;}
.timer-count{font-size:16px;font-weight:700;min-width:22px;text-align:right;}

/* ── topbar ── */
.duel-topbar{
  position:sticky;top:0;z-index:20;
  background:rgba(9,19,38,.97);
  border-bottom:1px solid rgba(122,162,247,.15);
  padding:10px 16px;
  display:grid;grid-template-columns:1fr auto 1fr;
  gap:6px;align-items:center;
  -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
}
.p-score{font-size:11px;font-weight:700;letter-spacing:.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.p-score.me{color:#fc315d;text-align:left;}
.p-score.opp{color:#7dcfff;text-align:right;}
.q-counter{font-size:10px;font-weight:700;color:#334e6e;letter-spacing:1px;white-space:nowrap;text-align:center;}

/* ── question body ── */
.q-body{padding:14px 16px 32px;max-width:640px;margin:0 auto;width:100%;display:flex;flex-direction:column;gap:12px;}

.lang-tag{font-size:9px;font-weight:700;letter-spacing:2px;color:#4a6fa5;text-transform:uppercase;}

pre.code-block{
  padding:14px 16px;
  background:rgba(0,0,0,.55);
  border:1px solid rgba(122,162,247,.14);
  border-radius:8px;
  color:#9ec8e0;
  font:13px/1.65 'JetBrains Mono',monospace;
  white-space:pre;overflow-x:auto;tab-size:4;
}

.q-text{font-size:14px;font-weight:700;color:#eef4ff;line-height:1.5;}

.choices{display:flex;flex-direction:column;gap:8px;}
.choice-btn{
  display:flex;align-items:flex-start;gap:12px;
  min-height:54px;padding:12px 14px;
  border:1px solid rgba(122,162,247,.18);
  border-radius:10px;
  background:rgba(9,19,38,.8);
  color:#c8d4e8;
  font:13px/1.4 'JetBrains Mono',monospace;
  text-align:left;cursor:pointer;width:100%;
  transition:border-color .12s,background .12s;
  -webkit-tap-highlight-color:transparent;
}
.choice-btn:hover:not(:disabled){
  border-color:var(--hover-border,rgba(122,162,247,.35));
  background:var(--hover,rgba(29,53,87,.35));color:#eef4ff;
}
.choice-btn:disabled{cursor:default;}
.choice-btn.correct{background:rgba(0,100,70,.3);border-color:#4de8a0;color:#7fffd4;}
.choice-btn.wrong{background:rgba(100,0,30,.3);border-color:#fc315d;color:#ff9aaa;}

.choice-key{
  display:grid;place-items:center;
  min-width:26px;height:26px;
  border:1px solid rgba(122,162,247,.25);
  border-radius:6px;
  background:rgba(0,0,0,.35);
  color:#4a6fa5;font-weight:700;font-size:11px;flex-shrink:0;
}
.choice-text{flex:1;min-width:0;}
.answer-state{
  display:none;flex-shrink:0;margin-left:auto;
  font-size:10px;font-weight:800;letter-spacing:.04em;white-space:nowrap;
}
.choice-btn.correct .answer-state{display:inline-flex;color:#8cffc4;}
.choice-btn.wrong .answer-state{display:inline-flex;color:#ff9eae;}

.explanation{
  padding:10px 14px;
  border:1px solid rgba(122,162,247,.12);
  border-radius:8px;
  background:rgba(0,0,0,.3);
  color:#64748b;font-size:11px;line-height:1.65;
}
.explanation.hidden{display:none;}

/* ── progress (waiting-opponent) ── */
.prog-section{width:100%;display:flex;flex-direction:column;gap:12px;}
.p-row{display:flex;align-items:center;gap:10px;}
.p-name{font-size:11px;font-weight:700;min-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.p-name.me{color:#fc315d;}
.p-name.opp{color:#7dcfff;}
.p-track{flex:1;height:8px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden;}
.p-fill{height:100%;border-radius:4px;transition:width .3s ease;}
.p-fill.me{background:#fc315d;}
.p-fill.opp{background:#7dcfff;}
.p-cnt{font-size:10px;font-weight:700;min-width:60px;text-align:right;color:#334e6e;white-space:nowrap;}

/* ── era IDE theming ── */

.ide-chrome{
  font-family:'Courier New',Consolas,monospace;font-size:11px;
  padding:4px 10px;letter-spacing:.04em;border-radius:4px 4px 0 0;
  margin-bottom:-1px;
}

body.era-1970::before,body.era-1980::before,body.era-1990::before,body.era-2030::before{display:none;}

/* 1970s — Amber phosphor */
body.era-1970{background:#000;color:#ffb000;}
body.era-1970 .duel-topbar{background:rgba(10,8,0,.97);border-bottom-color:#3a2c10;}
body.era-1970 .duel-topbar .p-score.me{color:#ffb000;}
body.era-1970 .duel-topbar .p-score.opp{color:#cc8800;}
body.era-1970 .duel-topbar .q-counter{color:#5a3c10;}
body.era-1970 .timer-row{background:rgba(10,8,0,.92);border-bottom-color:#3a2c10;}
body.era-1970 .q-text{color:#ffb000;}
body.era-1970 .choice-btn{border-color:#3a2c10;background:rgba(20,15,0,.85);color:#ffb000;}
body.era-1970 .choice-btn:hover:not(:disabled){border-color:#ffb000;background:rgba(40,30,0,.85);color:#ffd060;}
body.era-1970 .choice-key{border-color:#3a2c10;color:#cc8800;background:rgba(0,0,0,.5);}
body.era-1970 .ide-chrome{background:#0a0800;border:1px solid #3a2c10;color:#ffb000;}

/* 1980s — DOS/Borland blue */
body.era-1980{background:#0000aa;color:#ffffff;}
body.era-1980 .duel-topbar{background:rgba(0,0,100,.97);border-bottom-color:#5555ff;}
body.era-1980 .duel-topbar .p-score.me{color:#ffff55;}
body.era-1980 .duel-topbar .p-score.opp{color:#aaffff;}
body.era-1980 .duel-topbar .q-counter{color:#8888cc;}
body.era-1980 .timer-row{background:rgba(0,0,100,.92);border-bottom-color:#5555ff;}
body.era-1980 .q-text{color:#fff;}
body.era-1980 .choice-btn{border-color:#5555ff;background:rgba(0,0,100,.8);color:#ffff55;}
body.era-1980 .choice-btn:hover:not(:disabled){border-color:#ffff55;background:rgba(0,0,140,.8);color:#fff;}
body.era-1980 .choice-key{border-color:#5555ff;color:#aaaaff;background:rgba(0,0,60,.6);}
body.era-1980 .ide-chrome{background:#000080;border:2px solid #aaaaff;color:#ffff55;text-align:center;}

/* 1990s — Unix green phosphor */
body.era-1990{background:#001100;color:#33ff33;}
body.era-1990 .duel-topbar{background:rgba(0,20,0,.97);border-bottom-color:#004400;}
body.era-1990 .duel-topbar .p-score.me{color:#33ff33;}
body.era-1990 .duel-topbar .p-score.opp{color:#aaffaa;}
body.era-1990 .duel-topbar .q-counter{color:#004400;}
body.era-1990 .timer-row{background:rgba(0,20,0,.92);border-bottom-color:#004400;}
body.era-1990 .q-text{color:#33ff33;}
body.era-1990 .choice-btn{border-color:#004400;background:rgba(0,10,0,.85);color:#33ff33;}
body.era-1990 .choice-btn:hover:not(:disabled){border-color:#33ff33;background:rgba(0,30,0,.85);color:#66ff66;}
body.era-1990 .choice-key{border-color:#004400;color:#00cc00;background:rgba(0,0,0,.5);}
body.era-1990 .ide-chrome{background:#001a00;border:1px solid #004400;color:#33ff33;}

/* 2000s — IntelliJ Classic light */
body.era-2000{background:#ececec;color:#111;}
body.era-2000::before{opacity:.15;}
body.era-2000 .duel-topbar{background:rgba(212,208,200,.97);border-bottom-color:#a0a0a0;}
body.era-2000 .duel-topbar .p-score.me{color:#cc3300;}
body.era-2000 .duel-topbar .p-score.opp{color:#0055cc;}
body.era-2000 .duel-topbar .q-counter{color:#666;}
body.era-2000 .timer-row{background:rgba(212,208,200,.92);border-bottom-color:#a0a0a0;}
body.era-2000 .q-text{color:#111;}
body.era-2000 .choice-btn{border-color:#c4bfb8;background:rgba(240,236,228,.9);color:#111;}
body.era-2000 .choice-btn:hover:not(:disabled){border-color:#d7953c;background:rgba(255,248,230,.9);color:#000;}
body.era-2000 .choice-btn.correct{background:rgba(0,120,60,.12);border-color:#00aa50;color:#004422;}
body.era-2000 .choice-btn.wrong{background:rgba(180,0,0,.08);border-color:#cc0000;color:#770000;}
body.era-2000 .choice-key{border-color:#c4bfb8;color:#666;background:rgba(255,255,255,.6);}
body.era-2000 .explanation{border-color:#c4bfb8;background:rgba(240,236,228,.8);color:#444;}
body.era-2000 .ide-chrome{background:#d4d0c8;border-bottom:2px solid #a0a0a0;color:#111;}

/* 2010s — Darcula */
body.era-2010{background:#2b2b2b;color:#a9b7c6;}
body.era-2010 .duel-topbar{background:rgba(43,43,43,.97);border-bottom-color:#3c3f41;}
body.era-2010 .timer-row{background:rgba(43,43,43,.92);border-bottom-color:#3c3f41;}
body.era-2010 .q-text{color:#a9b7c6;}
body.era-2010 .choice-btn{border-color:#3c3f41;background:rgba(26,26,26,.85);color:#a9b7c6;}
body.era-2010 .choice-btn:hover:not(:disabled){border-color:#cc7832;background:rgba(50,40,20,.85);color:#ffc66d;}
body.era-2010 .choice-key{border-color:#3c3f41;color:#cc7832;}
body.era-2010 .ide-chrome{background:#3c3f41;border-bottom:1px solid #2b2b2b;color:#cc7832;}

/* 2020s — New UI dark */
body.era-2020{background:#1e1f22;color:#dfe1e5;}
body.era-2020 .duel-topbar{background:rgba(30,31,34,.97);border-bottom-color:#3c3f41;}
body.era-2020 .timer-row{background:rgba(30,31,34,.92);border-bottom-color:#3c3f41;}
body.era-2020 .q-text{color:#dfe1e5;}
body.era-2020 .choice-btn{border-color:#3c3f41;background:rgba(14,15,18,.85);color:#dfe1e5;}
body.era-2020 .choice-btn:hover:not(:disabled){border-color:#b69cff;background:rgba(30,20,50,.85);color:#fff;}
body.era-2020 .choice-key{border-color:#3c3f41;color:#b69cff;}
body.era-2020 .ide-chrome{background:#2d2f31;border-bottom:1px solid #3c3f41;color:#b69cff;}

/* 2030s — AI Studio */
body.era-2030{background:#000;color:#c9e6ef;}
body.era-2030 .duel-topbar{background:rgba(0,5,10,.97);border-bottom-color:#12667d;}
body.era-2030 .timer-row{background:rgba(0,5,10,.92);border-bottom-color:#12667d;}
body.era-2030 .q-text{color:#c9e6ef;}
body.era-2030 .choice-btn{border-color:#12667d;background:rgba(0,10,20,.85);color:#c9e6ef;}
body.era-2030 .choice-btn:hover:not(:disabled){border-color:#00d4ff;background:rgba(0,20,35,.85);color:#fff;}
body.era-2030 .choice-key{border-color:#12667d;color:#00d4ff;}
body.era-2030 .ide-chrome{background:#020e14;border-bottom:1px solid #12667d;color:#00d4ff;letter-spacing:.06em;}

/* Answer feedback stays clear against every era palette. */
body[class^="era-"] .choice-btn.correct,
body[class^="era-"] .choice-btn.correct:hover:not(:disabled){
  background:#073b2a;border:2px solid #4de8a0;color:#f2fff8;
  box-shadow:0 0 0 2px rgba(77,232,160,.2),0 0 18px rgba(77,232,160,.18);
}
body[class^="era-"] .choice-btn.wrong,
body[class^="era-"] .choice-btn.wrong:hover:not(:disabled){
  background:#541725;border:2px solid #ff5b73;color:#fff1f3;
  box-shadow:0 0 0 2px rgba(255,91,115,.2),0 0 18px rgba(255,91,115,.18);
}

/* ── result ── */
.result-icon{font-size:4rem;line-height:1;}
.result-verdict{font-size:clamp(2rem,7vw,3rem);font-weight:700;letter-spacing:-1px;}
.result-verdict.won{color:#73daca;text-shadow:0 0 36px rgba(115,218,202,.4);}
.result-verdict.lost{color:#fc315d;}
.result-verdict.draw{color:#e0af68;text-shadow:0 0 36px rgba(224,175,104,.35);}

.card-draw{border-color:rgba(224,175,104,.35);}
.card-draw .brand-tag{color:#e0af68;letter-spacing:4px;}

.score-table{
  width:100%;display:flex;flex-direction:column;gap:10px;
  padding:16px;background:rgba(0,0,0,.3);
  border-radius:10px;border:1px solid rgba(122,162,247,.1);
}
.score-row{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13px;}
.sname{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sval{color:#eef4ff;font-weight:700;white-space:nowrap;}
`;

// ── bootstrap ──────────────────────────────────────────────────────────────

const styleEl = document.createElement("style");
styleEl.textContent = CSS;
document.head.appendChild(styleEl);

document.body.innerHTML = `<div id="root"></div>`;

void (async () => {
    root().innerHTML = `<div class="screen center"><div class="card"><p class="subtitle">Connecting…</p></div></div>`;
    try {
        myUserId = await ensureGuest();
        showNameScreen();
    } catch (e) {
        const msg = e instanceof DuoError ? e.message : String(e);
        console.error("[duel] ensureGuest failed:", e);
        root().innerHTML = `
          <div class="screen center">
            <div class="card">
              <div class="brand-tag">◈ RUSTY? — DUEL</div>
              <p class="error-msg" style="font-size:12px;line-height:1.7">${esc(msg)}</p>
              <p class="subtitle" style="font-size:10px;color:#2a3f5a">
                Make sure anonymous sign-ins are enabled<br>
                in your Supabase Auth settings and that<br>
                duo_schema.sql has been applied.
              </p>
              <a href="/" class="link-btn">← Back to Home</a>
            </div>
          </div>`;
    }
})();
