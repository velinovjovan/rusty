interface Challenge {
  id: string;
  description: string;
  brokenCode: string;
  solution: string;
  timeLimit: number;
  language: string;
  editableLines: number[];
  hint: string;
}

const challenges: Challenge[] = [
  {
    id: "10s-webstorm-inspection-errors",
    description: "In WebStorm's inspection results, show only errors and leave warnings out of the list.",
    brokenCode: `function visibleInspectionErrors(problems) {
    return problems
        .filter(problem => problem.severity !== "ERROR")
        .map(problem => problem.message);
}`,
    solution: `function visibleInspectionErrors(problems) {
    return problems
        .filter(problem => problem.severity === "ERROR")
        .map(problem => problem.message);
}`,
    timeLimit: 60,
    language: "JavaScript ES2015",
    editableLines: [3],
    hint: "Keep an inspection result only when its severity is exactly ERROR.",
  },
  {
    id: "10s-webstorm-optimize-imports",
    description: "WebStorm's Optimize Imports action should keep imports that are actually used in the file.",
    brokenCode: `function importsToKeep(imports) {
    return imports
        .filter(item => !item.isUsed)
        .map(item => item.name);
}`,
    solution: `function importsToKeep(imports) {
    return imports
        .filter(item => item.isUsed)
        .map(item => item.name);
}`,
    timeLimit: 60,
    language: "JavaScript ES2015",
    editableLines: [3],
    hint: "The cleanup should preserve used imports, not the ones marked unused.",
  },
  {
    id: "10s-webstorm-git-changes",
    description: "In WebStorm's Git tool window, list modified files but hide files marked as ignored.",
    brokenCode: `function visibleGitChanges(changes) {
    return changes
        .filter(change => change.isModified && change.isIgnored)
        .map(change => change.path);
}`,
    solution: `function visibleGitChanges(changes) {
    return changes
        .filter(change => change.isModified && !change.isIgnored)
        .map(change => change.path);
}`,
    timeLimit: 60,
    language: "JavaScript ES2015",
    editableLines: [3],
    hint: "A file must be modified and not ignored to appear in the Git changes list.",
  },
  {
    id: "10s-webstorm-runnable-targets",
    description: "WebStorm should offer a run target only for JavaScript files that have a run configuration.",
    brokenCode: `function runnableTargets(targets) {
    return targets
        .filter(target => target.isJavaScript || target.hasRunConfiguration)
        .map(target => target.name);
}`,
    solution: `function runnableTargets(targets) {
    return targets
        .filter(target => target.isJavaScript && target.hasRunConfiguration)
        .map(target => target.name);
}`,
    timeLimit: 60,
    language: "JavaScript ES2015",
    editableLines: [3],
    hint: "A target needs both a JavaScript file and a configured way to run it.",
  },
  {
    id: "10s-webstorm-todo-markers",
    description: "Show TODO markers in WebStorm only for TODO items outside ignored files.",
    brokenCode: `function visibleTodoMarkers(items) {
    return items
        .filter(item => item.isTodo || item.isIgnored)
        .map(item => item.path);
}`,
    solution: `function visibleTodoMarkers(items) {
    return items
        .filter(item => item.isTodo && !item.isIgnored)
        .map(item => item.path);
}`,
    timeLimit: 60,
    language: "JavaScript ES2015",
    editableLines: [3],
    hint: "Keep actual TODOs, but exclude anything WebStorm marks as ignored.",
  },
];

const nextChallengeStorageKey = "rusty-10s-next-challenge";
const previousChallengeId = sessionStorage.getItem(nextChallengeStorageKey);
sessionStorage.removeItem(nextChallengeStorageKey);
const availableChallenges = challenges.filter(({ id }) => id !== previousChallengeId);
const challenge = availableChallenges[Math.floor(Math.random() * availableChallenges.length)]!;
const challengeNumber = challenges.indexOf(challenge) + 1;
const functionName = challenge.brokenCode.match(/function\s+(\w+)/)?.[1] ?? "challenge";
const fileName = `${challenge.id.replace(/^10s-/, "")}.js`;

