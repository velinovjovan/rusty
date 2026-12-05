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
    id: "00s-project-loader-exception",
    description: "The IntelliJ project loader opens a project file, but its method does not declare the checked exception it can throw.",
    brokenCode: `import java.io.FileInputStream;
import java.io.IOException;

class IdeaProjectLoader {
    FileInputStream openProjectFile(String path) {
        return new FileInputStream(path);
    }
}`,
    solution: `import java.io.FileInputStream;
import java.io.IOException;

class IdeaProjectLoader {
    FileInputStream openProjectFile(String path) throws IOException {
        return new FileInputStream(path);
    }
}`,
    timeLimit: 75,
    language: "Java 1.4 · IntelliJ IDEA Classic",
    editableLines: [5],
    hint: "FileInputStream can throw IOException. In this Java version, declare that checked exception in the method signature.",
  },
  {
    id: "00s-plugin-visibility",
    description: "The IntelliJ plugin manager should list a plugin only when it is both enabled and compatible with the current IDE version.",
    brokenCode: `class IdeaPluginManager {
    boolean shouldShowPlugin(boolean enabled, boolean compatible) {
        return enabled || compatible;
    }
}`,
    solution: `class IdeaPluginManager {
    boolean shouldShowPlugin(boolean enabled, boolean compatible) {
        return enabled && compatible;
    }
}`,
    timeLimit: 75,
    language: "Java 1.4 · IntelliJ IDEA Classic",
    editableLines: [3],
    hint: "Both conditions must be true: the plugin needs to be enabled and compatible.",
  },
  {
    id: "00s-keymap-string-check",
    description: "The IntelliJ keymap should recognize the Run action by comparing the action ID's text, not object identity.",
    brokenCode: `class IdeaKeymap {
    boolean isRunAction(String actionId) {
        return actionId == "Run";
    }
}`,
    solution: `class IdeaKeymap {
    boolean isRunAction(String actionId) {
        return "Run".equals(actionId);
    }
}`,
    timeLimit: 75,
    language: "Java 1.4 · IntelliJ IDEA Classic",
    editableLines: [3],
    hint: "Java Strings should be compared by their contents; calling equals on the literal also safely handles a null actionId.",
  },
  {
    id: "00s-project-index-exclusions",
    description: "The IntelliJ project index should include project files only when they are not marked as excluded.",
    brokenCode: `class IdeaProjectIndexer {
    boolean shouldIndex(boolean isProjectFile, boolean isExcluded) {
        return isProjectFile || isExcluded;
    }
}`,
    solution: `class IdeaProjectIndexer {
    boolean shouldIndex(boolean isProjectFile, boolean isExcluded) {
        return isProjectFile && !isExcluded;
    }
}`,
    timeLimit: 75,
    language: "Java 1.4 · IntelliJ IDEA Classic",
    editableLines: [3],
    hint: "An excluded file must never be indexed, and the file must belong to the project.",
  },
  {
    id: "00s-inspection-quick-fix",
    description: "Show an IntelliJ inspection quick fix only when a problem was found in a writable file.",
    brokenCode: `class IdeaQuickFix {
    boolean shouldOffer(boolean problemFound, boolean fileReadOnly) {
        return problemFound || fileReadOnly;
    }
}`,
    solution: `class IdeaQuickFix {
    boolean shouldOffer(boolean problemFound, boolean fileReadOnly) {
        return problemFound && !fileReadOnly;
    }
}`,
    timeLimit: 75,
    language: "Java 1.4 · IntelliJ IDEA Classic",
    editableLines: [3],
    hint: "Both conditions matter: there must be a problem, and the file must allow edits.",
  },
];

const nextChallengeStorageKey = "rusty-00s-next-challenge";
const previousChallengeId = sessionStorage.getItem(nextChallengeStorageKey);
sessionStorage.removeItem(nextChallengeStorageKey);
const availableChallenges = challenges.filter(({ id }) => id !== previousChallengeId);
const challenge = availableChallenges[Math.floor(Math.random() * availableChallenges.length)]!;
const challengeNumber = challenges.indexOf(challenge) + 1;
const className = challenge.brokenCode.match(/class\s+(\w+)/)?.[1] ?? "Challenge";

