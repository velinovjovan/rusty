interface Challenge {
  id: string;
  description: string;
  brokenCode: string;
  solution: string;
  suggestion: string;
}

const is2020s = window.location.pathname.split("/").includes("20s");
const timeLimit = is2020s ? 60 : 300;

const challenges: Challenge[] = is2020s ? [
  {
    id: "20s-zero-reading",
    description:
      "Keep every valid temperature reading from the app's sensor feed, including 0. Fix the filter.",
    brokenCode: `def valid_readings(values):
    return [value for value in values if value]`,
    solution: `def valid_readings(values):
    return [value for value in values if value is not None]`,
    suggestion: "Zero is false-like in Python, but it can still be a real measurement.",
  },
  {
    id: "20s-docking-overlap",
    description:
      "Two calendar appointments overlap only when both time intervals intersect. Fix the condition.",
    brokenCode: `def bookings_overlap(start, end, other_start, other_end):
    return start < other_end or other_start < end`,
    solution: `def bookings_overlap(start, end, other_start, other_end):
    return start < other_end and other_start < end`,
    suggestion: "Both intervals must reach into the other's time window.",
  },
  {
    id: "20s-preserve-order",
    description:
      "Remove duplicate product tags while preserving the order of their first appearance.",
    brokenCode: `def unique_labels(labels):
    return list(set(labels))`,
    solution: `def unique_labels(labels):
    return list(dict.fromkeys(labels))`,
    suggestion: "A set removes duplicates but does not promise the original order; dictionaries preserve insertion order.",
  },
  {
    id: "20s-distance-check",
    description:
      "Two store locations are within range when their distances differ by no more than `limit`.",
    brokenCode: `def within_range(first, second, limit):
    return first - second <= limit`,
    solution: `def within_range(first, second, limit):
    return abs(first - second) <= limit`,
    suggestion: "The first drone could be on either side; compare the absolute difference.",
  },
  {
    id: "20s-missing-id",
    description:
      "User IDs run from 1 through `expected_count`; return any IDs missing from the received set.",
    brokenCode: `def missing_ids(received, expected_count):
    return set(range(1, expected_count)) - set(received)`,
    solution: `def missing_ids(received, expected_count):
    return set(range(1, expected_count + 1)) - set(received)`,
    suggestion: "The final ID is `expected_count`; remember that Python's range end is excluded.",
  },
] : [
  {
    id: "30s-search-ranking",
    description:
      "Repair the ranking pipeline: keep the best matching version of each document, prefer the newest version when scores tie, and return results by score, recency, then ascending ID.",
    brokenCode: `def rank_search_results(documents, query_terms, muted_ids, limit):
    query = {term.casefold() for term in query_terms if term.strip()}
    best_by_id = {}

    for document in documents:
        document_id = document["id"]
        if document_id in muted_ids:
            continue

        normalized_terms = {
            term.casefold()
            for term in document["terms"]
            if term.strip()
        }
        matched_terms = query.intersection(normalized_terms)
        if not matched_terms:
            continue

        score = sum(
            document["weights"].get(term, 0)
            for term in matched_terms
        )
        candidate = {
            "id": document_id,
            "score": score,
            "published_at": document["published_at"],
            "title": document["title"],
        }
        previous = best_by_id.get(document_id)
        if previous is None or score > previous["score"]:
            best_by_id[document_id] = candidate

    ranked = sorted(
        best_by_id.values(),
        key=lambda item: (-item["score"], -item["published_at"], item["id"]),
    )
    return ranked[:max(0, limit)]`,
    solution: `def rank_search_results(documents, query_terms, muted_ids, limit):
    query = {term.casefold() for term in query_terms if term.strip()}
    best_by_id = {}

    for document in documents:
        document_id = document["id"]
        if document_id in muted_ids:
            continue

        normalized_terms = {
            term.casefold()
            for term in document["terms"]
            if term.strip()
        }
        matched_terms = query.intersection(normalized_terms)
        if not matched_terms:
            continue

        score = sum(
            document["weights"].get(term, 0)
            for term in matched_terms
        )
        candidate = {
            "id": document_id,
            "score": score,
            "published_at": document["published_at"],
            "title": document["title"],
        }
        previous = best_by_id.get(document_id)
        if (
            previous is None
            or score > previous["score"]
            or (score == previous["score"] and candidate["published_at"] > previous["published_at"])
        ):
            best_by_id[document_id] = candidate

    ranked = sorted(
        best_by_id.values(),
        key=lambda item: (-item["score"], -item["published_at"], item["id"]),
    )
    return ranked[:max(0, limit)]`,
    suggestion: "When two versions have identical relevance, the tie-breaker still needs to compare their timestamps.",
  },
  {
    id: "30s-booking-windows",
    description:
      "Normalize and merge valid half-open booking windows. Windows that only touch at an endpoint must stay separate; overlapping windows should become one interval.",
    brokenCode: `def merge_booking_windows(bookings):
    valid = []
    for booking in bookings:
        if len(booking) != 2:
            continue
        start, end = booking
        if start is None or end is None:
            continue
        if start >= end:
            continue
        valid.append((start, end))

    valid.sort(key=lambda interval: (interval[0], interval[1]))
    merged = []
    for start, end in valid:
        if not merged:
            merged.append([start, end])
            continue

        previous = merged[-1]
        if start > previous[1]:
            merged.append([start, end])
        else:
            previous[1] = max(previous[1], end)

    return [(start, end) for start, end in merged]`,
    solution: `def merge_booking_windows(bookings):
    valid = []
    for booking in bookings:
        if len(booking) != 2:
            continue
        start, end = booking
        if start is None or end is None:
            continue
        if start >= end:
            continue
        valid.append((start, end))

    valid.sort(key=lambda interval: (interval[0], interval[1]))
    merged = []
    for start, end in valid:
        if not merged:
            merged.append([start, end])
            continue

        previous = merged[-1]
        if start >= previous[1]:
            merged.append([start, end])
        else:
            previous[1] = max(previous[1], end)

    return [(start, end) for start, end in merged]`,
    suggestion: "For half-open ranges, two bookings sharing only the boundary have no time in common.",
  },
  {
    id: "30s-worker-allocation",
    description:
      "Assign deadline-ordered jobs to a qualified worker with enough remaining capacity. Skip impossible jobs, preserve deterministic ties, and balance work by choosing the worker with the lowest current load.",
    brokenCode: `def plan_worker_assignments(jobs, workers):
    capacity_left = {
        worker["id"]: worker["capacity"]
        for worker in workers
    }
    current_load = {worker["id"]: 0 for worker in workers}
    skills = {
        worker["id"]: set(worker["skills"])
        for worker in workers
    }
    assignments = []
    unassigned = []

    ordered_jobs = sorted(
        jobs,
        key=lambda job: (job["deadline"], -job["priority"], job["id"]),
    )
    for job in ordered_jobs:
        eligible = []
        for worker in workers:
            worker_id = worker["id"]
            if job["skill"] not in skills[worker_id]:
                continue
            if capacity_left[worker_id] < job["hours"]:
                continue
            eligible.append(worker)

        if not eligible:
            unassigned.append(job["id"])
            continue

        chosen = max(
            eligible,
            key=lambda worker: (current_load[worker["id"]], worker["id"]),
        )
        chosen_id = chosen["id"]
        assignments.append({"job_id": job["id"], "worker_id": chosen_id})
        capacity_left[chosen_id] -= job["hours"]
        current_load[chosen_id] += job["hours"]

    return {
        "assignments": assignments,
        "unassigned": unassigned,
        "remaining_capacity": capacity_left,
    }`,
    solution: `def plan_worker_assignments(jobs, workers):
    capacity_left = {
        worker["id"]: worker["capacity"]
        for worker in workers
    }
    current_load = {worker["id"]: 0 for worker in workers}
    skills = {
        worker["id"]: set(worker["skills"])
        for worker in workers
    }
    assignments = []
    unassigned = []

    ordered_jobs = sorted(
        jobs,
        key=lambda job: (job["deadline"], -job["priority"], job["id"]),
    )
    for job in ordered_jobs:
        eligible = []
        for worker in workers:
            worker_id = worker["id"]
            if job["skill"] not in skills[worker_id]:
                continue
            if capacity_left[worker_id] < job["hours"]:
                continue
            eligible.append(worker)

        if not eligible:
            unassigned.append(job["id"])
            continue

        chosen = min(
            eligible,
            key=lambda worker: (current_load[worker["id"]], worker["id"]),
        )
        chosen_id = chosen["id"]
        assignments.append({"job_id": job["id"], "worker_id": chosen_id})
        capacity_left[chosen_id] -= job["hours"]
        current_load[chosen_id] += job["hours"]

    return {
        "assignments": assignments,
        "unassigned": unassigned,
        "remaining_capacity": capacity_left,
    }`,
    suggestion: "Once eligibility is decided, compare accumulated load in ascending order and use worker ID only to break ties.",
  },
];