const style = document.createElement("style");
style.textContent = `
  * { box-sizing: border-box; }
  html, body { width: 100%; min-width: 360px; min-height: 100%; margin: 0; }
  body { background: #2b2b2b; color: #a9b7c6; font: 13px/1.45 'Segoe UI', Arial, sans-serif; }
  button { font: inherit; }
  .ide-frame { display: flex; min-height: 100vh; flex-direction: column; background: #2b2b2b; }
  .menu-bar { display: flex; height: 36px; flex: 0 0 36px; align-items: center; gap: 18px; padding: 0 12px; border-bottom: 1px solid #202020; background: #3c3f41; color: #c5c5c5; }
  .product-mark { display: grid; width: 22px; height: 22px; place-items: center; border: 1px solid #4a88c7; border-radius: 4px; color: #8ab4f8; font-size: 11px; font-weight: 700; }
  .menu-items { display: flex; gap: 15px; white-space: nowrap; }
  .window-title { overflow: hidden; margin-left: auto; color: #a9b7c6; text-overflow: ellipsis; white-space: nowrap; }
  .top-actions { display: flex; align-items: center; gap: 14px; white-space: nowrap; }
  .back-link { color: #a9b7c6; text-decoration: none; }
  .back-link:hover { color: #8ab4f8; }
  .toolbar { display: flex; height: 38px; flex: 0 0 38px; align-items: center; gap: 8px; padding: 0 12px; border-bottom: 1px solid #202020; background: #3c3f41; }
  .tool-button { display: grid; width: 25px; height: 25px; place-items: center; border: 0; border-radius: 3px; background: transparent; color: #bcbec0; font-size: 15px; }
  .tool-button:hover { background: #515457; }
  .toolbar-divider { height: 20px; margin: 0 3px; border-left: 1px solid #55585a; }
  .run-config { margin-left: 5px; color: #c5c5c5; }
  .toolbar-spacer { flex: 1; }
  .era-label { color: #999; font-size: 11px; letter-spacing: .04em; }
  .work-area { display: grid; min-height: 0; flex: 1; grid-template-columns: 292px minmax(400px, 1fr) 245px; }
  .project-sidebar, .right-sidebar { min-width: 0; background: #313335; }
  .project-sidebar { display: flex; flex-direction: column; border-right: 1px solid #202020; }
  .right-sidebar { border-left: 1px solid #202020; }
  .panel-title { display: flex; height: 34px; align-items: center; justify-content: space-between; padding: 0 12px; border-bottom: 1px solid #252627; color: #c5c5c5; font-size: 11px; font-weight: 600; letter-spacing: .06em; }
  .panel-title span { color: #888; font-size: 14px; }
  .project-tree { padding: 10px 0 13px; border-bottom: 1px solid #242526; color: #bcbec0; font-size: 12px; }
  .tree-row { display: flex; height: 25px; align-items: center; gap: 8px; padding: 0 12px; white-space: nowrap; }
  .tree-row.indent { padding-left: 30px; }
  .tree-row.file-active { background: #365880; color: #fff; }
  .tree-chevron { color: #888; }
  .js-icon { display: grid; width: 17px; height: 17px; place-items: center; border: 1px solid #cc7832; border-radius: 3px; color: #ffc66d; font-size: 8px; font-weight: 700; }
  .task-card { margin: 14px 12px 0; padding: 12px; border: 1px solid #4d5052; border-left: 3px solid #4a88c7; border-radius: 3px; background: #383a3c; }
  .task-label, .hint-label { margin: 0 0 7px; color: #8ab4f8; font-size: 11px; font-weight: 700; letter-spacing: .1em; }
  .task-description { margin: 0; color: #e0e0e0; font-size: 13px; line-height: 1.55; }
  .task-details { display: grid; gap: 5px; margin-top: 12px; padding-top: 9px; border-top: 1px solid #4d5052; color: #c5c5c5; font-size: 11px; }
  .task-details strong { color: #a9c7e8; font-weight: 500; }
  .hint-card { margin: 12px; padding: 12px; border: 1px solid #615b3c; border-left: 3px solid #bbb529; border-radius: 3px; background: #3b392e; }
  .hint-label { color: #e6d76a; }
  .hint-text { margin: 0; color: #eee8bd; font-size: 12px; line-height: 1.5; }
  .sidebar-footer { margin-top: auto; padding: 10px 12px; border-top: 1px solid #252627; color: #888; font-size: 10px; }
  .editor-workspace { display: flex; min-width: 0; flex-direction: column; background: #2b2b2b; }
  .tab-strip { display: flex; height: 36px; flex: 0 0 36px; align-items: stretch; border-bottom: 1px solid #202020; background: #3c3f41; }
  .file-tab { display: flex; min-width: 160px; align-items: center; gap: 8px; padding: 0 13px; border-right: 1px solid #2b2b2b; border-bottom: 2px solid #4a88c7; background: #2b2b2b; color: #e0e0e0; }
  .tab-close { margin-left: auto; color: #888; }
  .editor-heading { display: flex; min-height: 42px; align-items: center; justify-content: space-between; padding: 0 15px; border-bottom: 1px solid #3c3f41; color: #a9b7c6; font-size: 12px; }
  .editor-heading strong { color: #c5c5c5; font-weight: 500; }
  .timer { min-width: 89px; padding: 5px 9px; border: 1px solid #55585a; border-radius: 3px; background: #333537; color: #ffc66d; font: 600 15px Consolas, monospace; text-align: center; }
  .timer.is-low { border-color: #a34a3b; color: #ff7b72; }
  .timer small { margin-left: 5px; color: #a9b7c6; font: 10px 'Segoe UI', Arial, sans-serif; }
  .editor-wrap { display: flex; min-height: 250px; flex: 1; overflow: hidden; background: #2b2b2b; }
  .line-gutter { width: 51px; flex: 0 0 51px; overflow: hidden; padding: 12px 0; border-right: 1px solid #383a3c; background: #313335; color: #606366; font: 13px/20px Consolas, 'Courier New', monospace; text-align: right; }
  .gutter-line { display: flex; height: 20px; align-items: center; justify-content: flex-end; gap: 6px; padding-right: 7px; }
  .gutter-line.editable { background: #39352e; color: #c5c5c5; }
  .gutter-number { min-width: 19px; }
  .gutter-marker { color: #cc7832; font-size: 9px; }
  .editor { width: 100%; min-width: 0; height: auto; resize: none; overflow: auto; padding: 12px 15px; border: 0; outline: 0; background: transparent; color: #a9b7c6; caret-color: #fff; font: 13px/20px Consolas, 'Courier New', monospace; tab-size: 4; white-space: pre; }
  .editor::selection { background: #214283; }
  .run-bar { display: flex; min-height: 48px; align-items: center; justify-content: space-between; gap: 12px; padding: 7px 14px; border-top: 1px solid #3c3f41; background: #313335; }
  .run-note { color: #929699; font-size: 11px; }
  .run-button, .result-button { min-height: 30px; padding: 0 13px; border: 1px solid #4a88c7; border-radius: 3px; background: #365880; color: #fff; cursor: pointer; }
  .result-button { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
  .result-button[hidden] { display: none; }
  .run-button:hover, .result-button:hover { background: #3f6b9b; }
  .run-button kbd { margin-left: 7px; color: #c5d7eb; font: 10px Consolas, monospace; }
  .run-output { min-height: 59px; padding: 8px 14px; border-top: 1px solid #242526; background: #313335; color: #929699; font: 11px/1.7 Consolas, monospace; }
  .output-title { color: #c5c5c5; }
  .right-section { padding-bottom: 12px; border-bottom: 1px solid #252627; }
  .quick-docs { margin: 12px; padding: 12px; border: 1px solid #4d5052; border-radius: 3px; background: #383a3c; }
  .quick-docs h2 { margin: 0 0 9px; color: #c5c5c5; font-size: 12px; font-weight: 600; }
  .quick-docs p { margin: 0; color: #a9b7c6; font-size: 11px; line-height: 1.55; }
  .quick-docs code { color: #ffc66d; font: 11px Consolas, monospace; }
  .structure-list { padding: 8px 0; color: #a9b7c6; font-size: 11px; }
  .structure-row { padding: 5px 12px; }
  .structure-row.active { background: #3d4143; color: #8ab4f8; }
  .statusbar { display: flex; height: 23px; flex: 0 0 23px; align-items: center; justify-content: space-between; padding: 0 10px; background: #3c3f41; color: #c5c5c5; font-size: 10px; }
  .status-accent { color: #8ab4f8; }
  .result-overlay { position: fixed; z-index: 5; inset: 0; display: grid; place-items: center; padding: 20px; background: rgb(0 0 0 / 68%); }
  .result-overlay[hidden] { display: none; }
  .result-card { width: min(590px, 100%); max-height: min(680px, 90vh); overflow: auto; padding: 22px; border: 1px solid #5b5e60; border-radius: 5px; background: #313335; box-shadow: 0 16px 60px rgb(0 0 0 / 45%); }
  .result-eyebrow { margin: 0 0 7px; color: #cc7832; font-size: 11px; font-weight: 700; letter-spacing: .1em; }
  .result-card h2 { margin: 0 0 8px; color: #e6e6e6; font-size: 22px; }
  .result-message { margin: 0 0 14px; color: #bcbec0; line-height: 1.5; }
  .reference-title { margin: 0 0 6px; color: #8ab4f8; font-size: 11px; font-weight: 700; letter-spacing: .08em; }
  .reference-code { max-height: 280px; overflow: auto; margin: 0 0 15px; padding: 12px; border: 1px solid #45484a; border-radius: 3px; background: #27292b; color: #a9b7c6; font: 12px/1.55 Consolas, monospace; white-space: pre; }
  .result-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  .result-button.secondary { border-color: #55585a; background: #3c3f41; color: #d4d4d4; }
  @media (max-width: 1100px) { .work-area { grid-template-columns: 278px minmax(0, 1fr); } .right-sidebar { display: none; } }
  @media (max-width: 760px) {
    html, body { min-width: 360px; }
    .menu-bar { gap: 9px; }
    .menu-items { gap: 9px; overflow: hidden; }
    .window-title, .toolbar .era-label, .toolbar-divider:last-of-type { display: none; }
    .top-actions { margin-left: auto; }
    .work-area { grid-template-columns: minmax(0, 1fr); }
    .project-sidebar { order: 2; border-top: 1px solid #202020; border-right: 0; }
    .editor-workspace { order: 1; min-height: 65vh; }
    .sidebar-footer { display: none; }
    .result-card { padding: 17px; }
  }
`;
document.head.appendChild(style);
document.title = "WebStorm — 2010s";

