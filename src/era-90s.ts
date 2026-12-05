// 1990s era IDE: the real projects behind this pool were built in genuinely
// different environments - four on plain Unix terminals (Linux kernel, Mosaic,
// Super Mario 64's SGI devkit, Python), one in Borland Delphi on Windows 95
// (WinRAR). So, unlike the single-skin 1970s/1980s pages, this one renders two
// authentic "skins" picked per challenge, sharing the same game logic.

interface Challenge {
    id: string;
    description: string;
    brokenCode: string;
    solution: string;
    timeLimit: number;
    language: string;
    editableLines: number[];
    hint: string;
}

const challenges: Challenge[] = [
    {
        id: "90s-linux-001-schedule",
        description:
            "The scheduler is supposed to pick the RUNNING process with the MOST remaining time slice (counter), so long jobs get a turn before everyone's quantum runs out, but the comparison in the inner loop currently keeps the process with the LEAST counter instead, so the process that needs the CPU most never gets picked - fix the comparison operator.",
        brokenCode: `/*
 * sched.c - a simplified scheduler from Linux 0.01 (1991)
 * Linus wrote the first version while developing under Minix, on his own 386.
 */
#define NR_TASKS 4
#define TASK_RUNNING 0

struct task_struct {
    long state;      /* -1 = unused, 0 = TASK_RUNNING, >0 = blocked */
    long counter;    /* time slice remaining in this quantum */
    long priority;   /* starting value for the next quantum */
};

struct task_struct *task[NR_TASKS];

/* schedule - picks the next process to get the CPU.
 * It should pick the RUNNING process with the MOST remaining time (counter),
 * so long jobs get a turn before everyone's quantum runs out.
 */
int schedule(void)
{
    int i, next;
    struct task_struct *p;

    for (;;) {
        next = -1;
        for (i = 0; i < NR_TASKS; i++) {
            p = task[i];
            if (!p || p->state != TASK_RUNNING)
                continue;
            if (next == -1 || p->counter < task[next]->counter)
                next = i;
        }
        if (next != -1 && task[next]->counter > 0)
            return next;
        for (i = 0; i < NR_TASKS; i++)
            if (task[i])
                task[i]->counter = (task[i]->counter >> 1) + task[i]->priority;
    }
}`,
        solution: `/*
 * sched.c - a simplified scheduler from Linux 0.01 (1991)
 * Linus wrote the first version while developing under Minix, on his own 386.
 */
#define NR_TASKS 4
#define TASK_RUNNING 0

struct task_struct {
    long state;      /* -1 = unused, 0 = TASK_RUNNING, >0 = blocked */
    long counter;    /* time slice remaining in this quantum */
    long priority;   /* starting value for the next quantum */
};

struct task_struct *task[NR_TASKS];

/* schedule - picks the next process to get the CPU.
 * It should pick the RUNNING process with the MOST remaining time (counter),
 * so long jobs get a turn before everyone's quantum runs out.
 */
int schedule(void)
{
    int i, next;
    struct task_struct *p;

    for (;;) {
        next = -1;
        for (i = 0; i < NR_TASKS; i++) {
            p = task[i];
            if (!p || p->state != TASK_RUNNING)
                continue;
            if (next == -1 || p->counter > task[next]->counter)
                next = i;
        }
        if (next != -1 && task[next]->counter > 0)
            return next;
        for (i = 0; i < NR_TASKS; i++)
            if (task[i])
                task[i]->counter = (task[i]->counter >> 1) + task[i]->priority;
    }
}`,
        timeLimit: 90,
        language: "c",
        editableLines: [31],
        hint: "The comment above the loop says to pick the process with the highest counter - check which way the comparison operator should point.",
    },
    {
        id: "90s-mosaic-img-src",
        description:
            "find_src needs to skip past SRC=\" (exactly 5 characters: S, R, C, =, the quote) to reach the URL, but the code only advances the pointer by 4, so the extracted URL starts one character too early, including the opening quote - fix the pointer offset.",
        brokenCode: `/* htmlimg.c - a simplified piece of the NCSA Mosaic HTML parser (1993) */
#include <string.h>

/* find_src - extracts the URL from an <IMG> tag's SRC="..." attribute.
 * In:  tag, e.g.  <IMG SRC="logo.gif" ALT="NCSA">
 * Out: copies the URL (without quotes) into out, returns its length,
 *      or -1 if there's no SRC attribute.
 */
int find_src(const char *tag, char *out)
{
    const char *p = strstr(tag, "SRC=\\"");
    if (!p)
        return -1;

    p += 4;                       /* skip the five characters: S R C = " */

    const char *end = strchr(p, '"');
    if (!end)
        return -1;

    int len = (int)(end - p);
    memcpy(out, p, len);
    out[len] = '\\0';
    return len;
}`,
        solution: `/* htmlimg.c - a simplified piece of the NCSA Mosaic HTML parser (1993) */
#include <string.h>

/* find_src - extracts the URL from an <IMG> tag's SRC="..." attribute.
 * In:  tag, e.g.  <IMG SRC="logo.gif" ALT="NCSA">
 * Out: copies the URL (without quotes) into out, returns its length,
 *      or -1 if there's no SRC attribute.
 */
int find_src(const char *tag, char *out)
{
    const char *p = strstr(tag, "SRC=\\"");
    if (!p)
        return -1;

    p += 5;                       /* skip the five characters: S R C = " */

    const char *end = strchr(p, '"');
    if (!end)
        return -1;

    int len = (int)(end - p);
    memcpy(out, p, len);
    out[len] = '\\0';
    return len;
}`,
        timeLimit: 90,
        language: "c",
        editableLines: [15],
        hint: "Count the characters in SRC=\" - S, R, C, =, the quote - how many is that?",
    },
    {
        id: "90s-mario64-speed-clamp",
        description:
            "apply_accel caps the speed only when the player is moving forward (forward_vel > MAX_SPEED), but there's no matching cap for moving backward, so backward speed can build up uncapped from jump to jump - this is the real mechanism behind the famous 'Backward Long Jump' trick in the original game - add the missing branch that caps negative speed too.",
        brokenCode: `/* mario_physics.c - simplified running physics (Super Mario 64, 1996) */

#define MAX_SPEED 64.0f

float forward_vel;   /* forward/backward speed; negative value = backward */

/* apply_accel - adds acceleration and caps speed in both directions,
 * so the player can't go "backward" past the intended range either.
 */
void apply_accel(float accel)
{
    forward_vel += accel;

    if (forward_vel > MAX_SPEED)
        forward_vel = MAX_SPEED;
}`,
        solution: `/* mario_physics.c - simplified running physics (Super Mario 64, 1996) */

#define MAX_SPEED 64.0f

float forward_vel;   /* forward/backward speed; negative value = backward */

/* apply_accel - adds acceleration and caps speed in both directions,
 * so the player can't go "backward" past the intended range either.
 */
void apply_accel(float accel)
{
    forward_vel += accel;

    if (forward_vel > MAX_SPEED)
        forward_vel = MAX_SPEED;
    else if (forward_vel < -MAX_SPEED)
        forward_vel = -MAX_SPEED;
}`,
        timeLimit: 90,
        language: "c",
        editableLines: [15, 16],
        hint: "You need an else-if branch that mirrors the existing check, but for the negative direction.",
    },
    {
        id: "90s-python-listappend-refcount",
        description:
            "list_append stores item in the array, and from that point on the list shares ownership of the object with the caller, but it never increments ob_refcnt (Py_INCREF) - when the caller later drops its own reference, the object gets freed prematurely while still sitting in the list, a classic CPython reference-counting bug - add the missing Py_INCREF.",
        brokenCode: `/* listobject.c - a simplified piece of CPython's object model (early Python) */

typedef struct {
    int ob_refcnt;
    void *ob_data;
} PyObject;

#define Py_INCREF(op) ((op)->ob_refcnt++)
#define Py_DECREF(op) (--(op)->ob_refcnt == 0 ? dealloc(op) : 0)

PyObject *items[100];
int num_items;

/* list_append - appends item to the end of the list; from this point on
 * the list SHARES ownership of the object with the caller, so it must
 * bump the refcount.
 */
void list_append(PyObject *item)
{
    items[num_items] = item;
    num_items++;
}`,
        solution: `/* listobject.c - a simplified piece of CPython's object model (early Python) */

typedef struct {
    int ob_refcnt;
    void *ob_data;
} PyObject;

#define Py_INCREF(op) ((op)->ob_refcnt++)
#define Py_DECREF(op) (--(op)->ob_refcnt == 0 ? dealloc(op) : 0)

PyObject *items[100];
int num_items;

/* list_append - appends item to the end of the list; from this point on
 * the list SHARES ownership of the object with the caller, so it must
 * bump the refcount.
 */
void list_append(PyObject *item)
{
    Py_INCREF(item);
    items[num_items] = item;
    num_items++;
}`,
        timeLimit: 90,
        language: "c",
        editableLines: [19],
        hint: "Whenever a container starts holding a reference to an object, it needs its own Py_INCREF on it - where should that call go?",
    },
    {
        id: "90s-winrar-compression-ratio",
        description:
            "When the original size is 0 (an empty file), CompressionRatio should set Ratio to 0.0 before returning it, but Object Pascal is missing the := assignment operator here, so this isn't a valid statement at all - add the :=.",
        brokenCode: `{ rararchive.pas - a simplified piece of the RAR archiver (Eugen Roshal, 1995) }

function CompressionRatio(Original, Compressed: LongInt): Real;
var
  Ratio: Real;
begin
  if Original = 0 then
    Ratio 0.0
  else
    Ratio := Compressed / Original;
  CompressionRatio := Ratio;
end;`,
        solution: `{ rararchive.pas - a simplified piece of the RAR archiver (Eugen Roshal, 1995) }

function CompressionRatio(Original, Compressed: LongInt): Real;
var
  Ratio: Real;
begin
  if Original = 0 then
    Ratio := 0.0
  else
    Ratio := Compressed / Original;
  CompressionRatio := Ratio;
end;`,
        timeLimit: 90,
        language: "pascal",
        editableLines: [8],
        hint: "Object Pascal's assignment operator is := , not a bare value - compare this line with the one in the else branch.",
    },
];