const style = document.createElement("style");
style.textContent = `
  :root {
    color-scheme: dark;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: #1e1f22;
    color: #dfe1e5;
    font-synthesis: none;
    text-rendering: optimizeLegibility;
    --cyan: #68cfff;
    --accent: #b69cff;
    --muted: #9da0a8;
    --panel: #2b2d30;
  }
  *, *::before, *::after { box-sizing: border-box; }
  body {
    min-width: 320px;
    min-height: 100vh;
    margin: 0;
    background:
      radial-gradient(ellipse at 78% -15%, rgba(137, 95, 255, 0.13), transparent 46%),
      radial-gradient(ellipse at 8% 30%, rgba(0, 173, 220, 0.07), transparent 38%),
      #1e1f22;
  }
  body::after {
    position: fixed;
    z-index: 5;
    pointer-events: none;
    content: "";
    inset: 0;
    opacity: 0.025;
    background: repeating-linear-gradient(transparent 0 3px, rgba(91, 220, 255, 0.09) 4px);
  }
  button, textarea { font: inherit; }
  button:focus-visible, a:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--cyan);
    outline-offset: 3px;
  }
  .app-shell { width: min(1120px, calc(100% - 40px)); margin: 0 auto; padding: 26px 0 40px; }
  .topbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding-bottom: 22px; border-bottom: 1px solid #142a36; }
  .brand { display: flex; align-items: center; gap: 12px; color: #eafaff; font-size: 13px; font-weight: 650; letter-spacing: 0.13em; text-transform: uppercase; }
  .brand-mark { display: grid; width: 30px; height: 30px; place-items: center; border: 1px solid #12667d; border-radius: 9px; color: var(--cyan); box-shadow: 0 0 18px rgba(0, 212, 255, 0.15); }
  .top-actions { display: flex; align-items: center; gap: 22px; }
  .build-label, .back-link { color: var(--muted); font-size: 12px; text-decoration: none; }
  .back-link:hover { color: var(--cyan); }
  .workspace { padding-top: clamp(32px, 7vh, 68px); }
  .eyebrow { margin: 0 0 10px; color: var(--cyan); font-size: 11px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(28px, 5vw, 46px); font-weight: 560; letter-spacing: -0.045em; }
  .intro { max-width: 650px; margin: 12px 0 30px; color: #91aab5; font-size: 14px; line-height: 1.65; }
  .challenge-bar { display: flex; align-items: center; justify-content: space-between; gap: 18px; margin-bottom: 14px; }
  .challenge-copy { display: flex; align-items: flex-start; gap: 12px; }
  .live-dot { flex: 0 0 auto; width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; background: var(--cyan); box-shadow: 0 0 12px var(--cyan); }
  .challenge-description { max-width: 700px; margin: 0; color: #d3e6ee; font-size: 14px; line-height: 1.55; }
  .timer { min-width: 78px; color: var(--cyan); font: 600 24px/1 ui-monospace, SFMono-Regular, Consolas, monospace; text-align: right; text-shadow: 0 0 18px rgba(0, 212, 255, 0.38); }
  .timer-label { display: block; margin-top: 6px; color: var(--muted); font: 600 9px/1 system-ui, sans-serif; letter-spacing: 0.16em; }
  .timer.is-low { color: #ff6b7a; text-shadow: 0 0 18px rgba(255, 75, 96, 0.4); }
  .ide { display: grid; grid-template-columns: minmax(0, 1fr) 265px; min-height: 390px; overflow: hidden; border: 1px solid #153342; border-radius: 12px; background: var(--panel); box-shadow: 0 24px 80px rgba(0, 0, 0, 0.34), 0 0 42px rgba(0, 162, 207, 0.055); }
  .editor-pane { display: flex; min-width: 0; flex-direction: column; }
  .editor-toolbar { display: flex; align-items: center; justify-content: space-between; min-height: 48px; padding: 0 16px; border-bottom: 1px solid #142a36; background: rgba(12, 24, 34, 0.8); }
  .file-tab { display: flex; height: 48px; align-items: center; gap: 9px; border-bottom: 2px solid var(--cyan); color: #d9e8ef; font: 12px ui-monospace, SFMono-Regular, Consolas, monospace; }
  .python-icon { color: #58c8ec; font-weight: 800; }
  .toolbar-right { color: #66828f; font: 10px ui-monospace, SFMono-Regular, Consolas, monospace; }
  .editor-wrap { display: flex; flex: 1; min-height: 280px; padding: 22px 0; }
  .line-gutter { flex: 0 0 52px; padding: 3px 15px 0 0; color: #45606d; font: 13px/1.85 ui-monospace, SFMono-Regular, Consolas, monospace; text-align: right; user-select: none; }
  .line-gutter span { display: block; }
  #editor { flex: 1; min-width: 0; min-height: 280px; resize: vertical; padding: 0 20px 0 0; border: 0; background: transparent; color: #c9e6ef; caret-color: var(--cyan); font: 13px/1.85 ui-monospace, SFMono-Regular, Consolas, monospace; tab-size: 4; white-space: pre; }
  #editor::selection { background: rgba(0, 212, 255, 0.25); }
  .editor-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 54px; padding: 0 16px; border-top: 1px solid #142a36; color: #64808d; font-size: 10px; }
  .submit-button, .retry-button { min-height: 36px; padding: 0 15px; border: 1px solid #00aed0; border-radius: 6px; background: #063344; color: #dffaff; cursor: pointer; font-size: 12px; font-weight: 650; transition: background 150ms ease, box-shadow 150ms ease; }
  .submit-button:hover, .retry-button:hover { background: #07506a; box-shadow: 0 0 20px rgba(0, 212, 255, 0.18); }
  .submit-button kbd { margin-left: 9px; color: #79b7c8; font: 10px ui-monospace, SFMono-Regular, Consolas, monospace; }
  .ai-panel { padding: 20px 18px; border-left: 1px solid #142a36; background: linear-gradient(160deg, rgba(0, 212, 255, 0.045), transparent 45%); }
  .ai-heading { display: flex; align-items: center; gap: 9px; color: #8cecff; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; }
  .ai-spark { color: var(--cyan); font-size: 17px; }
  .ai-status { display: flex; align-items: center; gap: 7px; margin-top: 24px; color: #71909d; font-size: 10px; }
  .ai-status::before { width: 6px; height: 6px; border-radius: 50%; background: #5ae6a8; content: ""; box-shadow: 0 0 8px #5ae6a8; }
  .suggestion { margin: 13px 0 0; padding: 12px; border: 1px solid rgba(0, 212, 255, 0.13); border-radius: 7px; background: rgba(0, 11, 17, 0.65); color: #8faeb9; font-size: 12px; line-height: 1.65; }
  .suggestion::before { display: block; margin-bottom: 7px; color: #547b89; content: "MODEL NOTE"; font: 9px ui-monospace, SFMono-Regular, Consolas, monospace; letter-spacing: 0.15em; }
  .ai-disclaimer { margin-top: 22px; color: #506b77; font-size: 10px; line-height: 1.6; }
  .statusbar { display: flex; justify-content: space-between; gap: 12px; margin-top: 12px; color: #54717e; font: 10px ui-monospace, SFMono-Regular, Consolas, monospace; }
  .outcome-backdrop { position: fixed; z-index: 10; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(1, 5, 9, 0.82); backdrop-filter: blur(7px); }
  .outcome-card { width: min(440px, 100%); padding: 30px; border: 1px solid #17627a; border-radius: 12px; background: #08131c; box-shadow: 0 0 55px rgba(0, 212, 255, 0.12); }
  .outcome-card h2 { margin: 0 0 10px; color: var(--cyan); font-size: 26px; letter-spacing: -0.03em; }
  .outcome-card p { margin: 0; color: #9bb3bd; font-size: 14px; line-height: 1.6; }
  .outcome-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
  .solution-button { min-height: 36px; padding: 0 12px; border: 1px solid #555860; border-radius: 6px; background: transparent; color: #c4c6cc; cursor: pointer; font-size: 12px; }
  .solution-button:hover { border-color: var(--accent); color: #f3edff; }
  .outcome-link { display: inline-flex; min-height: 36px; align-items: center; padding: 0 12px; border: 1px solid #314854; border-radius: 6px; color: #aec4cd; font-size: 12px; text-decoration: none; }
  .outcome-link:hover { border-color: var(--cyan); color: #e7faff; }
  @media (max-width: 720px) {
    .app-shell { width: min(100% - 28px, 600px); padding-top: 17px; }
    .build-label { display: none; }
    .workspace { padding-top: 38px; }
    .ide { grid-template-columns: 1fr; }
    .ai-panel { border-top: 1px solid #142a36; border-left: 0; }
    .ai-status { margin-top: 15px; }
    .ai-disclaimer { margin-top: 12px; }
    .editor-wrap, #editor { min-height: 245px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .brand-mark { animation: pulse-glow 3s ease-in-out infinite; }
    @keyframes pulse-glow { 50% { box-shadow: 0 0 22px rgba(0, 212, 255, 0.35); } }
  }
  .brand { letter-spacing: 0.08em; }
  .brand-mark { border-color: #7153a8; border-radius: 7px; color: var(--accent); }
  .back-link:hover, .outcome-link:hover { color: var(--accent); }
  .eyebrow { color: var(--accent); }
  .ide { border-color: #45474d; box-shadow: 0 24px 80px rgba(0, 0, 0, 0.3), 0 0 42px rgba(130, 89, 255, 0.07); }
  .editor-toolbar { border-color: #3c3f41; background: #2b2d30; }
  .file-tab { border-bottom-color: var(--accent); color: #dfe1e5; }
  .python-icon { color: var(--cyan); }
  .editor-wrap { background: #1e1f22; }
  #editor { color: #c9d1d9; }
  .line-gutter { color: #727780; }
  .editor-footer { border-color: #3c3f41; color: #9da0a8; }
  .submit-button, .retry-button { border-color: #8062c7; background: #493679; color: #f3edff; }
  .submit-button:hover, .retry-button:hover { background: #604796; box-shadow: 0 0 20px rgba(182, 156, 255, 0.2); }
  .submit-button kbd { color: #c7b5ee; }
  .ai-panel { border-color: #3c3f41; background: linear-gradient(160deg, rgba(104, 207, 255, 0.055), transparent 48%); }
  .ai-heading { color: #a8e8ff; }
  .ai-status, .suggestion, .ai-disclaimer, .statusbar { color: #9da0a8; }
  .suggestion { border-color: rgba(104, 207, 255, 0.2); background: rgba(30, 31, 34, 0.72); }
  .suggestion::before { color: #8b91a0; }
  .outcome-backdrop { background: rgba(16, 17, 19, 0.78); }
  .outcome-card { width: min(560px, 100%); border-color: #65518b; background: #2b2d30; box-shadow: 0 0 55px rgba(137, 95, 255, 0.13); }
  .outcome-card h2 { color: var(--accent); }
  .outcome-card p { color: #c4c6cc; }
  .solution-code { max-height: 260px; overflow: auto; margin: 18px 0 0; padding: 16px; border: 1px solid #45474d; border-radius: 7px; background: #1e1f22; color: #c9d1d9; font: 12px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; white-space: pre; }
  .outcome-link { border-color: #555860; color: #c4c6cc; }
  .app-shell { display: flex; width: 100%; height: 100vh; min-height: 560px; flex-direction: column; margin: 0; padding: 0; }
  .topbar { flex: 0 0 50px; padding: 0 18px; border-color: #3c3f41; background: #2b2d30; }
  .brand { font-size: 12px; }
  .brand-mark { width: 26px; height: 26px; }
  .workspace { display: grid; flex: 1; grid-template-columns: 260px minmax(0, 1fr); min-height: 0; padding: 0; }
  .task-sidebar { display: flex; min-width: 0; flex-direction: column; padding: 24px 18px; border-right: 1px solid #3c3f41; background: #252629; }
  .task-sidebar h1 { margin: 0 0 22px; color: #e2e2e5; font-size: 19px; font-weight: 600; letter-spacing: -0.02em; }
  .task-sidebar .eyebrow { margin-bottom: 10px; font-size: 10px; letter-spacing: 0.1em; }
  .sidebar-divider { height: 1px; margin: 0 0 20px; background: #3c3f41; }
  .sidebar-label { margin: 0 0 12px; color: #858992; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
  .challenge-description { margin: 0; color: #c4c6cc; font-size: 13px; line-height: 1.65; }
  .task-meta { display: grid; gap: 7px; margin-top: 24px; padding: 14px 0; border-top: 1px solid #3c3f41; border-bottom: 1px solid #3c3f41; }
  .task-meta span { color: #858992; font-size: 9px; font-weight: 700; letter-spacing: 0.12em; }
  .task-meta strong { color: #dfe1e5; font-size: 12px; font-weight: 500; }
  .task-meta small { color: #9da0a8; font-size: 11px; }
  .sidebar-tools { display: grid; gap: 20px; margin-top: auto; padding-top: 24px; color: #9da0a8; font: 10px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace; }
  .tool-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; color: #858992; font: 700 9px/1.4 system-ui, sans-serif; letter-spacing: 0.12em; }
  .tool-heading span { color: #656972; font: 11px ui-monospace, SFMono-Regular, Consolas, monospace; }
  .project-tree { display: grid; gap: 4px; }
  .project-row { display: flex; min-width: 0; align-items: center; gap: 7px; padding: 4px 6px; border-radius: 4px; color: #aeb1b9; }
  .project-row.indent { padding-left: 19px; }
  .project-row.active { background: #37343e; color: #e2d9f6; }
  .project-row span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .project-icon { flex: 0 0 12px; color: #b89aff; text-align: center; }
  .tool-status { display: flex; justify-content: space-between; padding-top: 8px; border-top: 1px solid #3c3f41; color: #727780; font-size: 9px; }
  .ai-tools { display: grid; gap: 12px; margin-top: 26px; padding-top: 15px; border-top: 1px solid #3c3f41; }
  .inspection-list { display: grid; gap: 9px; }
  .inspection-row { display: flex; align-items: center; gap: 7px; color: #aeb1b9; font: 10px/1.4 ui-monospace, SFMono-Regular, Consolas, monospace; }
  .inspection-mark { color: #83d6ae; }
  .inspection-value { margin-left: auto; color: #727780; font-size: 9px; }
  .inspection-console { padding: 9px; border: 1px solid #3c3f41; border-radius: 5px; background: rgba(30, 31, 34, 0.72); color: #858992; font: 9px/1.8 ui-monospace, SFMono-Regular, Consolas, monospace; }
  .inspection-console span { color: #b89aff; }
  .ide-main { display: flex; min-width: 0; min-height: 0; flex-direction: column; padding: 20px 22px 0; }
  .challenge-bar { flex: 0 0 auto; margin-bottom: 14px; }
  .challenge-copy { align-items: center; }
  .challenge-copy .sidebar-label { margin: 0; }
  .timer { font-size: 22px; }
  .ide { flex: 1; grid-template-columns: minmax(0, 1fr) 250px; min-height: 0; border-radius: 8px 8px 0 0; }
  .editor-wrap { min-height: 0; }
  #editor { min-height: 0; resize: none; }
  .editor-footer { flex: 0 0 54px; }
  .statusbar { flex: 0 0 28px; align-items: center; margin: 0 -22px; padding: 0 12px; border-top: 1px solid #3c3f41; background: #2b2d30; }
  @media (max-width: 720px) {
    .app-shell { height: auto; min-height: 100vh; }
    .workspace { grid-template-columns: 1fr; }
    .task-sidebar { padding: 18px; border-right: 0; border-bottom: 1px solid #3c3f41; }
    .task-sidebar h1 { margin-bottom: 12px; }
    .task-meta { grid-template-columns: auto 1fr; align-items: center; margin-top: 14px; }
    .task-meta span { grid-row: span 2; }
    .ide-main { min-height: 560px; padding: 16px 14px 0; }
    .ide { min-height: 400px; }
    .statusbar { margin-right: -14px; margin-left: -14px; }
  }
  body { background: #1e1f22; }
  body::after { display: none; }
  .app-shell { display: flex; width: 100%; height: 100vh; min-height: 560px; flex-direction: column; margin: 0; padding: 0; }
  .topbar { flex: 0 0 44px; min-height: 44px; gap: 0; padding: 0 14px; border-color: #3c3f41; background: #2b2d30; }
  .brand { flex: 0 0 auto; gap: 9px; color: #dfe1e5; font-size: 12px; letter-spacing: 0; text-transform: none; }
  .brand-mark { width: 24px; height: 24px; border: 0; border-radius: 5px; background: linear-gradient(135deg, #d94c9b, #704ad7); color: #fff; font: 700 10px system-ui, sans-serif; box-shadow: none; animation: none; }
  .ide-menu { display: flex; align-items: center; gap: 15px; margin-left: 26px; color: #c4c6cc; font-size: 12px; }
  .top-actions { flex: 0 0 auto; gap: 12px; margin-left: auto; }
  .build-label, .back-link { color: #aeb1b9; font-size: 11px; }
  .back-link { padding: 5px 8px; border: 1px solid transparent; border-radius: 4px; }
  .back-link:hover { border-color: #555860; background: #37393d; color: #fff; }
  .workspace { display: grid; flex: 1; grid-template-columns: 40px 290px minmax(0, 1fr); min-height: 0; padding: 0; }
  .tool-stripe { display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 10px 0; border-right: 1px solid #3c3f41; background: #2b2d30; }
  .tool-stripe span { display: grid; width: 32px; height: 32px; place-items: center; border-left: 2px solid transparent; color: #9da0a8; font-size: 15px; }
  .tool-stripe span.active { border-left-color: #b69cff; background: #37343e; color: #e2d9f6; }
  .task-sidebar { min-width: 0; overflow-y: auto; padding: 17px 15px; border-right: 1px solid #3c3f41; background: #2b2d30; }
  .task-sidebar .eyebrow { margin-bottom: 8px; color: #b69cff; font-size: 10px; letter-spacing: 0.1em; }
  .task-sidebar h1 { margin: 0 0 16px; color: #e2e2e5; font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }
  .sidebar-divider { margin-bottom: 14px; background: #3c3f41; }
  .challenge-card { padding: 13px 14px; border: 1px solid #4c4e55; border-left: 3px solid #b69cff; border-radius: 5px; background: #33343a; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12); }
  .challenge-card .sidebar-label { margin: 0 0 9px; color: #cdb9ff; font-size: 10px; letter-spacing: 0.1em; }
  .challenge-description { max-width: none; margin: 0; color: #f0f0f2; font-size: 14px; font-weight: 500; line-height: 1.6; }
  .task-meta { gap: 7px; margin-top: 15px; padding: 12px 0; border-color: #3c3f41; }
  .sidebar-tools { gap: 15px; margin-top: 16px; padding-top: 14px; border-top: 1px solid #3c3f41; }
  .ide-main { display: flex; min-width: 0; min-height: 0; flex-direction: column; padding: 13px 18px 0; }
  .challenge-bar { flex: 0 0 auto; margin-bottom: 10px; }
  .challenge-copy { align-items: center; }
  .challenge-copy .sidebar-label { margin: 0; color: #aeb1b9; font-size: 10px; }
  .live-dot { background: #78b8ff; box-shadow: 0 0 9px rgba(120, 184, 255, 0.55); }
  .timer { color: #98c7ff; font-size: 20px; text-shadow: none; }
  .ide { flex: 1; grid-template-columns: minmax(0, 1fr) 300px; min-height: 0; border: 1px solid #45474d; border-radius: 5px 5px 0 0; background: #2b2d30; box-shadow: none; }
  .editor-toolbar { min-height: 44px; padding: 0 12px; border-color: #3c3f41; background: #2b2d30; }
  .file-tab { height: 44px; border-bottom-color: #b69cff; color: #dfe1e5; }
  .editor-wrap { min-height: 0; padding: 16px 0; background: #1e1f22; }
  .line-gutter { flex-basis: 46px; padding-right: 12px; border-right: 1px solid #383a3d; color: #727780; }
  #editor { min-height: 0; padding-left: 14px; color: #c9d1d9; font-size: 14px; resize: none; }
  .editor-footer { flex: 0 0 54px; padding: 0 12px; border-color: #3c3f41; background: #2b2d30; color: #9da0a8; }
  .submit-button, .retry-button { border-color: #3574f0; background: #3574f0; color: #fff; }
  .submit-button:hover, .retry-button:hover { border-color: #4d86ff; background: #4d86ff; box-shadow: 0 0 16px rgba(77, 134, 255, 0.2); }
  .submit-button kbd { color: #e1eaff; }
  .ai-panel { overflow-y: auto; padding: 16px; border-left: 1px solid #3c3f41; background: #2b2d30; }
  .ai-heading { gap: 8px; color: #e4e4e7; font-size: 14px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .ai-spark { color: #b69cff; }
  .ai-status { margin: 10px 0 15px; color: #aeb1b9; font-size: 11px; }
  .hint-card { padding: 14px; border: 1px solid #66548a; border-left: 3px solid #b69cff; border-radius: 5px; background: #35313d; box-shadow: 0 5px 18px rgba(0, 0, 0, 0.14); }
  .hint-card .sidebar-label { margin: 0 0 9px; color: #d0bdff; font-size: 10px; letter-spacing: 0.1em; }
  .suggestion { margin: 0; padding: 0; border: 0; background: transparent; color: #f2eefb; font-size: 14px; font-weight: 500; line-height: 1.6; }
  .suggestion::before { content: none; }
  .ai-disclaimer { margin: 11px 0 0; color: #aeb1b9; font-size: 10px; line-height: 1.55; }
  .ai-tools { gap: 12px; margin-top: 20px; padding-top: 14px; border-color: #3c3f41; }
  .ai-solve-button { display: flex; width: 100%; min-height: 40px; align-items: center; justify-content: center; gap: 8px; margin-top: 16px; border: 1px solid #66548a; border-radius: 5px; background: #35313d; color: #f0eaff; cursor: pointer; font-size: 13px; font-weight: 600; }
  .ai-solve-button:hover { border-color: #b69cff; background: #41394f; }
  .statusbar { flex: 0 0 28px; align-items: center; margin: 0 -18px; padding: 0 12px; border-top: 1px solid #3c3f41; background: #2b2d30; color: #aeb1b9; }
  @media (max-width: 900px) {
    .workspace { grid-template-columns: 36px 250px minmax(0, 1fr); }
    .ide-main { padding-right: 12px; padding-left: 12px; }
    .ide { grid-template-columns: minmax(0, 1fr) 270px; }
    .statusbar { margin-right: -12px; margin-left: -12px; }
  }
  @media (max-width: 720px) {
    .app-shell { height: auto; min-height: 100vh; }
    .topbar { height: auto; min-height: 44px; flex-wrap: wrap; padding: 7px 10px; }
    .ide-menu { display: none; }
    .workspace { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    .tool-stripe { display: none; }
    .task-sidebar { max-height: none; padding: 16px; border-right: 0; border-bottom: 1px solid #3c3f41; }
    .task-sidebar h1 { margin-bottom: 12px; }
    .sidebar-tools { grid-template-columns: 1fr 1fr; }
    .ide-main { min-height: 650px; padding: 12px 12px 0; }
    .ide { grid-template-columns: 1fr; min-height: 0; overflow: visible; }
    .editor-pane { min-height: 360px; }
    .editor-wrap, #editor { min-height: 245px; }
    .ai-panel { border-top: 1px solid #3c3f41; border-left: 0; }
    .statusbar { margin-right: -12px; margin-left: -12px; }
  }
  @media (max-width: 460px) {
    .build-label { display: none; }
    .top-actions { gap: 4px; }
    .statusbar span:last-child { display: none; }
  }
`;

