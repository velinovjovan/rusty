import { supabase as _supabase } from "./supabaseClient.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnswerNumber, Question } from "./quizApi.ts";

const supabase = _supabase as SupabaseClient;

// ---------- Types ----------
export type JoinDuoResult =
    | { status: "waiting"; queue_id: number }
    | { status: "matched"; queue_id: number; match_id: number };

export type LeaveDuoResult = { cancelled: boolean; match_id?: number | null };

export type DuoMatch = {
    id: number;
    question_count: number;
    player1_id: string;
    player1_name: string;
    player1_answered: number;
    player1_correct: number;
    player1_last_at: string;
    player1_finished_at: string | null;
    player2_id: string;
    player2_name: string;
    player2_answered: number;
    player2_correct: number;
    player2_last_at: string;
    player2_finished_at: string | null;
    status: "playing" | "finished";
    winner: 1 | 2 | null;
    started_at: string;
    finished_at: string | null;
};

export type DuoAnswerResult = {
    correct: boolean;
    correct_answer: AnswerNumber;
    answered: number;
    total: number;
    match_finished: boolean;
};

export type DuoTimeoutResult = { finished: boolean; winner: 1 | 2 | null };

export type DuoView = {
    me: 1 | 2;
    myName: string;
    myAnswered: number;
    myCorrect: number;
    iFinished: boolean;
    opponentName: string;
    opponentAnswered: number;
    opponentCorrect: number;
    opponentFinished: boolean;
    total: number;
    status: "playing" | "finished";
    outcome: "won" | "lost" | "draw" | null;
};

export type WaitHandlers = {
    onMatched: (matchId: number) => void;
    onExpired?: () => void;
};

export class DuoError extends Error {
    readonly retryable: boolean;
    readonly code: string;
    constructor(message: string, retryable: boolean, code = "") {
        super(message);
        this.name = "DuoError";
        this.retryable = retryable;
        this.code = code;
    }
}

function toDuoError(error: { code?: string; message: string }): DuoError {
    const code = error.code ?? "";
    if (code === "P0001") return new DuoError(error.message, false, code);
    if (code === "23505") return new DuoError("This question was already answered.", false, code);
    if (code === "23514") return new DuoError("Invalid value.", false, code);
    if (code === "42501" || code === "42883" || code === "PGRST202")
        return new DuoError(`Database setup problem: ${error.message}`, false, code);
    return new DuoError("Could not reach the database. Please try again.", true, code);
}

// ---------- Guest identity ----------
export async function ensureGuest(): Promise<string> {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session.user.id;
    const { data: signIn, error } = await supabase.auth.signInAnonymously();
    if (error || !signIn.user)
        throw new DuoError(`Anonymous sign-in failed: ${error?.message ?? "no user"}`, true);
    return signIn.user.id;
}

// ---------- Waiting room ----------
export async function joinDuo(playerName: string): Promise<JoinDuoResult> {
    // Strip ASCII control characters (0x00–0x1f, DEL 0x7f) before trimming
    const name = playerName.replace(/[\x00-\x1f\x7f]/g, "").trim();
    const nameLength = [...name].length;
    if (nameLength < 1 || nameLength > 30) throw new DuoError("Name must be 1–30 characters.", false);
    const { data, error } = await supabase.rpc("join_duo", { p_player_name: name });
    if (error) throw toDuoError(error);
    return data as JoinDuoResult;
}

