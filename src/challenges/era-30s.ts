import type { Challenge } from "./Challenge.ts";

export interface Challenge30s extends Challenge {
    aiHint: string;
}

export const CHALLENGES: Challenge30s[] = [
    {
        id: "30s-python-mutable-default",
        code: `def add(x, lst=[]):
    lst.append(x)
    return lst

print(add(1))
print(add(2))`,
        question: "Mutable default args are created once and shared. What does the SECOND call print?",
        choices: ["[2]", "[1, 2]", "[1]", "Error"],
        correctIndex: 1,
        language: "Python 4.0",
        aiHint: "The default [] is created once at function definition time. Each call without an explicit lst argument shares the SAME list object.",
    },
    {
        id: "30s-python-floor-div-neg",
        code: `print(-7 // 2)`,
        question: "// is floor division, not truncation toward zero. What prints?",
        choices: ["-3", "-4", "3", "-3.5"],
        correctIndex: 1,
        language: "Python 4.0",
        aiHint: "-7 / 2 = -3.5; floor(-3.5) = -4. Python's // always floors toward negative infinity, unlike C which truncates toward zero.",
    },
    {
        id: "30s-python-late-binding",
        code: `funcs = [lambda: i for i in range(3)]
print(funcs[0]())`,
        question: "Lambda captures the variable i by reference, not by value. What prints?",
        choices: ["0", "2", "1", "Error"],
        correctIndex: 1,
        language: "Python 4.0",
        aiHint: "All three lambdas close over the same i. After the loop, i == 2. Calling any of them returns 2.",
    },
    {
        id: "30s-python-list-comp",
        code: `nums = [1, 2, 3, 4, 5]
evens = [x * 2 for x in nums if x % 2 == 0]
print(evens)`,
        question: "Filter: keep only even x (2, 4), then double each. What prints?",
        choices: ["[2, 4, 6, 8, 10]", "[4, 8]", "[2, 4]", "[1, 3, 5]"],
        correctIndex: 1,
        language: "Python 4.0",
        aiHint: "Only x=2 and x=4 pass the filter. 2×2=4, 4×2=8 → [4, 8].",
    },
    {
        id: "30s-python-exception",
        code: `try:
    print(1 / 0)
except ZeroDivisionError:
    print("oops")
print("done")`,
        question: "What does this print? (two separate lines)",
        choices: ["oops only", "Error only", "oops\ndone", "done only"],
        correctIndex: 2,
        language: "Python 4.0",
        aiHint: "The exception is caught, 'oops' is printed, then execution continues normally to print 'done'.",
    },
    {
        id: "30s-python-fstring",
        code: `x = 3.14159
print(f"Pi ≈ {x:.2f}")`,
        question: ":.2f formats to 2 decimal places. What prints?",
        choices: ["Pi ≈ 3.14", "Pi ≈ 3.14159", "Pi ≈ 3.1", "Error"],
        correctIndex: 0,
        language: "Python 4.0",
        aiHint: ":.2f rounds to 2 decimal places: 3.14159 → 3.14.",
    },
    {
        id: "30s-python-class-counter",
        code: `class Robot:
    count = 0
    def activate(self):
        Robot.count += 1

r1 = Robot()
r2 = Robot()
r1.activate()
r2.activate()
r1.activate()
print(Robot.count)`,
        question: "count is a class attribute shared by all instances. 3 activations. What prints?",
        choices: ["2", "1", "3", "6"],
        correctIndex: 2,
        language: "Python 4.0",
        aiHint: "count is on the class, not the instance. Each activate() increments the shared counter. 3 calls → 3.",
    },
    {
        id: "30s-python-generator",
        code: `def squares(n):
    for i in range(n):
        yield i * i

print(list(squares(4)))`,
        question: "range(4) = 0,1,2,3; each squared. What prints?",
        choices: ["[0, 1, 4, 9]", "[1, 4, 9, 16]", "[0, 1, 4]", "[1, 2, 3, 4]"],
        correctIndex: 0,
        language: "Python 4.0",
        aiHint: "0²=0, 1²=1, 2²=4, 3²=9 → [0, 1, 4, 9].",
    },
];