const CASE_INSENSITIVE_LANGS = new Set(["fortran", "basic", "cobol"]);

function normalize(code: string, language: string): string {
    const lines = code
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => line.replace(/[ \t]+$/, ""));
    while (lines.length > 0 && lines[lines.length - 1] === "") {
        lines.pop();
    }
    const joined = lines.join("\n");
    return CASE_INSENSITIVE_LANGS.has(language.toLowerCase()) ? joined.toLowerCase() : joined;
}

type Skin = "unix" | "delphi";

interface ChallengeEnv {
    skin: Skin;
    host: string;       // terminal prompt host (unix) / window title filename (delphi)
    bootLines: string[]; // typed boot banner (unix only)
}

// Flavour per challenge: which real machine/toolchain it was (likely) built on.
const ENV_BY_ID: Record<string, ChallengeEnv> = {
    "90s-linux-001-schedule": {
        skin: "unix",
        host: "linus@386box",
        bootLines: ["MINIX 1.5 -- 386 AT CLONE", "$ gcc -c -Wall sched.c", "$ vi sched.c"],
    },
    "90s-mosaic-img-src": {
        skin: "unix",
        host: "mosaic@ncsa",
        bootLines: ["SUN SPARCSTATION -- X11R5", "$ cc -c htmlimg.c", "$ vi htmlimg.c"],
    },
    "90s-mario64-speed-clamp": {
        skin: "unix",
        host: "mario64@sgi",
        bootLines: ["SGI IRIX -- N64 DEVKIT TOOLCHAIN", "$ cc -mips2 -c mario_physics.c", "$ vi mario_physics.c"],
    },
    "90s-python-listappend-refcount": {
        skin: "unix",
        host: "guido@cwi",
        bootLines: ["CWI AMSTERDAM -- SUN WORKSTATION", "$ cc -c listobject.c", "$ vi listobject.c"],
    },
    "90s-winrar-compression-ratio": {
        skin: "delphi",
        host: "RARARCHIVE.PAS",
        bootLines: [],
    },
};

