import type { Challenge } from "./Challenge.ts";

export const CHALLENGES: Challenge[] = [
    {
        id: "20s-kotlin-ref-not-copy",
        code: `fun main() {
    val list = mutableListOf(1, 2, 3)
    val copy = list
    copy.add(4)
    println(list.size)
}`,
        question: "val copy = list assigns a reference, not a copy. What prints?",
        choices: ["3", "4", "Error", "undefined"],
        correctIndex: 1,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-apply-return",
        code: `fun main() {
    val r = StringBuilder().apply {
        append("hello")
        append(" world")
    }
    println(r)
}`,
        question: "apply runs the block and returns the receiver itself. What prints?",
        choices: ["hello world", "hello", "StringBuilder", "Error"],
        correctIndex: 0,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-sequence-lazy",
        code: `fun main() {
    val seq = generateSequence(1) { it + 1 }
    println(seq.take(3).sum())
}`,
        question: "generateSequence is lazy; take(3) materialises 1,2,3. What prints?",
        choices: ["6", "Error", "3", "1"],
        correctIndex: 0,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-elvis",
        code: `fun main() {
    val x: Int? = null
    val y = x ?: 42
    println(y)
}`,
        question: "x is null so the Elvis operator returns 42. What prints?",
        choices: ["null", "Error", "0", "42"],
        correctIndex: 3,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-filter-sum",
        code: `fun main() {
    val nums = listOf(1, 2, 3, 4, 5)
    println(nums.filter { it > 2 }.sum())
}`,
        question: "filter keeps 3,4,5. 3+4+5 = ? What prints?",
        choices: ["15", "9", "12", "Error"],
        correctIndex: 2,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-destructure",
        code: `fun main() {
    val (a, b) = Pair(10, 20)
    println("${'$'}a + ${'$'}b = ${'$'}{a + b}")
}`,
        question: "Pair destructures to (a, b). What prints?",
        choices: ["a + b = 30", "10 + 20 = 30", "Error", "Pair(10, 20)"],
        correctIndex: 1,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-sorted",
        code: `fun main() {
    val names = listOf("Bob", "Alice", "Carol")
    println(names.sorted().first())
}`,
        question: "sorted() returns alphabetical order. What is first()?",
        choices: ["Bob", "Alice", "Carol", "Error"],
        correctIndex: 1,
        language: "Kotlin",
    },
    {
        id: "20s-kotlin-also-return",
        code: `fun main() {
    val n = 10.also { println(it * 2) }
    println(n)
}`,
        question: "also runs the side-effect and returns the original receiver. What prints SECOND?",
        choices: ["20", "10", "Error", "null"],
        correctIndex: 1,
        language: "Kotlin",
    },
];
