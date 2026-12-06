import { getEraStats } from "./lib/quizApi.ts";
import type { EraStat } from "./lib/quizApi.ts";

// Exact colors pulled from each era's IDE file — no generic accent abstraction
type EraConfig = {
    decade: number;
    label: string;
    radius: string;
    cardBg: string;
    border: string;
    cardShadow: string;
    labelColor: string;
    numColor: string;
    numShadow: string;
    denomColor: string;
    sepColor: string;
    fracLabelColor: string;
    barTrack: string;
    barFill: string;
    barShadow: string;
    pctColor: string;
    dimColor: string;
};

const ERA_CONFIGS: EraConfig[] = [
    {
        // era-70s.ts: bg #080a07 | amber #ffb000 | gold #c08830 | bright #ffd060
        decade: 1970, label: "1970s", radius: "8px",
        cardBg: "#080a07", border: "1px solid #3a3010", cardShadow: "inset 0 0 60px rgba(255,176,0,0.03)",
        labelColor: "#c08830", numColor: "#ffb000", numShadow: "0 0 20px rgba(255,176,0,0.75)",
        denomColor: "#3a2c10", sepColor: "#1e1800", fracLabelColor: "#2a1e08",
        barTrack: "rgba(255,176,0,0.08)", barFill: "#ffb000", barShadow: "0 0 8px rgba(255,176,0,0.5)",
        pctColor: "#ffd060", dimColor: "#2a1e08",
    },
    {
        // era-80s.ts: bg #0000aa | white #ffffff | yellow #ffff55 | mid #5555ff
        decade: 1980, label: "1980s", radius: "0px",
        cardBg: "#0000aa", border: "2px solid #ffffff", cardShadow: "3px 3px 0 rgba(0,0,0,0.5)",
        labelColor: "#ffff55", numColor: "#ffffff", numShadow: "",
        denomColor: "#5555ff", sepColor: "rgba(255,255,255,0.2)", fracLabelColor: "rgba(255,255,255,0.25)",
        barTrack: "rgba(255,255,255,0.1)", barFill: "#ffff55", barShadow: "",
        pctColor: "#ffff55", dimColor: "rgba(85,85,255,0.5)",
    },
    {
        // era-90s.ts: bg #000 | green #33ff33 | bright #55ff55 | dark #004400
        decade: 1990, label: "1990s", radius: "6px",
        cardBg: "#001100", border: "1px solid #004400", cardShadow: "inset 0 0 60px rgba(51,255,51,0.025)",
        labelColor: "#22aa22", numColor: "#33ff33", numShadow: "0 0 16px rgba(51,255,51,0.65)",
        denomColor: "#004400", sepColor: "#002800", fracLabelColor: "#002800",
        barTrack: "rgba(51,255,51,0.07)", barFill: "#22cc22", barShadow: "0 0 8px rgba(51,255,51,0.4)",
        pctColor: "#55ff55", dimColor: "#002800",
    },
    {
        // era-00s.ts: bg #ececec | Swing gray #d4d0c8 | Java blue #164b82 | gold #d7953c
        decade: 2000, label: "2000s", radius: "3px",
        cardBg: "#ececec", border: "2px solid #d4d0c8", cardShadow: "2px 2px 0 rgba(0,0,0,0.25), inset 1px 1px 0 rgba(255,255,255,0.9)",
        labelColor: "#555555", numColor: "#164b82", numShadow: "",
        denomColor: "#b0a898", sepColor: "#c8c0b8", fracLabelColor: "#a8a098",
        barTrack: "rgba(0,0,0,0.08)", barFill: "#d7953c", barShadow: "",
        pctColor: "#164b82", dimColor: "#c8c0b8",
    },
    {
        // era-10s.ts: bg #2b2b2b | Darcula chrome #3c3f41 | orange #cc7832 | text #a9b7c6
        decade: 2010, label: "2010s", radius: "10px",
        cardBg: "#2b2b2b", border: "1px solid #3c3f41", cardShadow: "",
        labelColor: "#666666", numColor: "#cc7832", numShadow: "",
        denomColor: "#55585a", sepColor: "#3c3c3c", fracLabelColor: "#444444",
        barTrack: "rgba(255,255,255,0.05)", barFill: "#cc7832", barShadow: "",
        pctColor: "#ffbe7b", dimColor: "#383838",
    },
    {
        // era-20s.ts: bg #1e1f22 | violet #b69cff | sidebar #2b2d30 | magenta #d94c9b
        decade: 2020, label: "2020s", radius: "10px",
        cardBg: "#1e1f22", border: "1px solid #3c3f41", cardShadow: "",
        labelColor: "#858992", numColor: "#b69cff", numShadow: "",
        denomColor: "#4c4e55", sepColor: "#36383f", fracLabelColor: "#44464d",
        barTrack: "rgba(255,255,255,0.05)", barFill: "#704ad7", barShadow: "",
        pctColor: "#c6b6ff", dimColor: "#36383f",
    },
    {
        // era-30s.ts: cyan #00d4ff | mint #5ae6a8 | panel #2b2d30 | muted #557a85
        decade: 2030, label: "2030s", radius: "10px",
        cardBg: "#141b1f", border: "1px solid #12667d", cardShadow: "inset 0 0 50px rgba(0,212,255,0.04)",
        labelColor: "#557a85", numColor: "#00d4ff", numShadow: "0 0 20px rgba(0,212,255,0.6)",
        denomColor: "#2a4a56", sepColor: "#1a3a46", fracLabelColor: "#1e3a46",
        barTrack: "rgba(0,212,255,0.08)", barFill: "#5ae6a8", barShadow: "0 0 10px rgba(90,230,168,0.5)",
        pctColor: "#5ae6a8", dimColor: "#1a3a46",
    },
];

