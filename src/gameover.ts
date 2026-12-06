import { getAnswers, clearAnswers } from "./lib/gameSession.ts";
import { saveRun, SaveRunError } from "./lib/quizApi.ts";

const STREAK_KEY = "rusty-streak";
const FONT = "'JetBrains Mono', monospace";

export function showGameOver(finalStreak: number): void {
    localStorage.setItem(STREAK_KEY, "0");

    const style = document.createElement("style");
    style.textContent = `
      #go-overlay {
        position: fixed;
        inset: 0;
        z-index: 100;
        background: #091326;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: ${FONT};
        overflow: hidden;
      }
      #go-overlay::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(29,53,87,0.22) 1px, transparent 1px),
          linear-gradient(90deg, rgba(29,53,87,0.22) 1px, transparent 1px);
        background-size: 48px 48px;
      }
      .go-stars {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .go-star {
        position: absolute;
        border-radius: 50%;
        background: #fff;
      }
      .go-card {
        position: relative;
        z-index: 1;
        max-width: 460px;
        width: calc(100% - 32px);
        padding: 36px 28px;
        background: rgba(9,19,38,0.97);
        border: 1px solid #1d3557;
        border-radius: 10px;
        box-shadow: 0 0 60px rgba(122,162,247,0.1), 0 0 0 1px rgba(122,162,247,0.08);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
        text-align: center;
      }
      .go-brand {
        color: #4a6fa5;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
      }
      .go-heading {
        color: #93c5fd;
        font-size: 30px;
        font-weight: 700;
        letter-spacing: 0.08em;
        margin: 0;
        text-shadow: 0 0 28px rgba(147,197,253,0.4);
      }
      .go-score-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 12px 24px;
        border: 1px solid rgba(224,175,104,0.2);
        border-radius: 8px;
        background: rgba(224,175,104,0.05);
        width: 100%;
      }
      .go-score-label {
        color: #856c3e;
        font-size: 10px;
        letter-spacing: 0.18em;
        font-weight: 700;
      }
      .go-score-num {
        font-size: 72px;
        font-weight: 700;
        color: #e0af68;
        line-height: 1;
        text-shadow: 0 0 40px rgba(224,175,104,0.5);
      }
      .go-form-wrap {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 10px;
        text-align: left;
      }
      .go-form-label {
        color: #64748b;
        font-size: 10px;
        letter-spacing: 0.1em;
        font-weight: 700;
        text-transform: uppercase;
      }
      .go-input {
        width: 100%;
        padding: 12px 14px;
        background: rgba(29,53,87,0.35);
        border: 1px solid #1d3557;
        border-radius: 6px;
        color: #eef4ff;
        font: 14px ${FONT};
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
        box-sizing: border-box;
      }
      .go-input::placeholder { color: #2d4a6a; }
      .go-input:focus {
        border-color: #3b7eff;
        box-shadow: 0 0 0 3px rgba(59,126,255,0.14);
      }
      .go-save-btn {
        width: 100%;
        min-height: 46px;
        padding: 12px;
        background: rgba(59,126,255,0.12);
        border: 1px solid #3b7eff;
        border-radius: 6px;
        color: #93c5fd;
        font: 700 13px ${FONT};
        cursor: pointer;
        transition: background 0.2s, color 0.2s, box-shadow 0.2s;
        letter-spacing: 0.04em;
      }
      .go-save-btn:hover:not(:disabled) {
        background: rgba(59,126,255,0.26);
        color: #fff;
        box-shadow: 0 0 20px rgba(59,126,255,0.2);
      }
      .go-save-btn:disabled { opacity: 0.3; cursor: default; }
      .go-skip-btn {
        background: none;
        border: none;
        color: #334d6e;
        font: 11px ${FONT};
        cursor: pointer;
        letter-spacing: 0.06em;
        padding: 4px 0;
        transition: color 0.15s;
      }
      .go-skip-btn:hover { color: #7aa2f7; }
      @media (max-width: 480px) {
        .go-card { padding: 24px 16px; gap: 16px; }
        .go-heading { font-size: 24px; }
        .go-score-num { font-size: 56px; }
      }
    `;
    document.head.appendChild(style);

    const stars = Array.from({ length: 55 }, () => {
        const x = (Math.random() * 100).toFixed(1);
        const y = (Math.random() * 100).toFixed(1);
        const s = Math.random() < 0.75 ? 1 : 2;
        const o = (0.1 + Math.random() * 0.45).toFixed(2);
        return `<div class="go-star" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;opacity:${o}"></div>`;
    }).join("");

    const overlay = document.createElement("div");
    overlay.id = "go-overlay";
    overlay.innerHTML = `
      <div class="go-stars">${stars}</div>
      <div class="go-card">
        <div class="go-brand">◆ RUSTY?</div>
        <h1 class="go-heading">GAME OVER</h1>
        <div class="go-score-wrap">
          <span class="go-score-label">YOUR STREAK</span>
          <span class="go-score-num">${finalStreak}</span>
        </div>
        <div class="go-form-wrap">
          <div class="go-form-label">Save your score</div>
          <input class="go-input" id="go-input" type="text" placeholder="Enter your name…" maxlength="24" autocomplete="off" spellcheck="false" />
          <button class="go-save-btn" id="go-save-btn" disabled type="button">↵ Save &amp; Return Home</button>
        </div>
        <button class="go-skip-btn" id="go-skip-btn" type="button">Return to Home</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const input = overlay.querySelector<HTMLInputElement>("#go-input")!;
    const saveBtn = overlay.querySelector<HTMLButtonElement>("#go-save-btn")!;
    const skipBtn = overlay.querySelector<HTMLButtonElement>("#go-skip-btn")!;

    input.addEventListener("input", () => {
        saveBtn.disabled = input.value.trim().length === 0;
    });

    function goHome(): void {
        window.location.href = "../..";
    }

    saveBtn.addEventListener("click", async () => {
        const name = input.value.trim();
        if (!name) return;
        saveBtn.disabled = true;
        input.disabled = true;
        skipBtn.disabled = true;
        saveBtn.textContent = "Saving…";
        try {
            const answers = getAnswers();
            const { rank, total_players } = await saveRun(name, finalStreak, answers);
            clearAnswers();
            saveBtn.textContent = `You're #${rank} of ${total_players}! ✓`;
            setTimeout(goHome, 2000);
        } catch (e) {
            skipBtn.disabled = false;
            if (e instanceof SaveRunError) {
                if (e.retryable) {
                    saveBtn.textContent = "Network error — try again";
                    saveBtn.disabled = false;
                    input.disabled = false;
                } else {
                    saveBtn.textContent = e.message;
                }
            } else {
                saveBtn.textContent = "Something went wrong";
            }
        }
    });

    skipBtn.addEventListener("click", () => {
        clearAnswers();
        goHome();
    });

    setTimeout(() => input.focus(), 80);
}
