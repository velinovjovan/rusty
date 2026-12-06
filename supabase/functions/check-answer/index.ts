// Setup type definitions for built-in Supabase Runtime APIs
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

type AnswerNumber = 1 | 2 | 3 | 4;
type CheckAnswerResult = { correct: boolean; correct_answer: AnswerNumber; explanation: string | null };

function isAnswerNumber(v: unknown): v is AnswerNumber {
  return v === 1 || v === 2 || v === 3 || v === 4;
}

// The only place `correct_answer` / `explanation` leave the server — called
// once the player has picked an option (or timed out, with `chosen: null`,
// just to reveal the right answer). Always re-derives `correct` from the
// admin-only `questions` row; a client-supplied verdict is never trusted.
export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "invalid JSON body" }, { status: 400 });
    }
    if (!body || typeof body !== "object") {
      return Response.json({ error: "invalid JSON body" }, { status: 400 });
    }

    const questionId = (body as { question_id?: unknown }).question_id;
    if (typeof questionId !== "number" || !Number.isInteger(questionId) || questionId <= 0) {
      return Response.json({ error: "question_id must be a positive integer" }, { status: 400 });
    }

    const chosenRaw = (body as { chosen?: unknown }).chosen;
    const chosen: AnswerNumber | null | undefined =
      chosenRaw === null || chosenRaw === undefined ? null : isAnswerNumber(chosenRaw) ? chosenRaw : undefined;
    if (chosen === undefined) {
      return Response.json({ error: "chosen must be 1, 2, 3, 4, or null" }, { status: 400 });
    }

    const { data, error } = await ctx.supabaseAdmin
      .from("questions")
      .select("correct_answer, explanation")
      .eq("id", questionId)
      .maybeSingle();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!data) return Response.json({ error: "question not found" }, { status: 404 });

    const result: CheckAnswerResult = {
      correct: chosen !== null && chosen === data.correct_answer,
      correct_answer: data.correct_answer as AnswerNumber,
      explanation: (data.explanation as string | null) ?? null,
    };
    return Response.json(result);
  }),
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/check-answer' \
    --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
    --header 'Content-Type: application/json' \
    --data '{"question_id":1,"chosen":2}'

*/