// ── styles ──────────────────────────────────────────────────────────────────

const CSS = `
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
    font-family: 'JetBrains Mono', monospace;
    background: #07111e;
    color: #eef4ff;
    min-height: 100vh;
    overflow-x: hidden;
}

body::before {
    content: '';
    position: fixed;
    inset: 0;
    background-image:
        linear-gradient(rgba(29,53,87,0.18) 1px, transparent 1px),
        linear-gradient(90deg, rgba(29,53,87,0.18) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
    z-index: 0;
}

#app {
    position: relative;
    z-index: 1;
    max-width: 1000px;
    margin: 0 auto;
    padding: 44px 24px 80px;
}

.page-header {
    margin-bottom: 44px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
}

.back-link {
    align-self: flex-start;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 2px;
    color: #334e6e;
    text-decoration: none;
    margin-bottom: 24px;
    transition: color 0.2s;
}
.back-link:hover { color: #7dcfff; }

.page-title {
    font-size: clamp(1.3rem, 3.2vw, 2rem);
    font-weight: 700;
    letter-spacing: 3px;
    color: #c8d4e8;
    text-transform: uppercase;
    text-align: center;
}

.title-rule {
    width: 320px;
    max-width: 100%;
    height: 1px;
    background: rgba(122,162,247,0.18);
    margin-top: 16px;
}

/* ── layout: 3-1-3 ── */
.stats-layout {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.era-row {
    display: flex;
    gap: 20px;
    justify-content: center;
}

.era-row article {
    flex: 1 1 0;
    min-width: 0;
}

.era-row.single {
    justify-content: center;
}
.era-row.single article {
    flex: 0 0 calc(33.333% - 14px);
    max-width: 320px;
}

/* ── card ── */
.era-card {
    padding: 20px 20px 18px;
    position: relative;
    transition: transform 0.2s;
    cursor: default;
}
.era-card:hover { transform: translateY(-3px); }

.era-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 3px;
    text-transform: uppercase;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
}
.era-label::after {
    content: '';
    flex: 1;
    height: 1px;
    background: currentColor;
    opacity: 0.18;
}

.fraction {
    display: flex;
    align-items: baseline;
    gap: 10px;
    line-height: 1;
    margin-bottom: 3px;
}
.numerator   { font-size: 3rem; font-weight: 700; }
.sep         { font-size: 2.2rem; font-weight: 400; padding-bottom: 1px; }
.denominator { font-size: 3rem; font-weight: 700; }

.frac-label {
    font-size: 9px;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    margin-bottom: 20px;
}

.progress-wrap { display: flex; align-items: center; gap: 10px; }

.progress-track {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    border-radius: 3px;
    width: 0%;
    transition: width 1.1s cubic-bezier(0.4, 0, 0.2, 1);
}

.pct-label {
    font-size: 14px;
    font-weight: 700;
    min-width: 56px;
    text-align: right;
}

.no-data-msg {
    font-size: 10px;
    letter-spacing: 1px;
    text-transform: uppercase;
    margin-top: 8px;
}

.state-msg {
    text-align: center;
    color: #334e6e;
    font-size: 13px;
    padding: 60px 0;
    letter-spacing: 1px;
}

@media (max-width: 680px) {
    .era-row { flex-direction: column; align-items: stretch; }
    .era-row.single article { flex: 1 1 auto; max-width: 100%; }
}
`;

// ── bootstrap ───────────────────────────────────────────────────────────────