const style = document.createElement("style");
style.textContent = `
  * { box-sizing: border-box; }
  html, body { width: 100%; min-width: 360px; min-height: 100%; margin: 0; }
  body { background: #c9c9c9; color: #202020; font: 12px/1.4 Tahoma, Arial, sans-serif; }
  button { font: inherit; }
  .ide-frame { display: flex; min-height: 100vh; flex-direction: column; border: 1px solid #888; background: #ececec; }
  .title-bar { display: flex; height: 29px; flex: 0 0 29px; align-items: center; gap: 8px; padding: 0 8px; border-bottom: 1px solid #aaa; background: linear-gradient(#f7f7f7, #dedede); color: #333; }
  .product-mark { display: grid; width: 18px; height: 18px; place-items: center; border: 1px solid #8e642f; background: #d7953c; color: #fff; font-size: 10px; font-weight: 700; }
  .window-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .window-controls { display: flex; gap: 3px; margin-left: auto; color: #444; }
  .window-controls span { display: grid; width: 22px; height: 18px; place-items: center; border: 1px solid #bbb; background: #eee; }
  .menu-bar { display: flex; min-height: 27px; align-items: center; gap: 15px; padding: 0 10px; border-bottom: 1px solid #aaa; background: #e8e8e8; color: #242424; white-space: nowrap; }
  .toolbar { display: flex; min-height: 34px; align-items: center; gap: 5px; padding: 3px 8px; border-bottom: 1px solid #a7a7a7; background: #d4d0c8; }
  .tool-button { display: grid; width: 25px; height: 24px; place-items: center; border: 1px solid #aaa; border-radius: 2px; background: linear-gradient(#fff, #e1e1e1); color: #333; font-size: 14px; }
  .tool-button:hover { border-color: #668bb8; background: #edf4fc; }
  .toolbar-divider { height: 21px; margin: 0 4px; border-left: 1px solid #aaa; border-right: 1px solid #f7f7f7; }
  .run-config { margin-left: 4px; color: #333; }
  .toolbar-spacer { flex: 1; }
  .era-label { color: #666; font-size: 10px; }
  .top-actions a { color: #164b82; text-decoration: none; }
  .work-area { display: grid; min-height: 0; flex: 1; grid-template-columns: 262px minmax(400px, 1fr) 230px; }
  .project-sidebar, .right-sidebar { min-width: 0; background: #e8e8e8; }
  .project-sidebar { display: flex; flex-direction: column; border-right: 1px solid #aaa; }
  .right-sidebar { border-left: 1px solid #aaa; }
  .panel-title { display: flex; min-height: 27px; align-items: center; justify-content: space-between; padding: 0 9px; border-bottom: 1px solid #bbb; background: linear-gradient(#f6f6f6, #ddd); color: #333; font-size: 11px; font-weight: 700; }
  .panel-title span { color: #666; font-size: 13px; }
  .project-tree { padding: 7px 0 10px; border-bottom: 1px solid #c1c1c1; color: #333; font-size: 11px; }
  .tree-row { display: flex; min-height: 22px; align-items: center; gap: 7px; padding: 0 9px; white-space: nowrap; }
  .tree-row.indent { padding-left: 26px; }
  .tree-row.file-active { border-top: 1px solid #c2d4e8; border-bottom: 1px solid #c2d4e8; background: #d8e6f5; }
  .tree-chevron { color: #666; }
  .folder-icon { color: #ba8a35; }
  .java-icon { display: grid; width: 15px; height: 15px; place-items: center; border: 1px solid #977332; background: #e5c777; color: #473b1f; font: bold 9px Georgia, serif; }
  .task-card { margin: 12px 9px 0; padding: 10px; border: 1px solid #b5a16f; border-left: 3px solid #c48a32; background: #fff8df; }
  .task-label, .hint-label { margin: 0 0 6px; color: #6b4a13; font-size: 10px; font-weight: 700; letter-spacing: .08em; }
  .task-description { margin: 0; color: #28251e; font-size: 12px; line-height: 1.5; }
  .task-details { display: grid; gap: 4px; margin-top: 9px; padding-top: 7px; border-top: 1px solid #e4d8b8; color: #555; font-size: 10px; }
  .task-details strong { color: #654b20; font-weight: 700; }
  .hint-card { margin: 10px 9px; padding: 9px; border: 1px solid #c7b66e; border-left: 3px solid #c39b23; background: #fffbdc; }
  .hint-label { color: #715900; }
  .hint-text { margin: 0; color: #3e381d; font-size: 11px; line-height: 1.5; }
  .sidebar-footer { margin-top: auto; padding: 8px 9px; border-top: 1px solid #bbb; color: #666; font-size: 10px; }
  .editor-workspace { display: flex; min-width: 0; flex-direction: column; background: #fff; }
  .tab-strip { display: flex; min-height: 29px; align-items: stretch; border-bottom: 1px solid #aaa; background: #dedede; }
  .file-tab { display: flex; min-width: 155px; align-items: center; gap: 7px; padding: 0 10px; border-right: 1px solid #aaa; border-top: 2px solid #b9802c; background: #fff; color: #222; }
  .tab-close { margin-left: auto; color: #555; }
  .editor-heading { display: flex; min-height: 31px; align-items: center; justify-content: space-between; padding: 0 10px; border-bottom: 1px solid #d0d0d0; background: #f7f7f7; color: #555; font-size: 11px; }
  .editor-heading strong { color: #333; font-weight: 700; }
  .timer { min-width: 78px; padding: 3px 7px; border: 1px solid #aaa; background: #fff; color: #784b0c; font: bold 14px "Courier New", monospace; text-align: center; }
  .timer.is-low { border-color: #a33; color: #a11; }
  .timer small { margin-left: 4px; color: #666; font: 9px Tahoma, Arial, sans-serif; }
  .editor-wrap { display: flex; min-height: 250px; flex: 1; overflow: hidden; background: #fff; }
  .line-gutter { width: 43px; flex: 0 0 43px; overflow: hidden; padding: 10px 0; border-right: 1px solid #ddd; background: #f1f1f1; color: #888; font: 13px/20px "Courier New", monospace; text-align: right; }
  .gutter-line { display: flex; height: 20px; align-items: center; justify-content: flex-end; gap: 4px; padding-right: 5px; }
  .gutter-line.editable { background: #fff2cc; color: #444; }
  .gutter-number { min-width: 17px; }
  .gutter-marker { color: #b47a1b; font-size: 9px; }
  .editor { width: 100%; min-width: 0; height: auto; resize: none; overflow: auto; padding: 10px 12px; border: 0; outline: 0; background: #fff; color: #202020; caret-color: #111; font: 13px/20px "Courier New", Courier, monospace; tab-size: 4; white-space: pre; }
  .editor::selection { background: #c8ddf2; }
  .run-bar { display: flex; min-height: 42px; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 10px; border-top: 1px solid #aaa; background: #e5e5e5; }
  .run-note { color: #555; font-size: 10px; }
  .run-button, .result-button { min-height: 27px; padding: 0 11px; border: 1px solid #888; border-radius: 2px; background: linear-gradient(#fff, #ddd); color: #222; cursor: pointer; }
  .result-button { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
  .result-button[hidden] { display: none; }
  .run-button:hover, .result-button:hover { border-color: #557fa9; background: #edf4fc; }
  .run-button kbd { margin-left: 6px; color: #555; font: 9px "Courier New", monospace; }
  .run-output { min-height: 48px; padding: 6px 10px; border-top: 1px solid #c7c7c7; background: #f0f0f0; color: #555; font: 10px/1.6 "Courier New", monospace; }
  .output-title { color: #333; font-weight: 700; }
  .quick-docs { margin: 9px; padding: 9px; border: 1px solid #bbb; background: #f8f8f8; }
  .quick-docs h2 { margin: 0 0 7px; color: #333; font-size: 11px; }
  .quick-docs p { margin: 0; color: #555; font-size: 10px; line-height: 1.5; }
  .quick-docs code { color: #70480e; font: 10px "Courier New", monospace; }
  .structure-list { padding: 6px 0; color: #444; font-size: 10px; }
  .structure-row { padding: 4px 9px; }
  .structure-row.active { background: #d8e6f5; color: #173c60; }
  .statusbar { display: flex; min-height: 21px; flex: 0 0 21px; align-items: center; justify-content: space-between; gap: 8px; padding: 0 8px; border-top: 1px solid #aaa; background: #d4d0c8; color: #333; font-size: 9px; }
  .status-accent { color: #245c26; font-weight: 700; }
  .result-overlay { position: fixed; z-index: 5; inset: 0; display: grid; place-items: center; padding: 18px; background: rgb(0 0 0 / 48%); }
  .result-overlay[hidden] { display: none; }
  .result-card { width: min(560px, 100%); max-height: 90vh; overflow: auto; padding: 18px; border: 1px solid #777; background: #ededed; box-shadow: 0 8px 28px rgb(0 0 0 / 35%); }
  .result-eyebrow { margin: 0 0 6px; color: #805719; font-size: 10px; font-weight: 700; letter-spacing: .08em; }
  .result-card h2 { margin: 0 0 7px; color: #222; font-size: 20px; }
  .result-message { margin: 0 0 12px; color: #444; line-height: 1.5; }
  .reference-title { margin: 0 0 5px; color: #70480e; font-size: 10px; font-weight: 700; letter-spacing: .06em; }
  .reference-code { max-height: 250px; overflow: auto; margin: 0 0 12px; padding: 10px; border: 1px solid #bbb; background: #fff; color: #222; font: 12px/1.5 "Courier New", monospace; white-space: pre; }
  .result-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 7px; }
  .result-button.secondary { background: #e2e2e2; }
  @media (max-width: 1050px) { .work-area { grid-template-columns: 250px minmax(0, 1fr); } .right-sidebar { display: none; } }
  @media (max-width: 720px) {
    .menu-bar { gap: 8px; overflow: hidden; }
    .menu-bar span:nth-last-child(-n+4) { display: none; }
    .toolbar .era-label, .toolbar-divider:last-of-type { display: none; }
    .work-area { grid-template-columns: minmax(0, 1fr); }
    .project-sidebar { order: 2; border-top: 1px solid #aaa; border-right: 0; }
    .editor-workspace { order: 1; min-height: 62vh; }
    .sidebar-footer { display: none; }
    .result-card { padding: 14px; }
  }
`;
document.head.appendChild(style);
document.title = "IntelliJ IDEA Classic — 2000s";

