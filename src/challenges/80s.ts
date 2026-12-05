import type { Challenge } from "./types.ts";

// Pool for the 80s. Each challenge is an authentic bug from a real project/
// environment of the decade - the language and coding style match how those
// people actually wrote code. Source: Windows 1.0 (Microsoft C + Win16 API),
// Turbo Pascal (Borland), "C with Classes" (Stroustrup's cfront, the
// predecessor to C++), the original Tetris (Pascal, Alexey Pajitnov), and
// an Internet checksum routine from the ARPANET "flag day" era (1983).

const WINDOWS1_MSG_LOOP: Challenge = {
    id: "80s-windows1-msgloop",
    description:
        "Windows 1.0's main message loop translates keyboard messages with TranslateMessage, but never dispatches them to the window procedure with DispatchMessage, so WndProc never receives a single click or keystroke - add a call to DispatchMessage(&msg) right after TranslateMessage.",
    brokenCode: `/* hello.c - a Windows 1.0 "Hello" window (Microsoft C 3.0 + Windows SDK) */
int PASCAL WinMain(HANDLE hInstance, HANDLE hPrevInstance,
                    LPSTR lpCmdLine, int nCmdShow)
{
    MSG msg;
    HWND hWnd;

    hWnd = CreateWindow("MyWindow", "Hello, Windows 1.0",
                         WS_OVERLAPPED, 0, 0, 200, 100,
                         NULL, NULL, hInstance, NULL);
    ShowWindow(hWnd, nCmdShow);

    while (GetMessage(&msg, NULL, 0, 0)) {
        TranslateMessage(&msg);    /* keyboard -> WM_CHAR */
    }

    return msg.wParam;
}`,
    solution: `/* hello.c - a Windows 1.0 "Hello" window (Microsoft C 3.0 + Windows SDK) */
int PASCAL WinMain(HANDLE hInstance, HANDLE hPrevInstance,
                    LPSTR lpCmdLine, int nCmdShow)
{
    MSG msg;
    HWND hWnd;

    hWnd = CreateWindow("MyWindow", "Hello, Windows 1.0",
                         WS_OVERLAPPED, 0, 0, 200, 100,
                         NULL, NULL, hInstance, NULL);
    ShowWindow(hWnd, nCmdShow);

    while (GetMessage(&msg, NULL, 0, 0)) {
        TranslateMessage(&msg);    /* keyboard -> WM_CHAR */
        DispatchMessage(&msg);     /* send the message to WndProc */
    }

    return msg.wParam;
}`,
    timeLimit: 90,
    language: "c",
    editableLines: [14, 15],
    hint: "TranslateMessage only converts keystrokes into WM_CHAR messages - it doesn't deliver anything to a window procedure. Every Windows message loop needs a second call right after it.",
};

const TURBO_PASCAL_AVERAGE: Challenge = {
    id: "80s-turbopascal-average",
    description:
        "Turbo Pascal distinguishes = (comparison) from := (assignment), and the loop that sums up the grades uses = instead, so Borland's compiler rejects the program before it even runs - replace = with := in the line that updates total.",
    brokenCode: `PROGRAM Average;
VAR
  grades: ARRAY[1..5] OF INTEGER;
  i, total: INTEGER;
  average: REAL;
BEGIN
  grades[1] := 70;
  grades[2] := 85;
  grades[3] := 90;
  grades[4] := 60;
  grades[5] := 95;
  total := 0;
  FOR i := 1 TO 5 DO
    total = total + grades[i];
  average := total / 5;
  WRITELN('Average: ', average:0:2);
END.`,
    solution: `PROGRAM Average;
VAR
  grades: ARRAY[1..5] OF INTEGER;
  i, total: INTEGER;
  average: REAL;
BEGIN
  grades[1] := 70;
  grades[2] := 85;
  grades[3] := 90;
  grades[4] := 60;
  grades[5] := 95;
  total := 0;
  FOR i := 1 TO 5 DO
    total := total + grades[i];
  average := total / 5;
  WRITELN('Average: ', average:0:2);
END.`,
    timeLimit: 90,
    language: "pascal",
    editableLines: [14],
    hint: "Pascal's assignment operator is := , not = (which is for comparisons only). Check the line inside the FOR loop.",
};