const styleEl = document.createElement("style");
styleEl.textContent = CSS;
document.head.appendChild(styleEl);

document.body.innerHTML = `
<div id="app">
  <header class="page-header">
    <a class="back-link" href="/">← BACK TO HOME</a>
    <h1 class="page-title">Problem Statistics</h1>
    <div class="title-rule"></div>
  </header>
  <main class="stats-layout" id="layout">
    <p class="state-msg">Loading…</p>
  </main>
</div>
`;

// ── render ──────────────────────────────────────────────────────────────────

function cardHTML(cfg: EraConfig, stat: EraStat | undefined): string {
    const asked   = stat?.questions_asked  ?? 0;
    const correct = stat?.correct_answers  ?? 0;
    const pct     = stat?.correct_pct      ?? null;
    const hasData = asked > 0;

    const cardStyle = [
        `background:${cfg.cardBg}`,
        `border:${cfg.border}`,
        `border-radius:${cfg.radius}`,
        cfg.cardShadow ? `box-shadow:${cfg.cardShadow}` : "",
    ].filter(Boolean).join(";");

    const numStyle = [
        `color:${cfg.numColor}`,
        cfg.numShadow ? `text-shadow:${cfg.numShadow}` : "",
    ].filter(Boolean).join(";");

    const pctText = pct !== null ? `${pct.toFixed(1)}%` : "—";
    const pctStyle  = `color:${hasData ? cfg.pctColor : cfg.dimColor}`;
    const fillStyle = `background:${cfg.barFill};${cfg.barShadow ? `box-shadow:${cfg.barShadow}` : ""}`;

    return `
<article class="era-card" style="${cardStyle}" data-pct="${pct ?? 0}">
  <div class="era-label" style="color:${cfg.labelColor}">${cfg.label}</div>
  <div class="fraction">
    <span class="numerator" style="${numStyle}">${correct}</span>
    <span class="sep" style="color:${cfg.sepColor}">/</span>
    <span class="denominator" style="color:${hasData ? cfg.denomColor : cfg.dimColor}">${asked}</span>
  </div>
  <div class="frac-label" style="color:${cfg.fracLabelColor}">Correct / Total</div>
  <div class="progress-wrap">
    <div class="progress-track" style="background:${cfg.barTrack}">
      <div class="progress-fill" style="${fillStyle}"></div>
    </div>
    <span class="pct-label" style="${pctStyle}">${pctText}</span>
  </div>
  ${!hasData ? `<p class="no-data-msg" style="color:${cfg.dimColor}">No attempts yet</p>` : ""}
</article>`;
}

function renderStats(stats: EraStat[]): void {
    const layout = document.getElementById("layout")!;
    const byDecade = new Map(stats.map((s) => [s.decade, s]));

    const [r1, r2, r3] = [
        ERA_CONFIGS.slice(0, 3),
        ERA_CONFIGS.slice(3, 4),
        ERA_CONFIGS.slice(4, 7),
    ] as [EraConfig[], EraConfig[], EraConfig[]];

    const rowHTML = (cfgs: EraConfig[], cls = "") =>
        `<div class="era-row ${cls}">${cfgs.map((c) => cardHTML(c, byDecade.get(c.decade))).join("")}</div>`;

    layout.innerHTML = rowHTML(r1) + rowHTML(r2, "single") + rowHTML(r3);

    // animate progress bars after paint
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            layout.querySelectorAll<HTMLElement>(".era-card").forEach((card) => {
                const fill = card.querySelector<HTMLElement>(".progress-fill");
                const pct  = parseFloat(card.dataset["pct"] ?? "0");
                if (fill) fill.style.width = `${pct}%`;
            });
        });
    });
}

getEraStats()
    .then(renderStats)
    .catch((e: unknown) => {
        console.error("[stats] getEraStats failed:", e);
        const layout = document.getElementById("layout")!;
        let detail = "Unknown error";
        if (e instanceof Error) {
            detail = e.message;
        } else if (typeof e === "object" && e !== null) {
            const obj = e as Record<string, unknown>;
            const msg  = typeof obj["message"] === "string" ? obj["message"] : "";
            const code = typeof obj["code"]    === "string" ? ` (${obj["code"]})` : "";
            const hint = typeof obj["hint"]    === "string" ? ` — ${obj["hint"]}` : "";
            detail = (msg + code + hint) || JSON.stringify(e);
        }
        layout.innerHTML = `
          <p class="state-msg">
            Could not load statistics.<br>
            <span style="font-size:10px;color:#2a3f5a;display:block;margin-top:8px">${detail}</span>
          </p>`;
    });