document.body.innerHTML = `
  <div class="ide-frame">
    <header class="menu-bar">
      <span class="product-mark" aria-hidden="true">WS</span>
      <nav class="menu-items" aria-label="IDE menu"><span>File</span><span>Edit</span><span>View</span><span>Navigate</span><span>Code</span><span>Inspect</span><span>Refactor</span><span>Run</span><span>Tools</span><span>Help</span></nav>
      <span class="window-title">WebStorm 2018 · JavaScript</span>
      <div class="top-actions"><a class="back-link" href="../">← Back to map</a></div>
    </header>
    <div class="toolbar" aria-hidden="true">
      <span class="tool-button">⌂</span><span class="tool-button">◧</span><span class="toolbar-divider"></span>
      <span class="tool-button">▶</span><span class="tool-button">▣</span><span class="run-config" id="run-config"></span>
      <span class="toolbar-spacer"></span><span class="era-label">JAVASCRIPT ES2015 · DARCULA THEME</span>
    </div>
    <div class="work-area">
      <aside class="project-sidebar" aria-label="Project and challenge">
        <div class="panel-title">PROJECT <span>⌄</span></div>
        <div class="project-tree" aria-hidden="true">
          <div class="tree-row"><span class="tree-chevron">⌄</span><span>webstorm-project</span></div>
          <div class="tree-row indent"><span class="tree-chevron">⌄</span><span>src</span></div>
          <div class="tree-row indent file-active"><span class="js-icon">JS</span><span id="project-file"></span></div>
          <div class="tree-row indent"><span class="tree-chevron">⌄</span><span>model</span></div>
          <div class="tree-row"><span class="tree-chevron">⌄</span><span>test</span></div>
        </div>
        <section class="task-card" aria-label="Programming challenge">
          <p class="task-label">YOUR TASK</p>
          <p class="task-description" id="description"></p>
          <div class="task-details"><span>LANGUAGE&nbsp; <strong id="language"></strong></span><span>IDE&nbsp; <strong>WebStorm 2018</strong></span><span>EDIT THESE LINES&nbsp; <strong id="editable-lines"></strong></span></div>
        </section>
        <section class="hint-card" aria-label="Challenge hint">
          <p class="hint-label">QUICK HINT</p>
          <p class="hint-text" id="hint"></p>
        </section>
        <div class="sidebar-footer"><span id="challenge-number"></span> &nbsp;·&nbsp; one challenge selected for this run</div>
      </aside>
      <main class="editor-workspace">
        <div class="tab-strip"><div class="file-tab"><span class="js-icon">JS</span><span id="tab-file"></span><span class="tab-close">×</span></div></div>
        <div class="editor-heading"><strong>Code Editor</strong><div class="timer" id="timer" role="timer" aria-live="off"></div></div>
        <div class="editor-wrap"><div class="line-gutter" id="line-gutter" aria-hidden="true"></div><textarea class="editor" id="editor" aria-label="Editable JavaScript challenge code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
        <div class="run-bar"><span class="run-note">Change the highlighted line(s), then run the checks.</span><button class="run-button" id="submit" type="button">▶ Run checks <kbd>Ctrl ↵</kbd></button></div>
        <div class="run-output"><span class="output-title">Run · Challenge checks</span><br><span id="run-status">Ready. Fix the WebStorm workflow logic and run the checks.</span></div>
      </main>
      <aside class="right-sidebar" aria-label="IDE tool windows">
        <div class="panel-title">QUICK DOCUMENTATION <span>⌄</span></div>
        <section class="quick-docs"><h2>WebStorm · JavaScript</h2><p>WebStorm inspections, Optimize Imports, and the Git tool window help review JavaScript code and project changes.</p></section>
        <div class="right-section"><div class="panel-title">STRUCTURE <span>⌄</span></div><div class="structure-list"><div class="structure-row">▾ function <span id="structure-function"></span></div><div class="structure-row active">　JavaScript · challenge</div></div></div>
      </aside>
    </div>
    <footer class="statusbar"><span><span class="status-accent">Ready</span> &nbsp;·&nbsp; JavaScript ES2015</span><span id="status-challenge"></span><span>WebStorm · Darcula</span></footer>
  </div>
  <div class="result-overlay" id="result-overlay" hidden>
    <section class="result-card" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <p class="result-eyebrow" id="result-eyebrow">CHALLENGE RESULT</p>
      <h2 id="result-title"></h2>
      <p class="result-message" id="result-message"></p>
      <div id="reference-panel" hidden><p class="reference-title">REFERENCE SOLUTION</p><pre class="reference-code" id="reference-code"></pre></div>
      <div class="result-actions"><button class="result-button secondary" id="retry" type="button">Try again</button><button class="result-button secondary" id="surrender" type="button">Give up · show solution</button><button class="result-button" id="new-challenge" type="button" hidden>New challenge</button><a class="result-button" id="result-map" href="../">Back to map</a></div>
    </section>
  </div>
`;

