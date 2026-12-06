// Setup type definitions for built-in Supabase Runtime APIs
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

type PublicQuestion = {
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

const SAFE_COLUMNS = "id, decade, language, question_text, code, answer_1, answer_2, answer_3, answer_4";

// Duel questions, same hiding rule as get-questions: `correct_answer` and
// `explanation` never leave the server. `submit_duo_answer` (the Postgres
// RPC) is the only thing that checks a duel answer — this endpoint just
// lists the match's questions in order. Requires a real session
// (ensureGuest()'s anonymous sign-in) and only serves that match's own two
// players.
export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "invalid JSON body" }, { status: 400 });
    }
    const matchId = (body as { match_id?: unknown } | null)?.match_id;
    if (typeof matchId !== "number" || !Number.isInteger(matchId) || matchId <= 0) {
      return Response.json({ error: "match_id must be a positive integer" }, { status: 400 });
    }

    const { data: match, error: matchError } = await ctx.supabaseAdmin
      .from("duo_matches")
      .select("player1_id, player2_id")
      .eq("id", matchId)
      .maybeSingle();
    if (matchError) return Response.json({ error: matchError.message }, { status: 500 });
    if (!match) return Response.json({ error: "match not found" }, { status: 404 });

    const userId = ctx.userClaims?.id;
    if (userId !== match.player1_id && userId !== match.player2_id) {
      return Response.json({ error: "not a player in this match" }, { status: 403 });
    }

    const { data, error } = await ctx.supabaseAdmin
      .from("duo_match_questions")
      .select(`position, question:questions ( ${SAFE_COLUMNS} )`)
      .eq("match_id", matchId)
      .order("position");
    if (error) return Response.json({ error: error.message }, { status: 500 });

    // Many-to-one embed: PostgREST returns `question` as one object per row.
    const questions = ((data ?? []) as unknown as { position: number; question: PublicQuestion }[]).map(
      (row) => row.question,
    );
    return Response.json({ questions });
  }),
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request (needs a real user JWT, not just the apiKey — sign
     in anonymously first and pass the session's access_token as the Bearer
     token):

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/get-duo-questions' \
    --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
    --header 'Authorization: Bearer <anonymous-user-access-token>' \
    --header 'Content-Type: application/json' \
    --data '{"match_id":1}'

*/
