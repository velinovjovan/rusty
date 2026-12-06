import {
    ensureGuest, joinDuo, waitForMatch, getDuoMatch, getDuoQuestions,
    submitDuoAnswer, subscribeToDuoMatch, claimDuoTimeout, duoView, DuoError,
} from "./lib/duoApi.ts";
import type { DuoView } from "./lib/duoApi.ts";
import type { Question, AnswerNumber } from "./lib/quizApi.ts";

// ── state ──────────────────────────────────────────────────────────────────

let myUserId = "";
let matchId = 0;
let questions: Question[] = [];
let currentQIdx = 0;
let liveView: DuoView | null = null;
let unsubMatch: (() => void) | null = null;
let timeoutInterval: ReturnType<typeof setInterval> | null = null;

function cleanup(): void {
    unsubMatch?.(); unsubMatch = null;
    if (timeoutInterval !== null) { clearInterval(timeoutInterval); timeoutInterval = null; }
}

function root(): HTMLElement { return document.getElementById("root")!; }
function esc(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function short(s: string, n = 11): string { return s.length > n ? s.slice(0, n - 1) + "…" : s; }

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

function topbarHTML(v: DuoView, qIdx: number): string {
    return `
      <div class="duel-topbar" id="duel-topbar">
        <div class="p-score me">${esc(short(v.myName))}: ${v.myCorrect}✓</div>
        <div class="q-counter">Q ${qIdx + 1} / ${v.total}</div>
        <div class="p-score opp">${v.opponentCorrect}✓ :${esc(short(v.opponentName))}</div>
      </div>`;
}

function showQuestion(): void {
    if (currentQIdx >= questions.length) { showWaitingOpponent(); return; }
    const q = questions[currentQIdx]!;
    const v = liveView!;
    const opts = [q.answer_1, q.answer_2, q.answer_3, q.answer_4];
    const keys = ["A", "B", "C", "D"];

    root().innerHTML = `
      ${topbarHTML(v, currentQIdx)}
      <div class="q-body">
        <div class="lang-tag">${esc(q.language)}</div>
        <pre class="code-block">${esc(q.code)}</pre>
        <p class="q-text">${esc(q.question_text)}</p>
        <div class="choices">
          ${opts.map((opt, i) => `
            <button class="choice-btn" data-idx="${i + 1}">
              <span class="choice-key">${keys[i]!}</span>
              <span>${esc(opt)}</span>
            </button>`).join("")}
        </div>
        <div id="expl" class="explanation hidden"></div>
      </div>`;

    root().querySelectorAll<HTMLButtonElement>(".choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            void handleAnswer(Number(btn.dataset["idx"]) as AnswerNumber, q);
        });
    });
}

async function handleAnswer(chosen: AnswerNumber, q: Question): Promise<void> {
    const btns = Array.from(root().querySelectorAll<HTMLButtonElement>(".choice-btn"));
    btns.forEach((b) => { b.disabled = true; });

    let result: Awaited<ReturnType<typeof submitDuoAnswer>>;
    try {
        result = await submitDuoAnswer(matchId, q.id, chosen);
    } catch (e) {
        if (e instanceof DuoError && e.code === "23505") {
            // Already answered — resync and advance
            try { const m = await getDuoMatch(matchId); liveView = duoView(m, myUserId); } catch { /* ignore */ }
            advanceQuestion();
            return;
        }
        // Network error — re-enable buttons so the user can retry
        btns.forEach((b) => { b.disabled = false; });
        return;
    }

    const correctIdx = result.correct_answer; // 1-based
    btns.forEach((b) => {
        const idx = Number(b.dataset["idx"]) as AnswerNumber;
        if (idx === correctIdx) b.classList.add("correct");
        else if (idx === chosen && !result.correct) b.classList.add("wrong");
    });

    if (q.explanation) {
        const el = root().querySelector<HTMLElement>("#expl")!;
        el.textContent = q.explanation;
        el.classList.remove("hidden");
    }

    setTimeout(() => { advanceQuestion(); }, 1500);
}

function advanceQuestion(): void {
    currentQIdx++;
    if (currentQIdx >= questions.length) showWaitingOpponent();
    else showQuestion();
}

function progressRowsHTML(v: DuoView): string {
    const myPct = v.total > 0 ? (v.myAnswered / v.total) * 100 : 0;
    const oppPct = v.total > 0 ? (v.opponentAnswered / v.total) * 100 : 0;
    return `
      <div class="p-row">
        <span class="p-name me">${esc(short(v.myName, 14))}</span>
        <div class="p-track"><div class="p-fill me" style="width:${myPct}%"></div></div>
        <span class="p-cnt">${v.myCorrect}✓ / ${v.myAnswered}</span>
      </div>
      <div class="p-row">
        <span class="p-name opp">${esc(short(v.opponentName, 14))}</span>
        <div class="p-track"><div class="p-fill opp" style="width:${oppPct}%"></div></div>
        <span class="p-cnt">${v.opponentCorrect}✓ / ${v.opponentAnswered}</span>
      </div>`;
}

function showWaitingOpponent(): void {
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

    // Show result when match finishes
    if (v.outcome !== null) {
        if (timeoutInterval !== null) { clearInterval(timeoutInterval); timeoutInterval = null; }
        showResult(v);
    }
}

function showResult(v: DuoView): void {
    cleanup();
    const { outcome } = v;
    const icon = outcome === "won" ? "🏆" : outcome === "lost" ? "⚡" : "🤝";
    const verdict = outcome === "won" ? "YOU WON!" : outcome === "lost" ? "YOU LOST." : "DRAW.";
    const cls = outcome ?? "draw";

    root().innerHTML = `
      <div class="screen center">
        <div class="card">
          <div class="brand-tag">DUEL OVER</div>
          <div class="result-icon">${icon}</div>
          <h1 class="result-verdict ${cls}">${verdict}</h1>
          <div class="score-table">
            <div class="score-row">
              <span class="sname" style="color:#fc315d">${esc(v.myName)}</span>
              <span class="sval">${v.myCorrect} / ${v.total} correct</span>
            </div>
            <div class="score-row">
              <span class="sname" style="color:#7dcfff">${esc(v.opponentName)}</span>
              <span class="sval">${v.opponentCorrect} / ${v.total} correct</span>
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
  border-color:rgba(122,162,247,.35);
  background:rgba(29,53,87,.35);color:#eef4ff;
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

/* ── result ── */
.result-icon{font-size:4rem;line-height:1;}
.result-verdict{font-size:clamp(2rem,7vw,3rem);font-weight:700;letter-spacing:-1px;}
.result-verdict.won{color:#73daca;text-shadow:0 0 36px rgba(115,218,202,.4);}
.result-verdict.lost{color:#fc315d;}
.result-verdict.draw{color:#e0af68;}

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