const nextChallengeStorageKey = "rusty-90s-next-challenge";
const previousChallengeId = sessionStorage.getItem(nextChallengeStorageKey);
sessionStorage.removeItem(nextChallengeStorageKey);
const availableChallenges = challenges.filter(({ id }) => id !== previousChallengeId);
const challenge = availableChallenges[Math.floor(Math.random() * availableChallenges.length)]!;
const challengeNumber = challenges.indexOf(challenge) + 1;
const env = ENV_BY_ID[challenge.id] ?? { skin: "unix", host: "user@host", bootLines: ["SYSTEM READY"] };

document.title = `90s :: ${challenge.id}`;

// ---------- skin: green-phosphor Unix terminal ----------
function buildUnixSkin(): void {
    const style = document.createElement("style");
    style.textContent = `
      *, *::before, *::after { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; min-height: 100vh; background: #000; color: #33ff33; }
      body {
        position: relative;
        overflow-x: hidden;
        font-family: "Courier New", Consolas, monospace;
        padding: 20px clamp(16px, 4vw, 56px) 86px;
        display: flex; flex-direction: column; gap: 12px;
      }
      body::before {
        content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 5;
        background: repeating-linear-gradient(to bottom,
          rgba(0,0,0,0) 0px, rgba(0,0,0,0) 1px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 3px);
      }
      #boot { white-space: pre-wrap; margin: 0; opacity: 0.9; }
      #challenge { display: none; flex-direction: column; gap: 10px; }
      #briefing { border: 1px solid rgba(51,255,51,0.4); padding: 10px 14px; line-height: 1.5; }
      #briefing b { text-transform: uppercase; }
      #meta { display: flex; flex-wrap: wrap; gap: 8px 24px; font-size: 0.9rem; opacity: 0.85; }
      #timer { font-weight: bold; }
      #timer.low { animation: blink 0.5s steps(1) infinite; }
      @keyframes blink { 50% { opacity: 0.15; } }
      #editor {
        width: 100%; min-height: 300px; resize: vertical;
        background: rgba(51,255,51,0.03); border: 1px solid rgba(51,255,51,0.5);
        color: #9dffb0; caret-color: #33ff33;
        font-family: inherit; font-size: 1rem; line-height: 1.4; white-space: pre;
        padding: 10px 12px; outline: none;
      }
      #editor:focus { border-color: #33ff33; background: rgba(51,255,51,0.06); }
      #actions { display: flex; gap: 12px; align-items: center; }
      button {
        font-family: inherit; background: rgba(51,255,51,0.12); border: 1px solid #33ff33;
        color: #33ff33; padding: 8px 18px; cursor: pointer; letter-spacing: 0.05em;
      }
      button:hover { background: rgba(51,255,51,0.25); }
      #hint { opacity: 0.6; font-size: 0.85rem; }
      #statusbar {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 7;
        background: #061006; border-top: 1px solid rgba(51,255,51,0.4);
        color: #33ff33; font-size: 0.85rem; padding: 8px clamp(16px, 4vw, 56px);
        display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
      }
      #overlay {
        display: none; position: fixed; inset: 0; z-index: 10; background: rgba(0,0,0,0.92);
        align-items: center; justify-content: center; text-align: center;
      }
      #overlay-box {
        border: 1px solid #33ff33; padding: 30px 38px;
        display: flex; flex-direction: column; gap: 16px; align-items: center; max-width: 90vw;
      }
      #overlay-title { font-size: 1.6rem; font-weight: bold; }
      #overlay-title.fail-title { color: #ff5555; }
      #overlay-sub { opacity: 0.85; }
      .overlay-actions { display: flex; gap: 14px; }
      a.back { color: #33ff33; text-decoration: none; border: 1px solid #33ff33; padding: 8px 18px; }
      a.back:hover { background: rgba(51,255,51,0.2); }
    `;
    document.head.appendChild(style);

    document.body.innerHTML = `
      <pre id="boot"></pre>
      <div id="challenge">
        <div id="briefing"><b>&gt; task:</b> ${challenge.description}</div>
        <div id="meta">
          <span>lang: ${challenge.language}</span>
          <span id="timer">time: 00:00</span>
        </div>
        <textarea id="editor" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
        <div id="actions">
          <button id="submit-btn">./run</button>
          <span id="hint">(ctrl+enter)</span>
        </div>
      </div>
      <div id="statusbar">
        <span>90s :: ${challenge.id} &nbsp;(${challengeNumber}/${challenges.length})</span>
        <span>^x exit&nbsp;&nbsp;ctrl+enter=compile &amp; run</span>
      </div>
      <div id="overlay">
        <div id="overlay-box">
          <div id="overlay-title"></div>
          <div id="overlay-sub"></div>
          <div class="overlay-actions">
            <button id="retry-btn">try again</button>
            <button id="new-challenge-btn" style="display:none">new challenge</button>
            <a class="back" href="../">back to map</a>
          </div>
        </div>
      </div>
    `;
}

