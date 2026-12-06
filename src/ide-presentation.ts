export interface StartupSequenceOptions {
    accent: string;
    background: string;
}

export function playStartupSequence(
  lines: readonly string[],
  options: StartupSequenceOptions,
): Promise<void> {
  const overlay = document.createElement("div");
  const output = document.createElement("pre");
  overlay.className = "startup-sequence";
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "polite");
  overlay.style.setProperty("--startup-accent", options.accent);
  overlay.style.setProperty("--startup-background", options.background);
  overlay.append(output);
  document.body.append(overlay);

  return new Promise((resolve) => {
    let finished = false;
    const finish = (showAll: boolean): void => {
      if (finished) return;
      finished = true;
      if (showAll) output.textContent = `${lines.join("\n")}\n`;
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      overlay.remove();
      resolve();
    };
    const skip = (): void => finish(true);
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);

    void (async () => {
      for (const line of lines) {
        for (const character of line) {
          if (finished) return;
          output.textContent += character;
          await new Promise<void>((complete) => window.setTimeout(complete, 9));
        }
        if (finished) return;
        output.textContent += "\n";
        await new Promise<void>((complete) => window.setTimeout(complete, 95));
      }
      finish(false);
    })();
  });
}