const CWITHCLASSES_STACK: Challenge = {
    id: "80s-cwithclasses-stack",
    description:
        "Stroustrup's cfront translator turns 'C with Classes' into plain C, and the Stack() constructor here never initializes top, so push and pop start from whatever garbage happens to be in memory instead of an empty stack - make the constructor set top to 0.",
    brokenCode: `/* stack.c - "C with Classes" (cfront), a stack of 10 integers */
class Stack {
    int items[10];
    int top;
public:
    Stack() { }
    void push(int x) { items[top] = x; top = top + 1; }
    int pop() { top = top - 1; return items[top]; }
};

main()
{
    Stack s;
    s.push(5);
    s.push(10);
    printf("%d\\n", s.pop());
}`,
    solution: `/* stack.c - "C with Classes" (cfront), a stack of 10 integers */
class Stack {
    int items[10];
    int top;
public:
    Stack() { top = 0; }
    void push(int x) { items[top] = x; top = top + 1; }
    int pop() { top = top - 1; return items[top]; }
};

main()
{
    Stack s;
    s.push(5);
    s.push(10);
    printf("%d\\n", s.pop());
}`,
    timeLimit: 90,
    language: "c-with-classes",
    editableLines: [6],
    hint: "push() and pop() both read and write items[top] - trace through what happens on the very first push() if top was never set.",
};

const TETRIS_COLLISION: Challenge = {
    id: "80s-tetris-collision",
    description:
        "The original Tetris (Alexey Pajitnov, Pascal on an Elektronika 60) lets a falling piece move exactly one cell past the right wall before CanMove stops it, because it compares x to BOARD_WIDTH with > instead of >= - fix the comparison in the condition.",
    brokenCode: `CONST
  BOARD_WIDTH = 10;
  BOARD_HEIGHT = 20;

FUNCTION CanMove(x, y: INTEGER): BOOLEAN;
BEGIN
  IF (x < 0) OR (x > BOARD_WIDTH) OR (y >= BOARD_HEIGHT) THEN
    CanMove := FALSE
  ELSE
    CanMove := TRUE;
END;`,
    solution: `CONST
  BOARD_WIDTH = 10;
  BOARD_HEIGHT = 20;

FUNCTION CanMove(x, y: INTEGER): BOOLEAN;
BEGIN
  IF (x < 0) OR (x >= BOARD_WIDTH) OR (y >= BOARD_HEIGHT) THEN
    CanMove := FALSE
  ELSE
    CanMove := TRUE;
END;`,
    timeLimit: 90,
    language: "pascal",
    editableLines: [7],
    hint: "If BOARD_WIDTH is 10, valid columns are 0 through 9 - figure out which comparison operator correctly excludes column 10.",
};

const ARPANET_CHECKSUM: Challenge = {
    id: "80s-arpanet-checksum",
    description:
        "This is the checksum routine from the era of ARPANET's switch from NCP to TCP/IP (January 1, 1983, the 'flag day') - the function adds up 16-bit words but never folds the carried-out bit back into the sum, so packets that produce a carry get the wrong checksum and are silently dropped - add the loop that folds the carry back in before negating.",
    brokenCode: `/* checksum.c - internet checksum, RFC 1071 style */
unsigned short checksum(unsigned short *buf, int count)
{
    unsigned long sum = 0;

    while (count--) {
        sum += *buf++;
    }

    return (unsigned short)(~sum);
}`,
    solution: `/* checksum.c - internet checksum, RFC 1071 style */
unsigned short checksum(unsigned short *buf, int count)
{
    unsigned long sum = 0;

    while (count--) {
        sum += *buf++;
    }

    while (sum >> 16) {
        sum = (sum & 0xFFFF) + (sum >> 16);
    }

    return (unsigned short)(~sum);
}`,
    timeLimit: 90,
    language: "c",
    editableLines: [9, 10],
    hint: "Adding 16-bit values into a wider accumulator can produce a carry above bit 15 that a plain sum silently throws away - that carry needs to be added back into the lower 16 bits before you negate.",
};

export const CHALLENGES_80S: Challenge[] = [
    WINDOWS1_MSG_LOOP,
    TURBO_PASCAL_AVERAGE,
    CWITHCLASSES_STACK,
    TETRIS_COLLISION,
    ARPANET_CHECKSUM,
];
