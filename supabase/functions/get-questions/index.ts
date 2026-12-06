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

async function readDecade(req: Request): Promise<number | undefined> {
  const text = await req.text();
  if (!text) return undefined;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!body || typeof body !== "object") return undefined;
  const d = (body as { decade?: unknown }).decade;
  return typeof d === "number" && Number.isInteger(d) ? d : undefined;
}

// Serves quiz questions to the browser with `correct_answer` and
// `explanation` stripped out. `public.questions` has no SELECT grant for
// anon/authenticated (supabase/migrations/20261206000000_lock_down_questions.sql),
// so this admin-client read is the only way the app can list questions at
// all — and it only ever hands back the safe columns below.
export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    const decade = await readDecade(req);

    let query = ctx.supabaseAdmin.from("questions").select(SAFE_COLUMNS);
    if (decade !== undefined) query = query.eq("decade", decade);
    const { data, error } = await query.order("decade").order("id");
    if (error) return Response.json({ error: error.message }, { status: 500 });

    return Response.json({ questions: (data ?? []) as PublicQuestion[] });
  }),
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/get-questions' \
    --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
    --header 'Content-Type: application/json' \
    --data '{"decade":1980}'

*/
