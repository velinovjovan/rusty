import { supabase as _supabase } from "./supabaseClient.js";
import type { SupabaseClient } from "@supabase/supabase-js";

// Cast to avoid type loss from the untyped JS module
const supabase = _supabase as SupabaseClient;

// ---------- Types ----------
export type Answer = { decade: number; correct: boolean };
export type EraResult = { decade: number; questions_asked: number; correct_answers: number };
export type SaveRunResult = { game_id: number; rank: number; total_players: number };
export type Era = { decade: number; name: string };
export type LeaderboardEntry = { rank: number; player_name: string; score: number; created_at: string };
export type EraStat = {
    decade: number;
    name: string;
    questions_asked: number;
    correct_answers: number;
    correct_pct: number | null;
};
export type GameWithResults = {
    id: number;
    player_name: string;
    score: number;
    created_at: string;
    game_era_results: EraResult[];
};
export type NewRunRow = { id: number; player_name: string; score: number; hidden: boolean; created_at: string };
export type AnswerNumber = 1 | 2 | 3 | 4;
// No `correct_answer` / `explanation` here on purpose: the browser never
// holds the answer to a question it hasn't submitted yet. Both fields are
// only ever returned by checkAnswer(), after the player has picked (or timed
// out on) that specific question. See DATABASE.md "Questions" section.
export type Question = {
    id: number;
    decade: number;
    language: string;
    question_text: string;
    code: string;
    answer_1: string;
    answer_2: string;
    answer_3: string;
    answer_4: string;
};
export type AnswerCheck = { correct: boolean; correct_answer: AnswerNumber; explanation: string | null };

// ---------- Questions ----------
/** All questions ordered by decade then id. Pass a decade to filter to one era. */
export async function getQuestions(decade?: number): Promise<Question[]> {
    const { data, error } = await supabase.functions.invoke<{ questions: Question[] }>("get-questions", {
        body: decade !== undefined ? { decade } : {},
    });
    if (error) throw error;
    return data?.questions ?? [];
}

/** The four answer options in stored order. Index i corresponds to answer number i+1. */
export function answersOf(q: Question): [string, string, string, string] {
    return [q.answer_1, q.answer_2, q.answer_3, q.answer_4];
}

/**
 * Server-checked answer for one question. Pass `null` for `chosen` to reveal
 * the correct answer after a timeout, without claiming the player picked
 * anything. This is the only path that ever learns `correct_answer`.
 */
export async function checkAnswer(questionId: number, chosen: AnswerNumber | null): Promise<AnswerCheck> {
    const { data, error } = await supabase.functions.invoke<AnswerCheck>("check-answer", {
        body: { question_id: questionId, chosen },
    });
    if (error) throw error;
    if (!data) throw new Error("check-answer returned no data");
    return data;
}

// ---------- Saving a run ----------
export class SaveRunError extends Error {
    readonly retryable: boolean;
    readonly code: string;
    constructor(message: string, retryable: boolean, code = "") {
        super(message);
        this.name = "SaveRunError";
        this.retryable = retryable;
        this.code = code;
    }
}

/** Groups per-question answers into one row per decade (the shape submit_game expects). */
export function toEraResults(answers: Answer[]): EraResult[] {
    const byDecade = new Map<number, EraResult>();
    for (const { decade, correct } of answers) {
        const r = byDecade.get(decade) ?? { decade, questions_asked: 0, correct_answers: 0 };
        r.questions_asked++;
        if (correct) r.correct_answers++;
        byDecade.set(decade, r);
    }
    return [...byDecade.values()];
}

function toSaveRunError(error: { code?: string; message: string }): SaveRunError {
    const code = error.code ?? "";
    if (code === "P0001") return new SaveRunError(error.message, false, code);
    if (code === "23503") return new SaveRunError("Unknown decade (not in the eras table).", false, code);
    if (code === "23514") return new SaveRunError("Invalid numbers (correct > asked, asked = 0, or negative score).", false, code);
    if (code === "23505") return new SaveRunError("The same decade was sent twice.", false, code);
    if (code.startsWith("22")) return new SaveRunError("Invalid number format (decimal or out of range).", false, code);
    if (code === "42501" || code === "42883" || code === "PGRST202")
        return new SaveRunError(`Database setup problem: ${error.message}`, false, code);
    return new SaveRunError("Could not reach the database. Please try again.", true, code);
}

/** Call ONCE when a run ends. Writes the game + all per-decade results atomically. */
export async function saveRun(playerName: string, score: number, answers: Answer[]): Promise<SaveRunResult> {
    // Strip ASCII control characters (0x00–0x1f, DEL 0x7f) before trimming
    const name = playerName.replace(/[\x00-\x1f\x7f]/g, "").trim();
    const nameLength = [...name].length;
    if (nameLength < 1 || nameLength > 30) throw new SaveRunError("Name must be 1–30 characters.", false);
    if (!Number.isInteger(score) || score < 0) throw new SaveRunError("Score must be a non-negative integer.", false);
    if (answers.length === 0) throw new SaveRunError("A run needs at least one answer.", false);

    const { data, error } = await supabase.rpc("submit_game", {
        p_player_name: name,
        p_score: score,
        p_results: toEraResults(answers),
    });
    if (error) throw toSaveRunError(error);
    return data as SaveRunResult;
}

// ---------- Reading ----------
export async function getEras(): Promise<Era[]> {
    const { data, error } = await supabase.from("eras").select("decade, name").order("decade");
    if (error) throw error;
    return (data ?? []) as Era[];
}

export async function getLeaderboard(limit = 10): Promise<LeaderboardEntry[]> {
    const { data, error } = await supabase
        .from("leaderboard")
        .select("rank, player_name, score, created_at")
        .order("score", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(limit);
    if (error) throw error;
    return (data ?? []) as LeaderboardEntry[];
}

export async function getEraStats(): Promise<EraStat[]> {
    const { data, error } = await supabase
        .from("era_stats")
        .select("decade, name, questions_asked, correct_answers, correct_pct")
        .order("decade");
    if (error) throw error;
    return (data ?? []) as EraStat[];
}

/** Returns null if the game doesn't exist or was hidden by an admin. */
export async function getGame(gameId: number): Promise<GameWithResults | null> {
    const { data, error } = await supabase
        .from("games")
        .select("id, player_name, score, created_at, game_era_results ( decade, questions_asked, correct_answers )")
        .eq("id", gameId)
        .maybeSingle();
    if (error) throw error;
    return data as GameWithResults | null;
}

/** Live leaderboard subscription. Returns an unsubscribe function. */
export function subscribeToNewRuns(onNewRun: (row: NewRunRow) => void): () => void {
    const channel = supabase
        .channel("new-runs")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "games" }, (payload) =>
            onNewRun(payload.new as NewRunRow),
        )
        .subscribe();
    return () => { void supabase.removeChannel(channel); };
}