// ---------- skin: Windows 95 / Borland Delphi MDI ----------
function buildDelphiSkin(): void {
    const style = document.createElement("style");
    style.textContent = `
      *, *::before, *::after { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; min-height: 100vh; background: #c0c0c0; color: #000; }
      body {
        font-family: "Tahoma", "MS Sans Serif", Arial, sans-serif;
        padding: 20px clamp(8px, 3vw, 48px) 44px;
        display: flex; flex-direction: column; align-items: center;
      }
      #challenge { display: none; flex-direction: column; width: min(820px, 100%); }
      #win {
        border: 2px solid #fff;
        border-right-color: #404040; border-bottom-color: #404040;
        background: #c0c0c0;
        box-shadow: 1px 1px 0 #000;
      }
      #titlebar {
        background: linear-gradient(to right, #000080, #1084d0);
        color: #fff; font-weight: bold; font-size: 0.9rem;
        padding: 3px 4px 3px 8px;
        display: flex; justify-content: space-between; align-items: center;
      }
      #titlebar .btns { display: flex; gap: 3px; }
      #titlebar .btns span {
        width: 16px; height: 14px; background: #c0c0c0; color: #000;
        border: 1px solid #fff; border-right-color: #404040; border-bottom-color: #404040;
        font-size: 0.65rem; line-height: 12px; text-align: center;
      }
      #toolbar, #palette {
        display: flex; gap: 4px; padding: 4px 6px;
        background: #c0c0c0; border-bottom: 1px solid #808080;
      }
      #toolbar button, .palette-icon {
        width: 26px; height: 24px; font-size: 0.75rem;
        background: #c0c0c0; border: 1px solid #fff;
        border-right-color: #404040; border-bottom-color: #404040;
        display: flex; align-items: center; justify-content: center; cursor: pointer;
      }
      .palette-icon { font-size: 0.7rem; font-weight: bold; }
      #briefing { padding: 10px 12px; background: #ffffe1; border: 1px solid #808080; margin: 8px; font-size: 0.9rem; line-height: 1.4; }
      #meta { display: flex; justify-content: space-between; padding: 0 12px 4px; font-size: 0.85rem; }
      #timer.low { color: #aa0000; font-weight: bold; }
      #editor {
        width: calc(100% - 16px); margin: 0 8px 8px; min-height: 260px; resize: vertical;
        background: #fff; color: #000; border: 2px solid #404040; border-right-color: #fff; border-bottom-color: #fff;
        font-family: "Courier New", monospace; font-size: 0.95rem; line-height: 1.4; white-space: pre;
        padding: 6px 8px; outline: none;
      }
      #actions { display: flex; gap: 10px; align-items: center; padding: 0 8px 8px; }
      #actions button {
        font-family: inherit; background: #c0c0c0; border: 2px solid #fff;
        border-right-color: #404040; border-bottom-color: #404040;
        padding: 5px 16px; cursor: pointer;
      }
      #actions button:active { border-color: #404040 #fff #fff #404040; }
      #hint { font-size: 0.8rem; color: #404040; }
      #statusbar2 {
        display: flex; gap: 16px; padding: 3px 8px; font-size: 0.8rem;
        border-top: 1px solid #fff;
      }
      #statusbar2 span {
        border: 1px solid #808080; border-right-color: #fff; border-bottom-color: #fff;
        padding: 1px 8px;
      }
      #overlay {
        display: none; position: fixed; inset: 0; z-index: 10; background: rgba(0,0,0,0.35);
        align-items: center; justify-content: center;
      }
      #overlay-box {
        width: min(420px, 90vw); background: #c0c0c0; border: 2px solid #fff; border-right-color: #404040; border-bottom-color: #404040;
        box-shadow: 2px 2px 0 #000;
      }
      #overlay-titlebar {
        background: linear-gradient(to right, #000080, #1084d0); color: #fff; font-weight: bold;
        padding: 3px 8px; font-size: 0.85rem;
      }
      #overlay-title { padding: 16px 16px 4px; font-weight: bold; }
      #overlay-title.fail-title { color: #aa0000; }
      #overlay-sub { padding: 0 16px 14px; font-size: 0.88rem; }
      .overlay-actions { display: flex; gap: 10px; padding: 0 16px 16px; }
      .overlay-actions button, a.back {
        font-family: inherit; background: #c0c0c0; border: 2px solid #fff;
        border-right-color: #404040; border-bottom-color: #404040;
        padding: 6px 16px; cursor: pointer; color: #000; text-decoration: none;
      }
    `;
    document.head.appendChild(style);

    document.body.innerHTML = `
      <div id="challenge">
        <div id="win">
          <div id="titlebar">
            <span>Delphi 1.0 - ${env.host}</span>
            <span class="btns"><span>_</span><span>&#9633;</span><span>&times;</span></span>
          </div>
          <div id="toolbar">
            <button title="Open">&#128194;</button>
            <button title="Save">&#128190;</button>
            <button title="Run">&#9654;</button>
          </div>
          <div id="palette">
            <span class="palette-icon" style="color:#000080;">Ab</span>
            <span class="palette-icon" style="color:#800000;">[ ]</span>
            <span class="palette-icon" style="color:#006000;">( )</span>
            <span class="palette-icon" style="color:#404040;">&#9744;</span>
          </div>
          <div id="briefing">${challenge.description}</div>
          <div id="meta">
            <span>LANG: ${challenge.language}</span>
            <span id="timer">00:00</span>
          </div>
          <textarea id="editor" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
          <div id="actions">
            <button id="submit-btn">Compile &amp; Run (F9)</button>
            <span id="hint">Ctrl+Enter</span>
          </div>
          <div id="statusbar2">
            <span id="lncol">Ln 1, Col 1</span>
            <span>INSERT</span>
            <span>Modified</span>
          </div>
        </div>
      </div>
      <div id="overlay">
        <div id="overlay-box">
          <div id="overlay-titlebar">RAR</div>
          <div id="overlay-title"></div>
          <div id="overlay-sub"></div>
          <div class="overlay-actions">
            <button id="retry-btn">Try Again</button>
            <button id="new-challenge-btn" style="display:none">New Challenge</button>
            <a class="back" href="../">Back to Map</a>
          </div>
        </div>
      </div>
    `;

    const editorEl = document.getElementById("editor") as HTMLTextAreaElement;
    const lnColEl = document.getElementById("lncol")!;
    function updateLnCol(): void {
        const pos = editorEl.selectionStart;
        const before = editorEl.value.slice(0, pos);
        const rows = before.split("\n");
        lnColEl.textContent = `Ln ${rows.length}, Col ${rows[rows.length - 1].length + 1}`;
    }
    editorEl.addEventListener("keyup", updateLnCol);
    editorEl.addEventListener("click", updateLnCol);
    editorEl.addEventListener("input", updateLnCol);
}

