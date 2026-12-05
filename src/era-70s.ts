// 1970s era IDE: pure-black amber-phosphor terminal (IBM 3270 / TSO-ISPF /
// teletype aesthetic per CLAUDE.md). One challenge is picked at random from
// the pool; the player edits in place and submits before the clock runs out.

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
        id: "70s-unix-v1-dirluk",
        description:
            "DIRLUK must advance the R1 pointer by a full 10 bytes (2 for the i-number + 8 for the name) to reach each next record, but MACRO-11 reads a number with no trailing dot as octal, so the routine now skips the wrong number of bytes and walks off the directory records - fix the line that advances R1.",
        brokenCode: `\t.TITLE  DIRLUK
;
; DIRLUK - looks up a filename in an old Unix (PDP-11) directory
;
; In:     R0 = address of the name being searched for (8 bytes, zero-padded)
;         R1 = address of the directory records buffer
;         R2 = number of records in the buffer
; Out:    R0 = i-number of the found file, or 0 if not found
;
; Record (10 bytes):  .WORD i-number   (0 = empty slot)
;                      8 bytes of name
;
DIRLUK: MOV     R3,-(SP)        ; save the registers we use
        MOV     R4,-(SP)
        MOV     R5,-(SP)
NEXT:   TST     R2              ; any records left?
        BEQ     NOTFND
        TST     (R1)            ; i-number 0 = empty slot
        BEQ     SKIP
        MOV     R0,R3           ; R3 = pointer to the name being searched for
        MOV     R1,R4           ; R4 = pointer to the name in this record
        ADD     #2,R4           ; name starts after the i-number (2 bytes)
        MOV     #8.,R5          ; byte counter (8. = decimal!)
CMPLP:  CMPB    (R3)+,(R4)+     ; compare one byte at a time
        BNE     SKIP            ; differ -> next record
        DEC     R5
        BNE     CMPLP
        BR      FOUND           ; all 8 bytes matched
SKIP:   ADD     #10,R1          ; advance R1 to the next record (10 bytes)
        DEC     R2
        BR      NEXT
FOUND:  MOV     (R1),R0         ; i-number is the first word of the record
        BR      DONE
NOTFND: CLR     R0
DONE:   MOV     (SP)+,R5        ; restore registers in reverse order
        MOV     (SP)+,R4
        MOV     (SP)+,R3
        RTS     PC`,
        solution: `\t.TITLE  DIRLUK
;
; DIRLUK - looks up a filename in an old Unix (PDP-11) directory
;
; In:     R0 = address of the name being searched for (8 bytes, zero-padded)
;         R1 = address of the directory records buffer
;         R2 = number of records in the buffer
; Out:    R0 = i-number of the found file, or 0 if not found
;
; Record (10 bytes):  .WORD i-number   (0 = empty slot)
;                      8 bytes of name
;
DIRLUK: MOV     R3,-(SP)        ; save the registers we use
        MOV     R4,-(SP)
        MOV     R5,-(SP)
NEXT:   TST     R2              ; any records left?
        BEQ     NOTFND
        TST     (R1)            ; i-number 0 = empty slot
        BEQ     SKIP
        MOV     R0,R3           ; R3 = pointer to the name being searched for
        MOV     R1,R4           ; R4 = pointer to the name in this record
        ADD     #2,R4           ; name starts after the i-number (2 bytes)
        MOV     #8.,R5          ; byte counter (8. = decimal!)
CMPLP:  CMPB    (R3)+,(R4)+     ; compare one byte at a time
        BNE     SKIP            ; differ -> next record
        DEC     R5
        BNE     CMPLP
        BR      FOUND           ; all 8 bytes matched
SKIP:   ADD     #10.,R1         ; advance R1 to the next record (10 bytes)
        DEC     R2
        BR      NEXT
FOUND:  MOV     (R1),R0         ; i-number is the first word of the record
        BR      DONE
NOTFND: CLR     R0
DONE:   MOV     (SP)+,R5        ; restore registers in reverse order
        MOV     (SP)+,R4
        MOV     (SP)+,R3
        RTS     PC`,
        timeLimit: 120,
        language: "macro-11-asm",
        editableLines: [29],
        hint: "In MACRO-11, a number with no trailing dot is read as octal, not decimal - look at how the byte counter above (#8.) was written, and apply the same fix to the ADD right after SKIP:.",
    },
    {
        id: "70s-apollo11-executive",
        description:
            "After alarm 1202, the Apollo Executive is only allowed to discard non-critical jobs (the DISPLAY job), never a critical one like navigation (the SERVICER), but restart() here discards every occupied slot regardless of importance - complete the condition so critical jobs survive the restart.",
        brokenCode: `/* apollo1202.c - simplified AGC Executive and the 1202 alarm */
#include <stdio.h>

#define NCORESETS 7      /* small, fixed number of job slots */

typedef struct {
    int occupied;
    int priority;       /* higher number = more important job, runs first */
    int cost;            /* how much CPU time the job takes */
    int critical;        /* 1 = job must survive a restart */
    const char *name;
} CoreSet;

static CoreSet cs[NCORESETS];

static void program_alarm(int code) { printf("  *** PROGRAM ALARM %d ***\\n", code); }

/* Software restart (on the AGC: BAILOUT). May discard EVERYTHING EXCEPT critical jobs. */
static void restart(void)
{
    for (int i = 0; i < NCORESETS; i++)
        if (cs[i].occupied)
            cs[i].occupied = 0;
}

static int find_free_slot(void)
{
    for (int i = 0; i < NCORESETS; i++)
        if (!cs[i].occupied)
            return i;
    return -1;
}

/* Schedule a new job. Returns the core set index, or -1 if even a restart didn't help. */
static int schedule_job(const char *name, int priority, int cost, int critical)
{
    int i = find_free_slot();
    if (i < 0) {
        program_alarm(1202);
        restart();
        i = find_free_slot();
        if (i < 0)
            return -1;
    }
    cs[i].occupied = 1;
    cs[i].priority = priority;
    cs[i].cost = cost;
    cs[i].critical = critical;
    cs[i].name = name;
    return i;
}`,
        solution: `/* apollo1202.c - simplified AGC Executive and the 1202 alarm */
#include <stdio.h>

#define NCORESETS 7      /* small, fixed number of job slots */

typedef struct {
    int occupied;
    int priority;       /* higher number = more important job, runs first */
    int cost;            /* how much CPU time the job takes */
    int critical;        /* 1 = job must survive a restart */
    const char *name;
} CoreSet;

static CoreSet cs[NCORESETS];

static void program_alarm(int code) { printf("  *** PROGRAM ALARM %d ***\\n", code); }

/* Software restart (on the AGC: BAILOUT). May discard EVERYTHING EXCEPT critical jobs. */
static void restart(void)
{
    for (int i = 0; i < NCORESETS; i++)
        if (cs[i].occupied && !cs[i].critical)
            cs[i].occupied = 0;
}

static int find_free_slot(void)
{
    for (int i = 0; i < NCORESETS; i++)
        if (!cs[i].occupied)
            return i;
    return -1;
}

/* Schedule a new job. Returns the core set index, or -1 if even a restart didn't help. */
static int schedule_job(const char *name, int priority, int cost, int critical)
{
    int i = find_free_slot();
    if (i < 0) {
        program_alarm(1202);
        restart();
        i = find_free_slot();
        if (i < 0)
            return -1;
    }
    cs[i].occupied = 1;
    cs[i].priority = priority;
    cs[i].cost = cost;
    cs[i].critical = critical;
    cs[i].name = name;
    return i;
}`,
        timeLimit: 120,
        language: "c",
        editableLines: [22],
        hint: "The CoreSet struct already has a critical field - restart() needs to check it before clearing a slot, not just check occupied.",
    },
    {
        id: "70s-atari2600-posobject",
        description:
            "PosObject computes the sprite's fine horizontal position by subtracting 15 in a loop, but that loop only computes correctly on the 6502 if the carry flag is set beforehand (SEC) - here it has been mistakenly cleared instead (CLC), so every object ends up shifted one pixel to the left - fix the instruction right before the .Div15 loop.",
        brokenCode: `        processor 6502
        include "vcs.h"          ; standard TIA register names

; PosObject - sets the fine horizontal position of an object (0-159)
; In: A = X coordinate, X register = which object (0=P0,1=P1,2=M0,3=M1,4=BL)
PosObject:
        sta     WSYNC           ; wait for the start of a new scanline
        clc                     ; prepare for dividing by 15
.Div15:
        sbc     #15             ; subtract 15 until the result goes negative
        bcs     .Div15
        eor     #7              ; remainder -> fine motion
        asl
        asl
        asl
        asl                     ; HMxx registers use the upper 4 bits
        sta     HMP0,x          ; remember the fine motion value
        sta     RESP0,x         ; coarse: object is HERE, wherever the beam is now
        rts

; Call site, in the per-frame code (during vertical blank):
        lda     PlayerX
        ldx     #0
        jsr     PosObject
        sta     HMOVE           ; apply fine motion to everything at once`,
        solution: `        processor 6502
        include "vcs.h"          ; standard TIA register names

; PosObject - sets the fine horizontal position of an object (0-159)
; In: A = X coordinate, X register = which object (0=P0,1=P1,2=M0,3=M1,4=BL)
PosObject:
        sta     WSYNC           ; wait for the start of a new scanline
        sec                     ; prepare for dividing by 15
.Div15:
        sbc     #15             ; subtract 15 until the result goes negative
        bcs     .Div15
        eor     #7              ; remainder -> fine motion
        asl
        asl
        asl
        asl                     ; HMxx registers use the upper 4 bits
        sta     HMP0,x          ; remember the fine motion value
        sta     RESP0,x         ; coarse: object is HERE, wherever the beam is now
        rts

; Call site, in the per-frame code (during vertical blank):
        lda     PlayerX
        ldx     #0
        jsr     PosObject
        sta     HMOVE           ; apply fine motion to everything at once`,
        timeLimit: 120,
        language: "6502-asm",
        editableLines: [8],
        hint: "A subtract loop on the 6502 needs the carry flag SET before the first SBC, not cleared - check the instruction right before .Div15:.",
    },
    {
        id: "70s-fortran-weather-station",
        description:
            "FORTRAN 77 without IMPLICIT NONE assigns a variable's type from the first letter of its name - letters I through N mean INTEGER - and the variable MEAN is never explicitly declared REAL, so the average temperature gets truncated to a whole number instead of staying 13.54 - add MEAN to the REAL declaration.",
        brokenCode: `      PROGRAM TEMPER
C     TEMPER - AVERAGE TEMPERATURE (1978 STYLE)
      DIMENSION TEMP(100)
      REAL TEMP, SUM
      DATA N /7/
      DATA (TEMP(I), I=1,7) /12.5, 14.0, 13.2, 15.8, 11.9, 14.4, 13.0/
C
      SUM = 0.0
      DO 10 I = 1, N
        SUM = SUM + TEMP(I)
   10 CONTINUE
      MEAN = SUM / N
C
      PRINT *, 'AVERAGE =', MEAN
      STOP
      END`,
        solution: `      PROGRAM TEMPER
C     TEMPER - AVERAGE TEMPERATURE (1978 STYLE)
      DIMENSION TEMP(100)
      REAL TEMP, SUM, MEAN
      DATA N /7/
      DATA (TEMP(I), I=1,7) /12.5, 14.0, 13.2, 15.8, 11.9, 14.4, 13.0/
C
      SUM = 0.0
      DO 10 I = 1, N
        SUM = SUM + TEMP(I)
   10 CONTINUE
      MEAN = SUM / N
C
      PRINT *, 'AVERAGE =', MEAN
      STOP
      END`,
        timeLimit: 120,
        language: "fortran",
        editableLines: [4],
        hint: "FORTRAN's implicit typing rule: names starting with I-N default to INTEGER. MEAN falls in that range and needs an explicit REAL declaration.",
    },
    {
        id: "70s-cobol-age-y2k",
        description:
            "To correctly 'expand' a two-digit year before subtracting, the EXPAND-YEAR paragraph must add 2000 when the year is less than the pivot (00-29 are 20xx) and 1900 otherwise (30-99 are 19xx), but the constants are swapped here so everyone gets the wrong birth decade - swap the two constants back in the ADD statements.",
        brokenCode: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. AGECALC.
      * COMPUTES A POLICYHOLDER'S AGE (1975 STYLE, "FIXED" FOR 2003.)
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01  CURRENT-YR     PIC 99 VALUE 03.
       01  PIVOT          PIC 99 VALUE 30.
       01  BIRTH-YR       PIC 99 VALUE 42.
       01  YR2            PIC 99.
       01  YR4            PIC 9(4).
       01  CUR4           PIC 9(4).
       01  AGE            PIC 99.
       01  AGE-DISPLAY    PIC Z9.
      *
       PROCEDURE DIVISION.
       MAIN-PARA.
           MOVE CURRENT-YR TO YR2.
           PERFORM EXPAND-YEAR.
           MOVE YR4 TO CUR4.
           MOVE BIRTH-YR TO YR2.
           PERFORM EXPAND-YEAR.
           SUBTRACT YR4 FROM CUR4 GIVING AGE.
           MOVE AGE TO AGE-DISPLAY.
           DISPLAY "AGE: " AGE-DISPLAY.
           STOP RUN.
      *
      * WINDOWING: YEARS 00-29 ARE 20XX, YEARS 30-99 ARE 19XX
       EXPAND-YEAR.
           IF YR2 < PIVOT
               ADD 1900 TO YR2 GIVING YR4
           ELSE
               ADD 2000 TO YR2 GIVING YR4.`,
        solution: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. AGECALC.
      * COMPUTES A POLICYHOLDER'S AGE (1975 STYLE, "FIXED" FOR 2003.)
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01  CURRENT-YR     PIC 99 VALUE 03.
       01  PIVOT          PIC 99 VALUE 30.
       01  BIRTH-YR       PIC 99 VALUE 42.
       01  YR2            PIC 99.
       01  YR4            PIC 9(4).
       01  CUR4           PIC 9(4).
       01  AGE            PIC 99.
       01  AGE-DISPLAY    PIC Z9.
      *
       PROCEDURE DIVISION.
       MAIN-PARA.
           MOVE CURRENT-YR TO YR2.
           PERFORM EXPAND-YEAR.
           MOVE YR4 TO CUR4.
           MOVE BIRTH-YR TO YR2.
           PERFORM EXPAND-YEAR.
           SUBTRACT YR4 FROM CUR4 GIVING AGE.
           MOVE AGE TO AGE-DISPLAY.
           DISPLAY "AGE: " AGE-DISPLAY.
           STOP RUN.
      *
      * WINDOWING: YEARS 00-29 ARE 20XX, YEARS 30-99 ARE 19XX
       EXPAND-YEAR.
           IF YR2 < PIVOT
               ADD 2000 TO YR2 GIVING YR4
           ELSE
               ADD 1900 TO YR2 GIVING YR4.`,
        timeLimit: 120,
        language: "cobol",
        editableLines: [30, 32],
        hint: "Re-read the WINDOWING comment just above EXPAND-YEAR: years 00-29 should become 20xx and 30-99 should become 19xx - the two ADD constants are currently backwards.",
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

// Flavour text per language: the boot banner each challenge "logs into",
// so the chrome nods at the real historical system behind the exercise.
const SYSTEM_BANNERS: Record<string, string[]> = {
    "macro-11-asm": [
        "DEC PDP-11/40 TIMESHARING SYSTEM",
        "UNIX V6 -- TTY33 (110 BAUD)",
        "",
        "login: STUDENT",
        "password:",
        "",
        "$ ed dirluk.s",
    ],
    c: [
        "MIT INSTRUMENTATION LABORATORY",
        "APOLLO GUIDANCE COMPUTER -- GROUND SIMULATOR",
        "LOADING EXECUTIVE ... OK",
        "",
        "$ vi apollo1202.c",
    ],
    "6502-asm": [
        "ATARI VCS DEVELOPMENT TERMINAL",
        "CROSS-ASSEMBLER: DASM 6502 (HOST: PDP-11/70)",
        "",
        "$ ed posobject.asm",
    ],
    fortran: [
        "IBM SYSTEM/370 -- OS/MVT BATCH MONITOR",
        "//TEMPER   JOB  (COMPILE,GO),'WEATHER STATION'",
        "//STEP1    EXEC FORTGCLG",
        "READY",
    ],
    cobol: [
        "IBM 3270 DISPLAY STATION",
        "TSO/ISPF -- LOGON APPLID(TSO) ACCT(1975)",
        "PANEL: EDIT AGECALC.COB",
    ],
};

const nextChallengeStorageKey = "rusty-70s-next-challenge";
const previousChallengeId = sessionStorage.getItem(nextChallengeStorageKey);
sessionStorage.removeItem(nextChallengeStorageKey);
const availableChallenges = challenges.filter(({ id }) => id !== previousChallengeId);
const challenge = availableChallenges[Math.floor(Math.random() * availableChallenges.length)]!;
const challengeNumber = challenges.indexOf(challenge) + 1;
const banner = SYSTEM_BANNERS[challenge.language] ?? ["SYSTEM READY"];

document.title = `70s :: ${challenge.id}`;

// ---------- styles ----------
const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; min-height: 100vh;
    background: #000;
    color: #ffb000;
  }
  body {
    position: relative;
    overflow-x: hidden;
    font-family: "Courier New", Consolas, monospace;
    padding: 24px clamp(16px, 4vw, 64px) 90px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  body::before {
    content: "";
    position: fixed; inset: 0; pointer-events: none; z-index: 5;
    background: repeating-linear-gradient(
      to bottom,
      rgba(0,0,0,0) 0px, rgba(0,0,0,0) 1px,
      rgba(0,0,0,0.25) 2px, rgba(0,0,0,0.25) 3px
    );
  }
  body::after {
    content: "";
    position: fixed; inset: 0; pointer-events: none; z-index: 6;
    box-shadow: inset 0 0 160px 40px rgba(0,0,0,0.85);
  }
  #boot {
    white-space: pre-wrap;
    margin: 0;
    text-transform: uppercase;
    opacity: 0.9;
  }
  #challenge { display: none; flex-direction: column; gap: 10px; }
  #briefing {
    border: 1px solid rgba(255,176,0,0.4);
    padding: 10px 14px;
    line-height: 1.5;
  }
  #briefing b { text-transform: uppercase; }
  #meta {
    display: flex; flex-wrap: wrap; gap: 8px 24px;
    text-transform: uppercase; font-size: 0.9rem; opacity: 0.85;
  }
  #timer { font-weight: bold; }
  #timer.low { animation: blink 0.5s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0.15; } }
  #ruler { white-space: pre; opacity: 0.5; font-size: 0.85rem; }
  #editor {
    width: 100%;
    min-height: 320px;
    resize: vertical;
    background: rgba(255,176,0,0.03);
    border: 1px solid rgba(255,176,0,0.5);
    color: #ffd166;
    caret-color: #ffb000;
    font-family: inherit;
    font-size: 1rem;
    line-height: 1.4;
    white-space: pre;
    padding: 10px 12px;
    outline: none;
  }
  #editor:focus { border-color: #ffb000; background: rgba(255,176,0,0.06); }
  #actions { display: flex; gap: 12px; align-items: center; }
  button {
    font-family: inherit;
    background: rgba(255,176,0,0.12);
    border: 1px solid #ffb000;
    color: #ffb000;
    text-transform: uppercase;
    padding: 8px 18px;
    cursor: pointer;
    letter-spacing: 0.05em;
  }
  button:hover { background: rgba(255,176,0,0.25); }
  #hint { opacity: 0.6; font-size: 0.85rem; }
  #statusbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 7;
    background: #1a0f00;
    border-top: 1px solid rgba(255,176,0,0.4);
    color: #ffb000;
    font-size: 0.85rem;
    padding: 8px clamp(16px, 4vw, 64px);
    text-transform: uppercase;
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
  }
  #overlay {
    display: none;
    position: fixed; inset: 0; z-index: 10;
    background: rgba(0,0,0,0.92);
    align-items: center; justify-content: center;
    text-align: center;
  }
  #overlay-box {
    border: 1px solid #ffb000;
    padding: 32px 40px;
    display: flex; flex-direction: column; gap: 16px; align-items: center;
    max-width: 90vw;
  }
  #overlay-title { font-size: 1.8rem; font-weight: bold; text-transform: uppercase; }
  #overlay-title.fail-title { color: #ff5555; }
  #overlay-sub { opacity: 0.85; }
  .overlay-actions { display: flex; gap: 14px; }
  a.back {
    color: #ffb000; text-decoration: none; border: 1px solid #ffb000;
    padding: 8px 18px; text-transform: uppercase;
  }
  a.back:hover { background: rgba(255,176,0,0.2); }
