
import type { Challenge } from "./Challenge.ts";

export const CHALLENGES: Challenge[] = [
    {
        id: "asm-register-arithmetic",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov eax, 10
    mov ebx, 3
    imul eax, ebx
    sub eax, 4
    cdq
    mov ecx, 2
    idiv ecx

    mov esi, eax
    lea rdi, [rel fmt]
    mov esi, esi
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "What value is printed after the multiplication, subtraction, and signed division?",
        choices: ["11", "13", "15", "28"],
        correctIndex: 0,
        language: "x86-64 NASM",
    },
    {
        id: "asm-bitwise-shift",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov eax, 12
    shl eax, 2
    shr eax, 1
    xor eax, 10
    mov esi, eax
    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "What is the final decimal value after the shift and XOR operations?",
        choices: ["22", "34", "38", "48"],
        correctIndex: 2,
        language: "x86-64 NASM",
    },
    {
        id: "asm-cmp-conditional",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov eax, 15
    cmp eax, 10
    jle smaller

    sub eax, 5
    jmp done

smaller:
    add eax, 5

done:
    mov esi, eax
    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "CMP sets the flags based on EAX - 10. Which branch executes, and what prints?",
        choices: ["10", "15", "20", "5"],
        correctIndex: 0,
        language: "x86-64 NASM",
    },
    {
        id: "asm-register-overwrite",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov eax, 0x12345678
    mov al, 0xFF
    mov ah, 0x01
    shr eax, 8

    mov esi, eax
    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "After modifying AL and AH, what value remains in EAX after the shift?",
        choices: ["119", "4660", "305419775", "4661"],
        correctIndex: 1,
        language: "x86-64 NASM",
    },
    {
        id: "asm-stack-lifo",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov eax, 7
    mov ebx, 12

    push rax
    push rbx

    mov eax, 0
    mov ebx, 0

    pop rax
    pop rbx

    add eax, ebx
    mov esi, eax

    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "Values are pushed onto the stack and then popped in reverse order. What is printed?",
        choices: ["0", "7", "12", "19"],
        correctIndex: 3,
        language: "x86-64 NASM",
    },
    {
        id: "asm-loop-counter",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov ecx, 5
    mov eax, 1

loop_start:
    imul eax, ecx
    dec ecx
    jnz loop_start

    mov esi, eax
    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "The loop multiplies EAX by ECX before decrementing it. What is the final output?",
        choices: ["24", "60", "120", "720"],
        correctIndex: 2,
        language: "x86-64 NASM",
    },
    {
        id: "asm-signed-unsigned",
        code: `section .data
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    mov eax, -5
    cmp eax, 3
    ja unsigned_greater

    mov eax, 1
    jmp done

unsigned_greater:
    mov eax, 0

done:
    mov esi, eax
    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "JA performs an unsigned comparison. What does the program print?",
        choices: ["-5", "1", "0", "3"],
        correctIndex: 2,
        language: "x86-64 NASM",
    },
    {
        id: "asm-addressing-mode",
        code: `section .data
    arr dd 4, 8, 12, 16, 20
    fmt db "%d", 10, 0

section .text
global main
extern printf

main:
    lea rax, [rel arr]
    mov ecx, 2
    mov edx, [rax + rcx*4]
    add edx, [rax + 4]

    mov esi, edx
    lea rdi, [rel fmt]
    xor eax, eax
    call printf

    xor eax, eax
    ret`,
        question: "Each array element occupies 4 bytes. Which elements are accessed, and what is their sum?",
        choices: ["12", "16", "20", "24"],
        correctIndex: 2,
        language: "x86-64 NASM",
    },
];