const description = document.querySelector<HTMLParagraphElement>("#description")!;
const hint = document.querySelector<HTMLParagraphElement>("#hint")!;
const editor = document.querySelector<HTMLTextAreaElement>("#editor")!;
const lineGutter = document.querySelector<HTMLDivElement>("#line-gutter")!;
const timerDisplay = document.querySelector<HTMLDivElement>("#timer")!;
const runStatus = document.querySelector<HTMLSpanElement>("#run-status")!;
const resultOverlay = document.querySelector<HTMLDivElement>("#result-overlay")!;
const resultTitle = document.querySelector<HTMLHeadingElement>("#result-title")!;
const resultMessage = document.querySelector<HTMLParagraphElement>("#result-message")!;
const referencePanel = document.querySelector<HTMLDivElement>("#reference-panel")!;
const referenceCode = document.querySelector<HTMLPreElement>("#reference-code")!;
const retryButton = document.querySelector<HTMLButtonElement>("#retry")!;
const surrenderButton = document.querySelector<HTMLButtonElement>("#surrender")!;
const newChallengeButton = document.querySelector<HTMLButtonElement>("#new-challenge")!;
const submitButton = document.querySelector<HTMLButtonElement>("#submit")!;
const resultEyebrow = document.querySelector<HTMLParagraphElement>("#result-eyebrow")!;
const editableLines = new Set(challenge.editableLines);
let secondsRemaining = challenge.timeLimit;
let timerInterval: number | undefined;
let completed = false;
let timedOut = false;