`;
document.head.appendChild(style);

// ---------- markup ----------
document.body.innerHTML = `
  <pre id="boot"></pre>
  <div id="challenge">
    <div id="briefing"><b>&gt; TASK:</b> ${challenge.description}</div>
    <div id="meta">
      <span>LANG: ${challenge.language}</span>
      <span id="timer">TIME: 00:00</span>
    </div>
    <pre id="ruler"></pre>
    <textarea id="editor" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <div id="actions">
      <button id="submit-btn">EXECUTE</button>
      <span id="hint">(CTRL+ENTER)</span>
    </div>
  </div>
  <div id="statusbar">
    <span>70S :: ${challenge.id} &nbsp;(${challengeNumber}/${challenges.length})</span>
    <span>PF3=EXIT&nbsp;&nbsp;CTRL+ENTER=RUN</span>
  </div>
  <div id="overlay">
    <div id="overlay-box">
      <div id="overlay-title"></div>
      <div id="overlay-sub"></div>
      <div class="overlay-actions">
        <button id="retry-btn">TRY AGAIN</button>
        <button id="new-challenge-btn" style="display:none">NEW CHALLENGE</button>
        <a class="back" href="../">BACK TO MAP</a>
      </div>
    </div>
  </div>
`;

const bootEl = document.getElementById("boot")!;
const challengeEl = document.getElementById("challenge")!;
const editor = document.getElementById("editor") as HTMLTextAreaElement;
const timerEl = document.getElementById("timer")!;
const rulerEl = document.getElementById("ruler")!;
const submitBtn = document.getElementById("submit-btn") as HTMLButtonElement;
const retryBtn = document.getElementById("retry-btn") as HTMLButtonElement;
const newChallengeBtn = document.getElementById("new-challenge-btn") as HTMLButtonElement;
const overlay = document.getElementById("overlay")!;
const overlayTitle = document.getElementById("overlay-title")!;
const overlaySub = document.getElementById("overlay-sub")!;

// Fixed-column languages (FORTRAN / COBOL) get a tens-column ruler, like the
// coding-sheet guides people used next to the keypunch or 3270 screen.
function buildRuler(): string {
    let s = "";
    for (let i = 1; i <= 72; i++) {
        s += i % 10 === 0 ? String((i / 10) % 10) : ".";
    }
    return s;
}
if (challenge.language === "fortran" || challenge.language === "cobol") {
    rulerEl.textContent = buildRuler();
}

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
    timerEl.textContent = `TIME: ${formatTime(timeLeft)}`;
    timerEl.classList.remove("low");
    window.clearInterval(timerHandle);
    timerHandle = window.setInterval(() => {
        timeLeft -= 1;
        timerEl.textContent = `TIME: ${formatTime(Math.max(timeLeft, 0))}`;
        if (timeLeft <= 10) timerEl.classList.add("low");
        if (timeLeft <= 0) {
            window.clearInterval(timerHandle);
            finish(false, "*** TIME EXPIRED ***", "PROGRAM WAS NOT FINISHED IN TIME.");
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
        finish(true, "*** PROGRAM FIXED ***", `PROGRAM RUNS CORRECTLY. TIME REMAINING: ${formatTime(Math.max(timeLeft, 0))}`);
    } else {
        finish(false, "*** ERROR IN PROGRAM ***", "OUTPUT DOES NOT MATCH EXPECTED. TRY AGAIN.");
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

// ---------- boot typewriter ----------
let aborted = false;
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

let bootDone = false;
function revealChallenge(): void {
    if (bootDone) return;
    bootDone = true;
    challengeEl.style.display = "flex";
    editor.value = challenge.brokenCode;
    startTimer();
}

function skipBoot(): void {
    if (bootDone) return;
    aborted = true;
    bootEl.textContent = banner.join("\n") + "\n";
    revealChallenge();
}

window.addEventListener("keydown", skipBoot, { once: true });
window.addEventListener("pointerdown", skipBoot, { once: true });

typeLines(banner, bootEl).then(revealChallenge);
