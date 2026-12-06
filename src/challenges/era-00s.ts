import type { Challenge } from "./Challenge.ts";

export const CHALLENGES: Challenge[] = [
    {
        id: "00s-java-autobox-trap",
        code: `public class Test {
    public static void main(String[] args) {
        Integer a = 128;
        Integer b = 128;
        System.out.println(a == b);
    }
}`,
        question: "Integer cache covers -128 to 127. 128 is outside it. What prints?",
        choices: ["true", "Error", "false", "1"],
        correctIndex: 2,
        language: "Java 1.5",
    },
    {
        id: "00s-java-str-concat",
        code: `public class Test {
    public static void main(String[] args) {
        System.out.println("val: " + 1 + 2);
    }
}`,
        question: "String + int concatenates left-to-right. What prints?",
        choices: ["val: 3", "val: 12", "val: 12.0", "Error"],
        correctIndex: 1,
        language: "Java 1.4",
    },
    {
        id: "00s-java-finally",
        code: `public class Test {
    static int m() {
        try { return 1; }
        finally { return 2; }
    }
    public static void main(String[] args) {
        System.out.println(m());
    }
}`,
        question: "finally always runs and its return overrides try's return. What prints?",
        choices: ["1", "2", "Error", "0"],
        correctIndex: 1,
        language: "Java 1.4",
    },
    {
        id: "00s-java-int-div-double",
        code: `public class Test {
    public static void main(String[] args) {
        System.out.println(5 / 2);
    }
}`,
        question: "Both operands are int — integer division. What prints?",
        choices: ["2", "2.5", "2.0", "Error"],
        correctIndex: 0,
        language: "Java 1.4",
    },
    {
        id: "00s-java-array-length",
        code: `public class Test {
    public static void main(String[] args) {
        int[] a = {10, 20, 30};
        System.out.println(a.length);
    }
}`,
        question: "length is a field, not a method. How many elements are there?",
        choices: ["2", "4", "3", "Error"],
        correctIndex: 2,
        language: "Java 1.4",
    },
    {
        id: "00s-java-preincrement",
        code: `public class Test {
    public static void main(String[] args) {
        int x = 5;
        System.out.println(++x + x);
    }
}`,
        question: "++x increments first, then x is read again. What prints?",
        choices: ["11", "12", "13", "Error"],
        correctIndex: 1,
        language: "Java 1.4",
    },
    {
        id: "00s-java-string-charat",
        code: `public class Test {
    public static void main(String[] args) {
        System.out.println("Hello".charAt(1));
    }
}`,
        question: "Strings are 0-indexed. charAt(1) is the second character. What prints?",
        choices: ["H", "e", "l", "Error"],
        correctIndex: 1,
        language: "Java 1.4",
    },
    {
        id: "00s-java-mod-neg",
        code: `public class Test {
    public static void main(String[] args) {
        System.out.println(-7 % 3);
    }
}`,
        question: "In Java, sign of % follows the dividend. What does -7 % 3 print?",
        choices: ["-1", "1", "2", "-2"],
        correctIndex: 0,
        language: "Java 1.4",
    },
];
