import type { Challenge } from "./types.ts";

// Pool for the 90s. Five real projects of the decade (picked by Aleksa): the
// Linux kernel (0.01), Mosaic/Netscape, Super Mario 64, Python/CPython and
// WinRAR. Each challenge is reduced to ONE clear bug inspired by a real story
// behind that software (the code is a simplified version in the spirit of
// the original, not a literal historical source - same approach as the 70s
// and 80s pools).
//
// Four of these five were actually built on plain Unix terminals; only WinRAR
// was built in Borland Delphi on Windows. src/era-90s.ts renders two distinct
// "skins" based on `language` (c -> green-phosphor Unix terminal, pascal ->
// Windows 95 / Delphi MDI chrome) so the IDE matches how each one really
// looked.

const LINUX_001_SCHEDULE: Challenge = {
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
};

const MOSAIC_IMG_SRC: Challenge = {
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
};

const MARIO64_SPEED_CLAMP: Challenge = {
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
};

const PYTHON_LISTAPPEND_REFCOUNT: Challenge = {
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
};

const WINRAR_COMPRESSION_RATIO: Challenge = {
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
};

export const CHALLENGES_90S: Challenge[] = [
    LINUX_001_SCHEDULE,
    MOSAIC_IMG_SRC,
    MARIO64_SPEED_CLAMP,
    PYTHON_LISTAPPEND_REFCOUNT,
    WINRAR_COMPRESSION_RATIO,
];