if (is2020s) {
  style.textContent += `
    :root { --cyan: #3574f0; --accent: #3574f0; }
    body { background: #1e1f22; }
    body::after { display: none; }
    .brand-mark { border-color: #3574f0; color: #fff; background: #3574f0; box-shadow: none; animation: none; }
    .eyebrow, .task-sidebar .eyebrow, .ai-spark { color: #3574f0; }
    .tool-stripe span.active { border-left-color: #3574f0; background: #303b50; color: #dce7ff; }
    .project-row.active { background: #303b50; color: #dce7ff; }
    .project-icon, .inspection-console span { color: #8db4ff; }
    .challenge-card { border-left-color: #3574f0; }
    .challenge-card .sidebar-label, .hint-card .sidebar-label { color: #8db4ff; }
    .file-tab { border-bottom-color: #3574f0; }
    .hint-card { border-color: #44516a; border-left-color: #3574f0; background: #30343d; box-shadow: none; }
    .suggestion { color: #e2e6ef; }
    .ide, .submit-button:hover, .retry-button:hover { box-shadow: none; }
    .outcome-card { border-color: #44516a; box-shadow: none; }
    .outcome-card h2 { color: #8db4ff; }
  `;
}

document.head.appendChild(style);
document.title = is2020s ? "PyCharm — 2020s" : "PyCharm — 2030s";