export function waitForMatch(
    queueId: number,
    handlers: WaitHandlers,
    pollMs = 3000,
): { cancel: () => Promise<LeaveDuoResult> } {
    type QueueRow = { status: string; match_id: number | null };
    let done = false;

    const stop = () => {
        done = true;
        clearInterval(timer);
        void supabase.removeChannel(channel);
    };

    const handleRow = (row: QueueRow | null) => {
        if (done || !row) return;
        if (row.status === "matched" && row.match_id) {
            stop();
            handlers.onMatched(row.match_id);
        } else if (row.status === "cancelled") {
            stop();
            handlers.onExpired?.();
        }
    };

    const check = async () => {
        const { data } = await supabase
            .from("duo_queue")
            .select("status, match_id")
            .eq("id", queueId)
            .maybeSingle();
        handleRow(data as QueueRow | null);
    };

    const channel = supabase
        .channel(`duo-queue-${queueId}`)
        .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "duo_queue", filter: `id=eq.${queueId}` },
            (payload) => handleRow(payload.new as QueueRow),
        )
        .subscribe((status) => {
            if (status === "SUBSCRIBED") void check();
        });

    const timer = setInterval(() => void check(), pollMs);

    return {
        cancel: async () => {
            stop();
            const { data, error } = await supabase.rpc("leave_duo");
            if (error) throw toDuoError(error);
            return data as LeaveDuoResult;
        },
    };
}

// ---------- The match ----------
export async function getDuoMatch(matchId: number): Promise<DuoMatch> {
    const { data, error } = await supabase
        .from("duo_matches")
        .select("*")
        .eq("id", matchId)
        .single();
    if (error) throw toDuoError(error);
    return data as DuoMatch;
}

/**
 * The match's questions in order, with `correct_answer` / `explanation`
 * stripped server-side. Routed through the get-duo-questions edge function
 * (not a direct `duo_match_questions` embed) so the browser can never read
 * ahead — `submit_duo_answer` is the only thing that checks a duel answer.
 */
export async function getDuoQuestions(matchId: number): Promise<Question[]> {
    const { data, error } = await supabase.functions.invoke<{ questions: Question[] }>("get-duo-questions", {
        body: { match_id: matchId },
    });
    if (error) throw toDuoError(error);
    return data?.questions ?? [];
}

export async function submitDuoAnswer(
    matchId: number,
    questionId: number,
    chosen: AnswerNumber,
): Promise<DuoAnswerResult> {
    const { data, error } = await supabase.rpc("submit_duo_answer", {
        p_match_id: matchId,
        p_question_id: questionId,
        p_chosen: chosen,
    });
    if (error) throw toDuoError(error);
    return data as DuoAnswerResult;
}

export function subscribeToDuoMatch(
    matchId: number,
    onChange: (match: DuoMatch) => void,
): () => void {
    const channel = supabase
        .channel(`duo-match-${matchId}`)
        .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "duo_matches", filter: `id=eq.${matchId}` },
            (payload) => onChange(payload.new as DuoMatch),
        )
        .subscribe();
    return () => { void supabase.removeChannel(channel); };
}

export async function claimDuoTimeout(matchId: number): Promise<DuoTimeoutResult> {
    const { data, error } = await supabase.rpc("claim_duo_timeout", { p_match_id: matchId });
    if (error) throw toDuoError(error);
    return data as DuoTimeoutResult;
}

export function duoView(m: DuoMatch, myUserId: string): DuoView {
    if (myUserId !== m.player1_id && myUserId !== m.player2_id)
        throw new DuoError("Not a player in this match.", false);
    const me: 1 | 2 = m.player1_id === myUserId ? 1 : 2;
    const side = (n: 1 | 2) =>
        n === 1
            ? { name: m.player1_name, answered: m.player1_answered, correct: m.player1_correct, finished: m.player1_finished_at !== null }
            : { name: m.player2_name, answered: m.player2_answered, correct: m.player2_correct, finished: m.player2_finished_at !== null };
    const mine = side(me);
    const theirs = side(me === 1 ? 2 : 1);
    return {
        me,
        myName: mine.name,
        myAnswered: mine.answered,
        myCorrect: mine.correct,
        iFinished: mine.finished,
        opponentName: theirs.name,
        opponentAnswered: theirs.answered,
        opponentCorrect: theirs.correct,
        opponentFinished: theirs.finished,
        total: m.question_count,
        status: m.status,
        outcome:
            m.status !== "finished"
                ? null
                : m.winner === null
                  ? "draw"
                  : m.winner === me
                    ? "won"
                    : "lost",
    };
}
