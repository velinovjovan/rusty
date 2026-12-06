
import type { Challenge } from "./Challenge.ts";

export const CHALLENGES: Challenge[] = [
    {
        id: "80s-pascal-integer-division",
        code: `program DivTest;
var
    a, b, c: integer;
begin
    a := 17;
    b := 5;
    c := a div b * 2 + a mod b;
    writeln(c);
end.`,
        question: "DIV and MOD have the same precedence as multiplication and are evaluated left to right. What prints?",
        choices: ["7", "8", "9", "10"],
        correctIndex: 2,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-var-parameter",
        code: `program ParamTest;
var
    x, y: integer;

procedure Change(a: integer; var b: integer);
begin
    a := a + 10;
    b := b + a;
end;

begin
    x := 5;
    y := 3;
    Change(x, y);
    writeln(x, ' ', y);
end.`,
        question: "Parameters passed by value cannot modify the original variable, while VAR parameters can. What prints?",
        choices: ["15 18", "5 18", "5 8", "15 8"],
        correctIndex: 1,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-array-loop",
        code: `program ArrayTest;
var
    a: array[1..5] of integer;
    i, s: integer;
begin
    for i := 1 to 5 do
        a[i] := i * i;

    s := 0;
    for i := 2 to 5 do
        s := s + a[i] - a[i-1];

    writeln(s);
end.`,
        question: "The second loop sums consecutive differences of squared array elements. What is the result?",
        choices: ["16", "24", "25", "9"],
        correctIndex: 0,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-string-mutation",
        code: `program StringTest;
var
    s: string;
begin
    s := 'COMPUTER';
    delete(s, 3, 3);
    insert('X', s, 3);
    writeln(s);
end.`,
        question: "DELETE removes 3 characters starting at position 3. INSERT then inserts X at position 3. What prints?",
        choices: ["COXUTER", "COXER", "COMXTER", "COXPUTER"],
        correctIndex: 1,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-nested-loops",
        code: `program LoopTest;
var
    i, j, s: integer;
begin
    s := 0;
    for i := 1 to 3 do
        for j := i to 3 do
            s := s + i * j;
    writeln(s);
end.`,
        question: "The inner loop starts at the current outer-loop index. What is the accumulated sum?",
        choices: ["25", "30", "36", "42"],
        correctIndex: 2,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-function-recursion",
        code: `program RecTest;
function F(n: integer): integer;
begin
    if n <= 1 then
        F := 1
    else
        F := n - F(n - 1);
end;

begin
    writeln(F(5));
end.`,
        question: "The function recursively subtracts the previous result from n. What does F(5) return?",
        choices: ["2", "3", "4", "5"],
        correctIndex: 1,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-set-membership",
        code: `program SetTest;
type
    TSet = set of 1..10;
var
    a, b: TSet;
begin
    a := [1, 3, 5, 7, 9];
    b := [3, 6, 9];

    writeln((a * b = [3, 9]) and
            (a + b = [1, 3, 5, 6, 7, 9]));
end.`,
        question: "In Pascal, * is set intersection and + is set union. What is printed?",
        choices: ["TRUE", "FALSE", "1", "Error"],
        correctIndex: 0,
        language: "Turbo Pascal 3.0",
    },
    {
        id: "80s-pascal-short-circuit",
        code: `program BoolTest;
var
    x, y: integer;
begin
    x := 0;
    y := 10;

    if (x <> 0) and (y div x > 2) then
        writeln('YES')
    else
        writeln('NO');
end.`,
        question: "Turbo Pascal does not guarantee short-circuit Boolean evaluation by default. What happens when the second operand is evaluated?",
        choices: ["Prints YES", "Prints NO", "Division by zero runtime error", "Compile-time error"],
        correctIndex: 2,
        language: "Turbo Pascal 3.0",
    },
];
