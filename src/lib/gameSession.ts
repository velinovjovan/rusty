// Tracks per-question answers across page navigations (the game spans multiple pages).
// sessionStorage survives navigations but clears when the tab is closed — appropriate for a run.
import type { Answer } from "./quizApi.ts";

const KEY = "rusty-answers";

export function pushAnswer(decade: number, correct: boolean): void {
    const answers = getAnswers();
    answers.push({ decade, correct });
    sessionStorage.setItem(KEY, JSON.stringify(answers));
}

export function getAnswers(): Answer[] {
    try {
        return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Answer[];
    } catch {
        return [];
    }
}

export function clearAnswers(): void {
    sessionStorage.removeItem(KEY);
}