if (env.skin === "delphi") {
    buildDelphiSkin();
} else {
    buildUnixSkin();
}

// ---------- shared game logic (skin-agnostic: same element ids either way) ----------
const challengeEl = document.getElementById("challenge")!;
const editor = document.getElementById("editor") as HTMLTextAreaElement;
const timerEl = document.getElementById("timer")!;
const submitBtn = document.getElementById("submit-btn") as HTMLButtonElement;
const retryBtn = document.getElementById("retry-btn") as HTMLButtonElement;
const newChallengeBtn = document.getElementById("new-challenge-btn") as HTMLButtonElement;
const overlay = document.getElementById("overlay")!;
const overlayTitle = document.getElementById("overlay-title")!;
const overlaySub = document.getElementById("overlay-sub")!;

let timeLeft = challenge.timeLimit;
let timerHandle: number | undefined;
let finished = false;

function formatTime(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function startTimer(): void {
    timeLeft = challenge.timeLimit;
    timerEl.textContent = formatTime(timeLeft);
    timerEl.classList.remove("low");
    window.clearInterval(timerHandle);
    timerHandle = window.setInterval(() => {
        timeLeft -= 1;
        timerEl.textContent = formatTime(Math.max(timeLeft, 0));
        if (timeLeft <= 10) timerEl.classList.add("low");
        if (timeLeft <= 0) {
            window.clearInterval(timerHandle);
            finish(false, "*** time expired ***", "Program was not finished in time.");
        }
    }, 1000);
}

function finish(success: boolean, title: string, sub: string): void {
    if (finished) return;
    finished = true;
    window.clearInterval(timerHandle);
    overlayTitle.textContent = title;
    overlayTitle.classList.toggle("fail-title", !success);
    overlaySub.textContent = sub;
    newChallengeBtn.style.display = success ? "inline-block" : "none";
    overlay.style.display = "flex";
}

function resetChallenge(): void {
    finished = false;
    editor.value = challenge.brokenCode;
    overlay.style.display = "none";
    startTimer();
    editor.focus();
}

function submit(): void {
    if (finished) return;
    const ok = normalize(editor.value, challenge.language) === normalize(challenge.solution, challenge.language);
    if (ok) {
        finish(true, "*** program fixed ***", `Runs correctly. Time remaining: ${formatTime(Math.max(timeLeft, 0))}`);
    } else {
        finish(false, "*** error in program ***", "Output doesn't match what's expected. Try again.");
    }
}

submitBtn.addEventListener("click", submit);
retryBtn.addEventListener("click", resetChallenge);
newChallengeBtn.addEventListener("click", () => {
    sessionStorage.setItem(nextChallengeStorageKey, challenge.id);
    window.location.reload();
});
editor.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submit();
    }
    if (e.key === "Tab") {
        e.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.value = editor.value.slice(0, start) + "    " + editor.value.slice(end);
        editor.selectionStart = start + 4;
        editor.selectionEnd = start + 4;
    }
});