document.body.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <div class="brand"><span class="brand-mark" aria-hidden="true">Py</span> PyCharm</div>
      <div class="ide-menu" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Navigate</span><span>Code</span><span>Refactor</span><span>Run</span><span>Tools</span><span>Help</span></div>
      <div class="top-actions"><span class="build-label">${is2020s ? "PYCHARM // 2024.3" : "PREVIEW BUILD // 2034.09"}</span><a class="back-link" href="../">← Back to map</a></div>
    </header>
    <div class="workspace">
      <nav class="tool-stripe" aria-hidden="true"><span class="active">▤</span><span>⌕</span><span>⌘</span><span>⚙</span></nav>
      <aside class="task-sidebar" aria-label="Challenge details">
        <p class="eyebrow">${is2020s ? "2020s · Python development" : "2030s · AI-assisted development"}</p>
        <h1>${is2020s ? "Every edge case matters." : "Trust, but verify."}</h1>
        <div class="sidebar-divider"></div>
        <section class="challenge-card" aria-label="Programming challenge">
          <p class="sidebar-label">YOUR TASK</p>
          <p class="challenge-description" id="description"></p>
        </section>
        <div class="task-meta"><span>LANGUAGE</span><strong>${is2020s ? "Python 3" : "Python 4.0"}</strong><small>${is2020s ? "Python 3 · Standard library" : "Fictional language · Python 3 syntax"}</small></div>
        <div class="sidebar-tools" aria-hidden="true">
          <section>
            <div class="tool-heading">PROJECT <span>⌄</span></div>
            <div class="project-tree">
              <div class="project-row"><span class="project-icon">⌄</span><span>${is2020s ? "rusty-python-project" : "rusty-ai-suite"}</span></div>
              <div class="project-row indent"><span class="project-icon">⌄</span><span>challenges</span></div>
              <div class="project-row indent active"><span class="project-icon">Py</span><span>${is2020s ? "challenge.py" : "mission_patch.py4"}</span></div>
              <div class="project-row indent"><span class="project-icon">◇</span><span>runtime.config</span></div>
              <div class="project-row"><span class="project-icon">⌄</span><span>tests</span></div>
            </div>
            <div class="tool-status"><span>4 FILES</span><span>${is2020s ? "PYTHON 3 SDK" : "PY4 SDK"}</span></div>
          </section>
          <section>
            <div class="tool-heading">STRUCTURE <span>⌄</span></div>
            <div class="project-tree">
              <div class="project-row"><span class="project-icon">ƒ</span><span>shield_online</span></div>
              <div class="project-row indent"><span class="project-icon">↳</span><span>energy: number</span></div>
            </div>
          </section>
        </div>
      </aside>
      <main class="ide-main">
        <section class="challenge-bar" aria-label="Current challenge status">
          <div class="challenge-copy"><span class="live-dot" aria-hidden="true"></span><p class="sidebar-label">${is2020s ? "Challenge timer" : "Deployment window"}</p></div>
          <div class="timer" id="timer" role="timer" aria-live="off">${timeLimit}<span class="timer-label">SECONDS</span></div>
        </section>
        <section class="ide" aria-label="Code editor">
          <div class="editor-pane">
            <div class="editor-toolbar"><div class="file-tab"><span class="python-icon">Py</span> ${is2020s ? "challenge.py" : "mission_patch.py4"}</div><span class="toolbar-right" id="language"></span></div>
            <div class="editor-wrap"><div class="line-gutter" id="line-gutter" aria-hidden="true"></div><textarea id="editor" aria-label="Editable challenge code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
            <div class="editor-footer"><span>${is2020s ? "Python 3 · challenge code" : "AI-generated code · review required"}</span><button class="submit-button" id="submit" type="button">${is2020s ? "Run checks" : "Run patch"} <kbd>Ctrl ↵</kbd></button></div>
          </div>
          <aside class="ai-panel" aria-label="AI suggestion panel">
            <div class="ai-heading"><span class="ai-spark" aria-hidden="true">✳</span> AI Assistant</div>
            <div class="ai-status">Model online · review its suggestion</div>
            <section class="hint-card" aria-label="Challenge hint">
              <p class="sidebar-label">HINT · LOGIC CLUE</p>
              <p class="suggestion" id="suggestion"></p>
            </section>
            ${is2020s ? "" : '<button class="ai-solve-button" id="ai-solve" type="button">✦ Solve challenge</button>'}
            <p class="ai-disclaimer">${is2020s ? "Use the hint to reason through the bug before running your code." : "The model generated this patch automatically. Validate assumptions before deploying."}</p>
            <div class="ai-tools" aria-hidden="true">
              <div class="tool-heading">INSPECTION <span>⋯</span></div>
              <div class="inspection-list">
                <div class="inspection-row"><span class="inspection-mark">✓</span><span>${is2020s ? "Python 3 SDK" : "Python 4.0 SDK"}</span><span class="inspection-value">READY</span></div>
                <div class="inspection-row"><span class="inspection-mark">✓</span><span>AI context loaded</span><span class="inspection-value">LOCAL</span></div>
                <div class="inspection-row"><span class="inspection-mark">✓</span><span>Patch review</span><span class="inspection-value">MANUAL</span></div>
              </div>
              <div class="inspection-console"><span>›</span> workspace initialized<br><span>›</span> waiting for patch…</div>
            </div>
          </aside>
        </section>
        <div class="statusbar"><span id="challenge-count"></span><span>${is2020s ? "PYTHON 3 · LOCAL RUN CONFIGURATION" : "MAIN · DEPLOYMENT CHANNEL SECURE"}</span></div>
      </main>
    </div>
  </div>
