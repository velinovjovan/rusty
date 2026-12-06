
import type { Challenge } from "./Challenge.ts";

export interface Challenge90s extends Challenge {
    banner: string;
}

export const CHALLENGES: Challenge90s[] = [
    {
        id: "90s-c-pointer-arithmetic",
        code: `#include <stdio.h>
int main() {
    int a[] = {10, 20, 30, 40, 50};
    int *p = a + 1;
    printf("%d\\n", *(p + 2) - *p);
    return 0;
}`,
        question: "Pointer arithmetic advances by array elements, not bytes. What is printed?",
        choices: ["10", "20", "30", "40"],
        correctIndex: 2,
        language: "C89",
        banner: "UNIX BSD 4.4 -- WORKSTATION",
    },
    {
        id: "90s-c-pointer-increment",
        code: `#include <stdio.h>
int main() {
    int a[] = {5, 10, 15};
    int *p = a;
    *p++ += 3;
    printf("%d %d\\n", a[0], *p);
    return 0;
}`,
        question: "Post-increment advances the pointer after identifying the original element. What is printed?",
        choices: ["8 10", "5 10", "8 15", "5 15"],
        correctIndex: 0,
        language: "C89",
        banner: "SUNOS 4.1 -- SPARCSTATION",
    },
    {
        id: "90s-c-bitwise-shift",
        code: `#include <stdio.h>
int main() {
    unsigned int x = 0x35;
    x = (x << 2) | (x >> 3);
    printf("%u\\n", x);
    return 0;
}`,
        question: "Evaluate both shifts independently, then combine their results using bitwise OR. What prints?",
        choices: ["212", "214", "216", "220"],
        correctIndex: 1,
        language: "C89",
        banner: "LINUX 1.2 -- KERNEL DEVELOPMENT",
    },
    {
        id: "90s-c-static-variable",
        code: `#include <stdio.h>
int count() {
    static int x = 2;
    x += 3;
    return x;
}
int main() {
    int a = count();
    int b = count();
    printf("%d\\n", a + b);
    return 0;
}`,
        question: "A static local variable retains its value between function calls. What is printed?",
        choices: ["10", "12", "15", "13"],
        correctIndex: 1,
        language: "C89",
        banner: "GCC 2.7 -- LINUX WORKSTATION",
    },
    {
        id: "90s-c-struct-pointer",
        code: `#include <stdio.h>
typedef struct {
    int x;
    int y;
} Point;

int main() {
    Point p = {4, 7};
    Point *ptr = &p;
    ptr->x += ptr->y;
    ptr->y = ptr->x - ptr->y;
    printf("%d %d\\n", p.x, p.y);
    return 0;
}`,
        question: "The arrow operator accesses struct members through a pointer. What are the final values?",
        choices: ["11 4", "11 7", "4 11", "7 4"],
        correctIndex: 0,
        language: "C89",
        banner: "SGI IRIX 5.3 -- MIPS WORKSTATION",
    },
    {
        id: "90s-c-multidimensional-array",
        code: `#include <stdio.h>
int main() {
    int a[2][3] = {
        {1, 2, 3},
        {4, 5, 6}
    };
    printf("%d\\n", *(*(a + 1) + 2));
    return 0;
}`,
        question: "A two-dimensional array is stored in row-major order. What element does this pointer expression access?",
        choices: ["3", "4", "5", "6"],
        correctIndex: 3,
        language: "C89",
        banner: "MS-DOS 6.22 -- 486 DEVELOPMENT PC",
    },
    {
        id: "90s-c-operator-precedence",
        code: `#include <stdio.h>
int main() {
    int x = 5;
    int y = 2;
    int z = 3;
    printf("%d\\n", x & y + z);
    return 0;
}`,
        question: "Addition has higher precedence than bitwise AND. Evaluate the expression. What prints?",
        choices: ["1", "4", "5", "7"],
        correctIndex: 0,
        language: "C89",
        banner: "BORLAND TURBO C 3.0 -- DOS",
    },
    {
        id: "90s-c-recursive-function",
        code: `#include <stdio.h>
int f(int n) {
    if (n <= 1)
        return 1;
    return n * f(n - 2);
}
int main() {
    printf("%d\\n", f(5));
    return 0;
}`,
        question: "The recursive function decreases n by 2 on each call. What does f(5) return?",
        choices: ["15", "24", "120", "60"],
        correctIndex: 3,
        language: "C89",
        banner: "GCC 2.5 -- UNIX DEVELOPMENT",
    },
    {
        id: "90s-c-array-parameter",
        code: `#include <stdio.h>
void modify(int a[]) {
    a[0] += 5;
    a[1] *= 2;
}
int main() {
    int a[] = {3, 4, 5};
    modify(a);
    printf("%d\\n", a[0] + a[1] + a[2]);
    return 0;
}`,
        question: "Array parameters are adjusted to pointers, so modifications affect the original array. What prints?",
        choices: ["12", "17", "16", "20"],
        correctIndex: 1,
        language: "C89",
        banner: "MINIX 2.0 -- 386 WORKSTATION",
    },
];