document.body.innerHTML = `
  <div class="ide-frame">
    <header class="title-bar">
      <span class="product-mark" aria-hidden="true">IJ</span>
      <span class="window-title">${className}.java — IntelliJ IDEA 5.0</span>
      <div class="window-controls" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
    </header>
    <nav class="menu-bar" aria-label="IDE menu"><span>File</span><span>Edit</span><span>View</span><span>Navigate</span><span>Code</span><span>Analyze</span><span>Refactor</span><span>Build</span><span>Run</span><span>Tools</span><span>Window</span><span>Help</span></nav>
    <div class="toolbar">
      <button class="tool-button" type="button" aria-label="Open project">📂</button><button class="tool-button" type="button" aria-label="Save">▣</button><span class="toolbar-divider"></span><button class="tool-button" type="button" aria-label="Back">◀</button><button class="tool-button" type="button" aria-label="Forward">▶</button><span class="toolbar-divider"></span><button class="tool-button" type="button" aria-label="Build">🔨</button><button class="tool-button" type="button" aria-label="Run">▶</button><span class="run-config" id="run-config"></span><span class="toolbar-spacer"></span><span class="era-label">JAVA 1.4 · CLASSIC SWING UI</span><span class="toolbar-divider"></span><span class="top-actions"><a href="../">Back to map</a></span>
    </div>
    <div class="work-area">
      <aside class="project-sidebar" aria-label="Project and challenge">
        <div class="panel-title">PROJECT <span>⌄</span></div>
        <div class="project-tree">
          <div class="tree-row"><span class="tree-chevron">▾</span><span class="folder-icon">▰</span><span>IntelliJ IDEA Project</span></div>
          <div class="tree-row indent"><span class="tree-chevron">▾</span><span class="folder-icon">▰</span><span>src</span></div>
          <div class="tree-row indent file-active"><span class="java-icon">J</span><span id="project-file"></span></div>
          <div class="tree-row indent"><span class="folder-icon">▰</span><span>lib</span></div>
          <div class="tree-row indent"><span class="folder-icon">▰</span><span>.idea</span></div>
        </div>
        <section class="task-card" aria-label="Your task">
          <p class="task-label">YOUR TASK</p>
          <p class="task-description" id="description"></p>
          <div class="task-details"><span>Language: <strong id="language"></strong></span><span>Change line: <strong id="editable-lines"></strong></span><span>IDE era: <strong>IntelliJ IDEA 4–8</strong></span></div>
        </section>
        <section class="hint-card" aria-label="Challenge hint"><p class="hint-label">QUICK HINT</p><p class="hint-text" id="hint"></p></section>
        <div class="sidebar-footer"><span id="challenge-number"></span> &nbsp;·&nbsp; selected from the classic Java challenge set</div>
      </aside>
      <main class="editor-workspace">
        <div class="tab-strip"><div class="file-tab"><span class="java-icon">J</span><span id="tab-file"></span><span class="tab-close">×</span></div></div>
        <div class="editor-heading"><strong>Editor</strong><div class="timer" id="timer" role="timer" aria-live="off"></div></div>
        <div class="editor-wrap"><div class="line-gutter" id="line-gutter" aria-hidden="true"></div><textarea class="editor" id="editor" aria-label="Editable Java challenge code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
        <div class="run-bar"><span class="run-note">Edit the marked line, then compile and check the result.</span><button class="run-button" id="submit" type="button">▶ Run checks <kbd>Ctrl ↵</kbd></button></div>
        <div class="run-output"><span class="output-title">Run · Compile</span><br><span id="run-status">Ready. Fix the Java code and run the checks.</span></div>
      </main>
      <aside class="right-sidebar" aria-label="IDE tool windows">
        <div class="panel-title">QUICK DOCUMENTATION <span>⌄</span></div>
        <section class="quick-docs"><h2>Java 1.4 notes</h2><p>Classic Java uses raw collections, explicit casts, checked exceptions, and <code>equals</code> for comparing String contents.</p></section>
        <div class="panel-title">STRUCTURE <span>⌄</span></div><div class="structure-list"><div class="structure-row">▾ class <span id="structure-class"></span></div><div class="structure-row active">　method · challenge</div></div>
        <div class="panel-title">TODO <span>⌄</span></div><div class="structure-list"><div class="structure-row">▸ repair marked code</div><div class="structure-row">▸ run checks</div></div>
      </aside>
    </div>
    <footer class="statusbar"><span><span class="status-accent">Ready</span> &nbsp;·&nbsp; Java 1.4</span><span id="status-challenge"></span><span>Windows / Swing</span></footer>
  </div>
  <div class="result-overlay" id="result-overlay" hidden>
    <section class="result-card" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <p class="result-eyebrow" id="result-eyebrow">CHALLENGE RESULT</p><h2 id="result-title"></h2><p class="result-message" id="result-message"></p>
      <div id="reference-panel" hidden><p class="reference-title">REFERENCE SOLUTION</p><pre class="reference-code" id="reference-code"></pre></div>
      <div class="result-actions"><button class="result-button secondary" id="retry" type="button">Try again</button><button class="result-button secondary" id="surrender" type="button">Give up · show solution</button><button class="result-button" id="new-challenge" type="button" hidden>New challenge</button><a class="result-button" href="../">Back to map</a></div>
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
document.querySelector<HTMLSpanElement>("#project-file")!.textContent = `${className}.java`;
document.querySelector<HTMLSpanElement>("#tab-file")!.textContent = `${className}.java`;
document.querySelector<HTMLSpanElement>("#run-config")!.textContent = className;
document.querySelector<HTMLSpanElement>("#structure-class")!.textContent = className;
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

function stopTimer(): void {
  if (timerInterval !== undefined) {
    window.clearInterval(timerInterval);
    timerInterval = undefined;
  }
}

function startTimer(): void {
  stopTimer();
  timerInterval = window.setInterval(() => {
    secondsRemaining = Math.max(0, secondsRemaining - 1);
    updateTimer();
    if (secondsRemaining === 0) showResult(false, true);
  }, 1000);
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
  if (success || timeout) completed = true;
  stopTimer();
  resultOverlay.hidden = false;
  resultEyebrow.textContent = success ? "COMPILE SUCCESSFUL" : timeout ? "TIME EXPIRED" : "COMPILATION FAILED";
  resultTitle.textContent = success ? "Fixed!" : timeout ? "Time is up" : "Not quite yet";
  resultMessage.textContent = success
    ? `The IntelliJ-era Java challenge is fixed with ${secondsRemaining} seconds remaining. Compare your code with the reference solution.`
    : timeout
      ? "The timer ran out. Review the reference solution, then retry or return to the map."
      : "That change does not match the expected code yet. The timer is paused while this result is open; retry with the remaining time or give up to see the solution.";
  referencePanel.hidden = !success && !timeout;
  referenceCode.textContent = success || timeout ? challenge.solution : "";
  retryButton.hidden = success;
  surrenderButton.hidden = success || timeout;
  newChallengeButton.hidden = !success;
  runStatus.textContent = success ? "Checks passed. Challenge fixed." : timeout ? "Time expired. Reference solution shown." : "Compile check failed. Review the marked line and try again.";
}

function handleSubmit(): void {
  if (completed) return;
  showResult(normalize(editor.value) === normalize(challenge.solution), false);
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
  if (timedOut) secondsRemaining = challenge.timeLimit;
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
  resultMessage.textContent = "You gave up on this attempt. Review the reference solution, then return to the map.";
  runStatus.textContent = "Attempt surrendered. Reference solution shown.";
  completed = true;
  surrenderButton.hidden = true;
  retryButton.hidden = true;
  newChallengeButton.hidden = false;
});

updateGutter();
updateTimer();
startTimer();