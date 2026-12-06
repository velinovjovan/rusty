-- Until now, `anon` and `authenticated` could SELECT every column of
-- `public.questions`, including `correct_answer` and `explanation` — so
-- anyone opening the browser's network tab (or just calling
-- `supabase.from('questions').select('*')` from the console) could read the
-- answer key before playing. The embedded `duo_match_questions -> questions`
-- join used by duel mode leaked the same columns.
--
-- Question data now flows only through the get-questions / get-duo-questions
-- edge functions (service-role reads that strip `correct_answer` and
-- `explanation`) and check-answer (service-role read that reveals them only
-- after the player has committed to a choice, or timed out). This revoke is
-- what actually forces that path — without it, the edge functions are just
-- an alternative route to the same, still-public data.
--
-- Nothing else reads `questions` directly: `submit_game`, the leaderboard /
-- era_stats views and the duel RPCs never touch it, so this has no effect
-- outside of the direct table/embed reads this migration is closing.
revoke select on public.questions from anon, authenticated;

-- `service_role` — the role the edge functions' admin client authenticates
-- as — has never had SELECT on any table in this project (every table's ACL
-- shows `service_role=Dxtm/postgres`: truncate/references/trigger/maintain
-- only, no select/insert/update/delete; this is unrelated to the revoke
-- above and predates it). Without this grant, get-questions / check-answer /
-- get-duo-questions all fail with "permission denied for table questions"
-- regardless of the revoke, which is why every era page's "Failed to load"
-- fallback fired for every player. Grant it explicitly on exactly the
-- tables those three functions read.
grant select on public.questions to service_role;
grant select on public.duo_matches to service_role;
grant select on public.duo_match_questions to service_role;