description.textContent = challenge.description;
hint.textContent = challenge.hint;
editor.value = challenge.brokenCode;
document.querySelector<HTMLSpanElement>("#language")!.textContent = challenge.language;
document.querySelector<HTMLSpanElement>("#editable-lines")!.textContent = challenge.editableLines.join(", ");
document.querySelector<HTMLSpanElement>("#project-file")!.textContent = fileName;
document.querySelector<HTMLSpanElement>("#tab-file")!.textContent = fileName;
document.querySelector<HTMLSpanElement>("#run-config")!.textContent = functionName;
document.querySelector<HTMLDivElement>("#structure-function")!.textContent = functionName;
document.querySelector<HTMLSpanElement>("#challenge-number")!.textContent = `CHALLENGE ${challengeNumber} / ${challenges.length}`;
document.querySelector<HTMLSpanElement>("#status-challenge")!.textContent = `${challenge.language} · ${challenge.id}`;

function updateGutter(): void {
  const lines = editor.value.split("\n");
  lineGutter.replaceChildren(
    ...lines.map((_, index) => {
      const lineNumber = index + 1;
      const line = document.createElement("div");
      const number = document.createElement("span");
      const marker = document.createElement("span");
      line.className = `gutter-line${editableLines.has(lineNumber) ? " editable" : ""}`;
      number.className = "gutter-number";
      number.textContent = String(lineNumber);
      marker.className = "gutter-marker";
      marker.textContent = editableLines.has(lineNumber) ? "●" : "";
      line.append(number, marker);
      return line;
    }),
  );
}