function revealChallenge(): void {
    challengeEl.style.display = "flex";
    editor.value = challenge.brokenCode;
    startTimer();
}

// Unix skin types in its boot banner first; Delphi skin just opens (no boot
// sequence makes sense for a GUI IDE splash the same way a terminal login does).
if (env.skin === "unix") {
    const bootEl = document.getElementById("boot")!;
    let aborted = false;
    let bootDone = false;

    async function typeLines(lines: string[], el: HTMLElement): Promise<void> {
        for (const line of lines) {
            for (const ch of line) {
                if (aborted) return;
                el.textContent += ch;
                await new Promise((r) => setTimeout(r, 8));
            }
            if (aborted) return;
            el.textContent += "\n";
            await new Promise((r) => setTimeout(r, 90));
        }
    }

    function doReveal(): void {
        if (bootDone) return;
        bootDone = true;
        revealChallenge();
    }

    function skipBoot(): void {
        if (bootDone) return;
        aborted = true;
        bootEl.textContent = env.bootLines.join("\n") + "\n";
        doReveal();
    }

    window.addEventListener("keydown", skipBoot, { once: true });
    window.addEventListener("pointerdown", skipBoot, { once: true });

    typeLines(env.bootLines, bootEl).then(doReveal);
} else {
    revealChallenge();
}
