import type { Challenge } from "./types.ts";

// Pool for the 70s. Each challenge is reduced to ONE clear bug (instead of
// the original multi-TODO exercises), since the game compares the whole
// text against the solution once time runs out.
// Source: the "70s problem set" worksheet (Unix V1, Apollo 11, Atari 2600,
// FORTRAN 77, COBOL). Altair BASIC intentionally left out.
//
// Note: a few identifiers (DIRLUK, apollo1202.c, PosObject, PROGRAM TEMPER,
// PROGRAM-ID AGECALC) are kept exactly as-is because src/era-70s.ts's boot
// banners reference those exact names/filenames.

const UNIX_V1_DIRLUK: Challenge = {
    id: "70s-unix-v1-dirluk",
    description:
        "DIRLUK must advance the R1 pointer by a full 10 bytes (2 for the i-number + 8 for the name) to reach each next record, but MACRO-11 reads a number with no trailing dot as octal, so the routine now skips the wrong number of bytes and walks off the directory records - fix the line that advances R1.",
    brokenCode: `	.TITLE  DIRLUK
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
    solution: `	.TITLE  DIRLUK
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
};

const APOLLO_EXECUTIVE: Challenge = {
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
};

const ATARI_POSOBJECT: Challenge = {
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
};

const FORTRAN_WEATHER_STATION: Challenge = {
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
};

const COBOL_AGE_Y2K: Challenge = {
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
};

export const CHALLENGES_70S: Challenge[] = [
    UNIX_V1_DIRLUK,
    APOLLO_EXECUTIVE,
    ATARI_POSOBJECT,
    FORTRAN_WEATHER_STATION,
    COBOL_AGE_Y2K,
];