function updateTimer(): void {
  timerDisplay.classList.toggle("is-low", secondsRemaining <= 10);
  timerDisplay.setAttribute("aria-label", `${secondsRemaining} seconds remaining`);
  timerDisplay.innerHTML = `${secondsRemaining}<small>SEC</small>`;
}

function startTimer(): void {
  stopTimer();
  timerInterval = window.setInterval(() => {
    secondsRemaining = Math.max(0, secondsRemaining - 1);
    updateTimer();
    if (secondsRemaining === 0) showResult(false, true);
  }, 1000);
}

function stopTimer(): void {
  if (timerInterval !== undefined) {
    window.clearInterval(timerInterval);
    timerInterval = undefined;
  }
}

function normalize(code: string): string {
  const lines = code
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[\t ]+$/g, ""));
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === "") lines.pop();
  return lines.join("\n");
}

function showResult(success: boolean, timeout: boolean): void {
  timedOut = timeout;
  if (success || timeout) {
    completed = true;
  }
  stopTimer();

  resultOverlay.hidden = false;
  resultEyebrow.textContent = success ? "CHECKS PASSED" : timeout ? "TIME EXPIRED" : "CHECKS FAILED";
  resultTitle.textContent = success ? "Fixed!" : timeout ? "Time is up" : "Not quite yet";
  resultMessage.textContent = success
    ? `The WebStorm workflow logic is fixed with ${secondsRemaining} seconds remaining. Compare your code with the reference solution.`
    : timeout
      ? "The timer ran out. Review the reference solution, then retry or head back to the map."
      : "That patch does not match the expected behavior yet. The timer is paused while this result is open; retry to continue with the remaining time or give up to see the solution.";
  referencePanel.hidden = !success && !timeout;
  referenceCode.textContent = success || timeout ? challenge.solution : "";
  retryButton.hidden = success;
  surrenderButton.hidden = success || timeout;
  newChallengeButton.hidden = !success;
  runStatus.textContent = success ? "Checks passed. Challenge fixed." : timeout ? "Time expired. Reference solution shown." : "Checks failed. Adjust the highlighted line(s) and try again.";
}

function handleSubmit(): void {
  if (completed) return;
  if (normalize(editor.value) === normalize(challenge.solution)) {
    showResult(true, false);
  } else {
    showResult(false, false);
  }
}

editor.addEventListener("input", updateGutter);
editor.addEventListener("scroll", () => {
  lineGutter.scrollTop = editor.scrollTop;
});
submitButton.addEventListener("click", handleSubmit);
editor.addEventListener("keydown", (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    handleSubmit();
  }
});
retryButton.addEventListener("click", () => {
  resultOverlay.hidden = true;
  editor.value = challenge.brokenCode;
  updateGutter();
  if (timedOut) {
    secondsRemaining = challenge.timeLimit;
  }
  completed = false;
  timedOut = false;
  updateTimer();
  startTimer();
  editor.focus();
});
newChallengeButton.addEventListener("click", () => {
  sessionStorage.setItem(nextChallengeStorageKey, challenge.id);
  window.location.reload();
});
surrenderButton.addEventListener("click", () => {
  referencePanel.hidden = false;
  referenceCode.textContent = challenge.solution;
  resultMessage.textContent = "You gave up on this attempt. Review the reference solution, then head back to the map.";
  runStatus.textContent = "Attempt surrendered. Reference solution shown.";
  completed = true;
  surrenderButton.hidden = true;
  retryButton.hidden = true;
  newChallengeButton.hidden = false;
});

updateGutter();
updateTimer();
startTimer();