`;

const description = document.querySelector<HTMLParagraphElement>("#description")!;
const editor = document.querySelector<HTMLTextAreaElement>("#editor")!;
const lineGutter = document.querySelector<HTMLDivElement>("#line-gutter")!;
const timerDisplay = document.querySelector<HTMLDivElement>("#timer")!;
const suggestion = document.querySelector<HTMLParagraphElement>("#suggestion")!;
const challengeCount = document.querySelector<HTMLSpanElement>("#challenge-count")!;
const languageDisplay = document.querySelector<HTMLSpanElement>("#language")!;
const submitButton = document.querySelector<HTMLButtonElement>("#submit")!;
const aiSolveButton = document.querySelector<HTMLButtonElement>("#ai-solve");
const challengeOrder = challenges.map((_, index) => index).sort(() => Math.random() - 0.5);
let challengeIndex = 0;
let activeChallenge = challenges[challengeOrder[challengeIndex]]!;
let secondsRemaining = timeLimit;
let timerInterval: number | undefined;
let completed = false;

function renderChallenge(challenge: Challenge, resetTimer = true): void {
  activeChallenge = challenge;
  completed = false;
  if (resetTimer) secondsRemaining = timeLimit;
  description.textContent = challenge.description;
  editor.value = challenge.brokenCode;
  suggestion.textContent = challenge.suggestion;
  languageDisplay.textContent = is2020s ? "Python 3" : "Python 4.0 · Python 3 syntax";
  challengeCount.textContent = `CHALLENGE ${challengeIndex + 1} / ${challenges.length}`;
  updateGutter();
  updateTimer();
  if (timerInterval !== undefined) window.clearInterval(timerInterval);
  timerInterval = window.setInterval(() => {
    secondsRemaining -= 1;
    updateTimer();
    if (secondsRemaining <= 0) finish(false, true);
  }, 1000);
}

function updateGutter(): void {
  const lineCount = editor.value.split("\n").length;
  lineGutter.replaceChildren(
    ...Array.from({ length: lineCount }, (_, index) => {
      const line = document.createElement("span");
      line.textContent = String(index + 1);
      return line;
    }),
  );
}

function updateTimer(): void {
  timerDisplay.classList.toggle("is-low", secondsRemaining <= 10);
  timerDisplay.setAttribute("aria-label", `${secondsRemaining} seconds remaining`);
  timerDisplay.innerHTML = `${secondsRemaining}<span class="timer-label">SECONDS</span>`;
}

function normalize(code: string): string {
  const operators = ["**=", "//=", "<<=", ">>=", "...", "==", "!=", "<=", ">=", "//", "**", "<<", ">>", "->", ":=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "@="];
  const lines = code
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const indentation = line.match(/^[\t ]*/)?.[0] ?? "";
      const content = line.slice(indentation.length);
      const tokens: string[] = [];
      let index = 0;

      while (index < content.length) {
        const character = content[index]!;
        if (/\s/.test(character)) {
          index += 1;
          continue;
        }

        if (character === "'" || character === '"') {
          const delimiter = content.startsWith(character.repeat(3), index) ? character.repeat(3) : character;
          let end = index + delimiter.length;
          while (end < content.length) {
            if (content[end] === "\\") {
              end += 2;
            } else if (content.startsWith(delimiter, end)) {
              end += delimiter.length;
              break;
            } else {
              end += 1;
            }
          }
          tokens.push(content.slice(index, end));
          index = end;
          continue;
        }

        const identifier = content.slice(index).match(/^[A-Za-z_]\w*/)?.[0];
        if (identifier) {
          tokens.push(identifier);
          index += identifier.length;
          continue;
        }

        const number = content.slice(index).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/)?.[0];
        if (number) {
          tokens.push(number);
          index += number.length;
          continue;
        }

        const operator = operators.find((candidate) => content.startsWith(candidate, index));
        if (operator) {
          tokens.push(operator);
          index += operator.length;
          continue;
        }

        tokens.push(character);
        index += 1;
      }

      return { indentation: indentation.replace(/\t/g, "    ").length, tokens };
    });
  const indentationLevels = [...new Set(lines.map((line) => line.indentation))].sort((a, b) => a - b);

  return lines
    .map((line) => `${indentationLevels.indexOf(line.indentation)}:${JSON.stringify(line.tokens)}`)
    .join("\n");
}

function finish(success: boolean, timedOut = false): void {
  if (completed) return;
  completed = true;
  if (timerInterval !== undefined) window.clearInterval(timerInterval);

  const backdrop = document.createElement("div");
  backdrop.className = "outcome-backdrop";
  backdrop.innerHTML = `
    <section class="outcome-card" role="dialog" aria-modal="true" aria-labelledby="outcome-title">
      <p class="eyebrow">${success ? "PATCH VERIFIED" : timedOut ? "WINDOW CLOSED" : "PATCH REJECTED"}</p>
      <h2 id="outcome-title">${success ? "Fixed!" : timedOut ? "Time is up." : "Not quite."}</h2>
      <p id="outcome-message"></p>
      <pre class="solution-code" id="solution-code" hidden></pre>
      <div class="outcome-actions">
        <button class="retry-button" id="retry" type="button">${success || timedOut ? "Next challenge" : "Try again"}</button>
        ${!success && !timedOut ? '<button class="solution-button" id="show-solution" type="button">Give up · show solution</button>' : ""}
        <a class="outcome-link" href="../">Back to map</a>
      </div>
    </section>
  `;
  const message = backdrop.querySelector<HTMLParagraphElement>("#outcome-message")!;
  const solutionCode = backdrop.querySelector<HTMLPreElement>("#solution-code")!;
  const showSolutionButton = backdrop.querySelector<HTMLButtonElement>("#show-solution");
  const retryButton = backdrop.querySelector<HTMLButtonElement>("#retry")!;
  let solutionShown = success || timedOut;
  message.textContent = success
    ? is2020s
      ? `Your fix passed with ${secondsRemaining} seconds left. Compare it with the reference solution below.`
      : `AI bug fixed. Deployment approved with ${secondsRemaining} seconds left. Compare your patch with the reference solution below.`
    : timedOut
      ? "The deployment window closed. Here is the reference solution; move on to the next challenge when you're ready."
      : "The submitted code still has an issue. You can try again with the time remaining or give up and view the solution.";
  if (success || timedOut) {
    solutionCode.hidden = false;
    solutionCode.textContent = activeChallenge.solution;
  }
  document.body.append(backdrop);

  showSolutionButton?.addEventListener("click", () => {
    solutionShown = true;
    solutionCode.hidden = false;
    solutionCode.textContent = activeChallenge.solution;
    message.textContent = "You gave up on this attempt. Review the reference solution, then move on to the next challenge.";
    retryButton.textContent = "Next challenge";
    showSolutionButton.textContent = "Solution shown";
    showSolutionButton.disabled = true;
  });

  retryButton.addEventListener("click", () => {
    backdrop.remove();
    if (success || solutionShown) {
      challengeIndex = (challengeIndex + 1) % challengeOrder.length;
      renderChallenge(challenges[challengeOrder[challengeIndex]]!);
    } else {
      renderChallenge(activeChallenge, timedOut);
    }
    editor.focus();
  });
  retryButton.focus();
}

function submit(): void {
  if (completed) return;
  finish(normalize(editor.value) === normalize(activeChallenge.solution));
}

editor.addEventListener("input", updateGutter);
submitButton.addEventListener("click", submit);
aiSolveButton?.addEventListener("click", () => {
  if (completed) return;
  editor.value = activeChallenge.solution;
  updateGutter();
  submit();
});
editor.addEventListener("keydown", (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    submit();
  }
});

renderChallenge(activeChallenge);